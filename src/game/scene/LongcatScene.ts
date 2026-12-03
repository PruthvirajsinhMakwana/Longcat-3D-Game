import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BIOMES, BiomePalette, CAT_SKINS, CatSkinPalette } from '../biomes';
import { DIR_DELTA } from '../engine';
import { EffectiveBoardVisuals, resolveEffectiveBoardVisuals } from '../themes';
import {
  BiomeId,
  CameraViewMode,
  CatFaceId,
  CatSkinId,
  CellPos,
  Direction,
  MoveRecord,
  ParsedLevel,
  PuzzleState,
  SwipeSensitivity,
  VoxelThemeId,
} from '../types';
import {
  buildBiomePerimeterProps,
  buildCatBodyMeshGroup,
  buildCatHeadRig,
  buildCushionTileGroup,
  buildPortalTileGroup,
  CatHeadRig,
  updateAnimatedBodyMaterials,
} from './catModels';
import {
  createContactShadowTexture,
  createPitTileTextureSet,
  createThemedGroundTexture,
} from './textures';
import { resolveAtmosphereProfile, WeatherAtmosphereSystem } from './weatherSystem';

const PIT_DEPTH = 0.62;
const PIT_FLOOR_Y = -PIT_DEPTH;
const BODY_HEIGHT = 0.61;
const TILE_SIZE = 1.0;

interface ConfettiPiece {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  life: number;
  maxLife: number;
}

interface SlideAnimation {
  basePath: CellPos[];
  baseBreaks: number[];
  move: MoveRecord;
  flatSteps: { from: CellPos; to: CellPos; isWarp: boolean; stepIdx: number }[];
  currentStepIdx: number;
  stepProgress: number;
  totalTilesStepped: number;
  onStepTile: (stepCount: number) => void;
  onPortalWarp: () => void;
  onComplete: () => void;
}

export interface LongcatSceneCallbacks {
  onSwipe: (dir: Direction) => void;
  onTileStep: (stepCount: number) => void;
  onPortalWarp: () => void;
  onSlideImpact: (isCushion: boolean, tileCount: number) => void;
  onContextLostChange?: (lost: boolean) => void;
}

export interface ViewportInsets {
  top: number;
  bottom: number;
  left?: number;
  right?: number;
}

/**
 * Isolated Three.js 3D renderer and animation engine for Longcat 3D.
 * Implements software-WebGL detection & fence-sync pacing, studio RoomEnvironment PBR,
 * recessed voxel pits with crisp white outer rims, seamless stretched cat body with
 * side highlights & tabby stripes, 3D hint chevrons, and tumbling confetti.
 */
export class LongcatScene {
  private container: HTMLElement;
  private callbacks: LongcatSceneCallbacks;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private worldGroup = new THREE.Group();
  private boardGroup = new THREE.Group();
  private catBodyContainer = new THREE.Group();
  private dynamicStretchGroup = new THREE.Group();
  private gapHighlightGroup = new THREE.Group();
  private hintGroup = new THREE.Group();
  private confettiGroup = new THREE.Group();

  private catRig: CatHeadRig;
  private catContactShadow: THREE.Mesh;
  private sharedBodyMaterials: {
    bodyMain: THREE.MeshStandardMaterial;
    bodyHighlight: THREE.MeshStandardMaterial;
    bodyStripe: THREE.MeshStandardMaterial;
  };
  private stretchBoxMesh: THREE.Mesh;

  private currentLevel: ParsedLevel | null = null;
  private currentBiome: BiomePalette = BIOMES.peach;
  private previewBiomeOverride: BiomeId | null = null;
  private currentThemeId: VoxelThemeId = 'biome';
  private currentVisuals: EffectiveBoardVisuals = resolveEffectiveBoardVisuals(BIOMES.peach, 'biome');
  private currentSkin: CatSkinPalette = CAT_SKINS.golden;
  private cameraMode: CameraViewMode = 'classic';
  private isTitleShowcase = true;
  private weatherSystem: WeatherAtmosphereSystem;

  // Smooth atmosphere transition targets (zero-GC colors)
  private readonly targetBgColor = new THREE.Color(BIOMES.peach.groundHex);
  private readonly targetFogColor = new THREE.Color(BIOMES.peach.fogHex);
  private readonly targetKeyColor = new THREE.Color(BIOMES.peach.keyLightHex);
  private readonly targetHemiSkyColor = new THREE.Color(BIOMES.peach.hemiSkyHex);
  private readonly targetHemiGroundColor = new THREE.Color(BIOMES.peach.hemiGroundHex);
  private readonly targetRimColor = new THREE.Color('#FFFFFF');
  private targetKeyIntensity = 1.55;
  private targetHemiIntensity = 0.85;
  private targetRimIntensity = 0.35;

  private portalRings: { outer: THREE.Mesh; inner: THREE.Mesh }[] = [];
  private animatedProps: THREE.Object3D[] = [];
  private gapMeshes: THREE.Mesh[] = [];
  private confettiPieces: ConfettiPiece[] = [];
  private confettiActive = false;

  private activeSlide: SlideAnimation | null = null;
  private bumpTimer = 0;
  private bumpDir: Direction = 'RIGHT';
  private squashTimer = 0;
  private squashAxis: 'x' | 'z' = 'x';
  private shakeIntensity = 0;
  private blinkCooldown = 2.6;
  private blinkActive = 0;
  private currentExpr: 'normal' | 'happy' | 'trapped' = 'normal';

  // Damped camera state & adaptive HUD playable-area insets
  private camPosCurrent = new THREE.Vector3(0, 14, 2.5);
  private camPosTarget = new THREE.Vector3(0, 14, 2.5);
  private camLookCurrent = new THREE.Vector3(0, -0.2, 0);
  private camLookTarget = new THREE.Vector3(0, -0.2, 0);
  private viewportInsets: { top: number; bottom: number; left: number; right: number } = {
    top: 76,
    bottom: 92,
    left: 16,
    right: 16,
  };
  private viewOffsetCurrentX = 0;
  private viewOffsetCurrentY = 0;
  private viewOffsetTargetX = 0;
  private viewOffsetTargetY = 0;
  private reducedMotion = false;
  private reducedMotionMedia: MediaQueryList | null = null;

  // Reusable scratch objects (zero GC in loop)
  private readonly _tmpVec = new THREE.Vector3();
  private readonly _clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private elapsed = 0;

  // Dynamic swipe detection state (prevents accidental moves & diagonal misfires on high-sensitivity mobile screens)
  private pointerDownPos: { x: number; y: number; time: number; pointerType: string } | null = null;
  private pointerIdActive: number | null = null;
  private lastSwipeDirInGesture: Direction | null = null;
  private swipeSensitivity: SwipeSensitivity = 'balanced';
  private inputBlocked = false;

  // Disposable textures tracked per level
  private levelTextures: THREE.Texture[] = [];

  constructor(
    container: HTMLElement,
    callbacks: LongcatSceneCallbacks,
    initialSkin: CatSkinId = 'golden',
    initialTheme: VoxelThemeId = 'biome',
    initialWeatherEnabled = true,
    initialCatFace: CatFaceId = 'classic',
    initialSwipeSensitivity: SwipeSensitivity = 'balanced',
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.currentSkin = CAT_SKINS[initialSkin] ?? CAT_SKINS.golden;
    this.currentThemeId = initialTheme;
    this.swipeSensitivity = initialSwipeSensitivity;
    this.currentVisuals = resolveEffectiveBoardVisuals(this.currentBiome, this.currentThemeId);

    // Detect software WebGL cleanly from renderer string
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.currentBiome.groundHex);
    this.scene.fog = new THREE.Fog(this.currentBiome.fogHex, 24, 58);

    // Studio RoomEnvironment reflection map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Tight low-FOV perspective camera preserves crisp orthographic Fancade feel while showcasing 3D depth!
    this.camera = new THREE.PerspectiveCamera(28, width / height, 0.5, 120);
    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camLookCurrent);

    // 3-Point Studio Lighting Rig (Key top-right casting crisp diagonal down-left shadows!)
    this.hemiLight = new THREE.HemisphereLight(
      this.currentBiome.hemiSkyHex,
      this.currentBiome.hemiGroundHex,
      0.85,
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(this.currentBiome.keyLightHex, 1.55);
    this.keyLight.position.set(7.5, 14.5, -6.0);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 38;
    const d = 9.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#FFFFFF', 0.35);
    this.rimLight.position.set(-7, 6, 8);
    this.scene.add(this.rimLight);

    // Shared cat body materials
    this.sharedBodyMaterials = {
      bodyMain: new THREE.MeshStandardMaterial({
        color: this.currentSkin.bodyMainHex,
        roughness: 0.45,
        metalness: 0.04,
      }),
      bodyHighlight: new THREE.MeshStandardMaterial({
        color: this.currentSkin.bodyHighlightHex,
        roughness: 0.35,
        metalness: 0.02,
      }),
      bodyStripe: new THREE.MeshStandardMaterial({
        color: this.currentSkin.bodyStripeHex,
        roughness: 0.52,
        metalness: 0.04,
      }),
    };

    // Active dynamic stretch bridge box (elongates smoothly behind moving head)
    this.stretchBoxMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, BODY_HEIGHT, 1),
      this.sharedBodyMaterials.bodyMain,
    );
    this.stretchBoxMesh.castShadow = true;
    this.stretchBoxMesh.receiveShadow = true;
    this.stretchBoxMesh.visible = false;
    this.dynamicStretchGroup.add(this.stretchBoxMesh);

    // Build composite 3D Cat Head Rig with active unlockable Cat Face
    this.catRig = buildCatHeadRig(this.currentSkin, BODY_HEIGHT, initialCatFace);
    this.setSkin(initialSkin);

    // Soft radial contact shadow directly beneath cat head
    const contactTex = createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.35,
    });
    this.catContactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.18), shadowMat);
    this.catContactShadow.rotation.x = -Math.PI / 2;
    this.catContactShadow.position.y = PIT_FLOOR_Y + 0.015;

    this.worldGroup.add(
      this.boardGroup,
      this.catBodyContainer,
      this.dynamicStretchGroup,
      this.catContactShadow,
      this.catRig.root,
      this.gapHighlightGroup,
      this.hintGroup,
      this.confettiGroup,
    );
    // Procedural Skybox Dome + Dynamic Biome Weather Particles
    const initialAtmo = resolveAtmosphereProfile(this.currentBiome.id, this.currentThemeId);
    this.weatherSystem = new WeatherAtmosphereSystem(initialAtmo);
    this.weatherSystem.setWeatherEnabled(initialWeatherEnabled);
    this.scene.add(this.weatherSystem.group);

    this.scene.add(this.worldGroup);

    this.initConfettiPool();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this._clock.start();
    this.tick();
  }

  private handleReducedMotionChange = (e: MediaQueryListEvent): void => {
    this.reducedMotion = e.matches;
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    if (typeof window.matchMedia === 'function') {
      this.reducedMotionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reducedMotion = this.reducedMotionMedia.matches;
      this.reducedMotionMedia.addEventListener?.('change', this.handleReducedMotionChange);
    }
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.handlePointerDown);
    el.addEventListener('pointermove', this.handlePointerMove);
    el.addEventListener('pointerup', this.handlePointerUp);
    el.addEventListener('pointercancel', this.handlePointerUp);
    el.addEventListener('webglcontextlost', this.handleContextLost);
    el.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLostChange?.(true);
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextLostChange?.(false);
  };

  /**
   * Dynamically computes the optimal swipe threshold in CSS pixels based on:
   *  - Screen shortest dimension (mobile vs tablet vs desktop)
   *  - High-DPI OLED touch density compensation
   *  - Pointer type (touch finger vs precise mouse/pen)
   *  - User-selected SwipeSensitivity ('sensitive' | 'balanced' | 'firm')
   *  - Whether the gesture is a chained L-turn inside an ongoing drag
   */
  private computeDynamicSwipeThreshold(pointerType: string, isChainedTurn: boolean): number {
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    const minDim = Math.min(width, height);
    const isTouch = pointerType === 'touch';

    // Base adaptive threshold scales smoothly with physical screen size
    const viewportRatio = isTouch ? 0.074 : 0.048;
    let baseThreshold = minDim * viewportRatio;

    // High-DPI mobile OLED screens often report micro thumb jitter; gently raise floor
    const dpr = Math.min(window.devicePixelRatio || 1, 3.5);
    if (isTouch && dpr >= 2.5) {
      baseThreshold += 4;
    }

    // Apply user sensitivity preference
    const sensitivityFactor =
      this.swipeSensitivity === 'sensitive'
        ? 0.78
        : this.swipeSensitivity === 'firm'
          ? 1.32
          : 1.0;

    // Require slightly more deliberate travel when pivoting to a chained orthogonal L-turn
    const chainFactor = isChainedTurn ? 1.32 : 1.0;

    const computed = baseThreshold * sensitivityFactor * chainFactor;

    if (isTouch) {
      return isChainedTurn
        ? THREE.MathUtils.clamp(computed, 34, 74)
        : THREE.MathUtils.clamp(computed, 26, 60);
    }
    return isChainedTurn
      ? THREE.MathUtils.clamp(computed, 26, 52)
      : THREE.MathUtils.clamp(computed, 18, 38);
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.isTitleShowcase || this.inputBlocked) return;
    // Ignore secondary/right mouse buttons
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.pointerDownPos = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
      pointerType: e.pointerType || 'touch',
    };
    this.pointerIdActive = e.pointerId;
    this.lastSwipeDirInGesture = null;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.inputBlocked || !this.pointerDownPos || this.pointerIdActive !== e.pointerId) return;

    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const dist = Math.hypot(dx, dy);

    const isChainedTurn = this.lastSwipeDirInGesture !== null;
    const threshold = this.computeDynamicSwipeThreshold(
      this.pointerDownPos.pointerType,
      isChainedTurn,
    );

    // Axis-dominance ratio prevents ambiguous 45-degree thumb brushes from triggering wrong moves
    const primary = Math.max(absX, absY);
    const secondary = Math.min(absX, absY);
    const axisRatio = primary / Math.max(1, secondary);

    // Support snappy quick flicks (slightly shorter distance if fast & decisively straight)
    const dtMs = Math.max(1, performance.now() - this.pointerDownPos.time);
    const isDecisiveQuickFlick =
      !isChainedTurn && dtMs <= 140 && dist >= threshold * 0.85 && axisRatio >= 1.85;

    if (dist < threshold && !isDecisiveQuickFlick) return;

    // Reject diagonal resting/wobble unless user made a very long committed drag
    const requiredAxisRatio = dist >= threshold * 1.45 ? 1.18 : 1.38;
    if (axisRatio < requiredAxisRatio) return;

    const dir: Direction =
      absX > absY ? (dx > 0 ? 'RIGHT' : 'LEFT') : dy > 0 ? 'DOWN' : 'UP';

    // Ignore continuing in the exact same direction during a single drag so long mobile swipes
    // never fire unwanted duplicate slides or bump sounds; allow clean orthogonal L-turns.
    if (dir === this.lastSwipeDirInGesture) {
      this.pointerDownPos = {
        x: e.clientX,
        y: e.clientY,
        time: performance.now(),
        pointerType: this.pointerDownPos.pointerType,
      };
      return;
    }

    this.lastSwipeDirInGesture = dir;
    this.pointerDownPos = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
      pointerType: this.pointerDownPos.pointerType,
    };
    this.callbacks.onSwipe(dir);
  };

  private handlePointerUp = (): void => {
    this.pointerDownPos = null;
    this.pointerIdActive = null;
    this.lastSwipeDirInGesture = null;
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.updateCameraTargets();
    this.applyCameraViewOffset();
  };

  private cellToWorld = (r: number, c: number): { x: number; z: number } => {
    if (!this.currentLevel) return { x: 0, z: 0 };
    const x = (c - (this.currentLevel.cols - 1) / 2) * TILE_SIZE;
    const z = (r - (this.currentLevel.rows - 1) / 2) * TILE_SIZE;
    return { x, z };
  };

  private disposeGroupChildren(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          if (m.material) {
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            for (const mat of mats) {
              if (
                mat !== this.sharedBodyMaterials.bodyMain &&
                mat !== this.sharedBodyMaterials.bodyHighlight &&
                mat !== this.sharedBodyMaterials.bodyStripe
              ) {
                mat.dispose();
              }
            }
          }
        }
      });
    }
  }

  public setTitleShowcase(isTitle: boolean): void {
    const changed = this.isTitleShowcase !== isTitle;
    this.isTitleShowcase = isTitle;
    if (changed && this.currentLevel) {
      const targetBiomeId = isTitle
        ? (this.previewBiomeOverride ?? this.currentLevel.def.biome)
        : this.currentLevel.def.biome;
      if (this.currentBiome.id !== targetBiomeId) {
        this.currentBiome = BIOMES[targetBiomeId];
        this.rebuildBoardForCurrentLevel(false);
      }
    }
    this.updateCameraTargets();
  }

  /**
   * Lets players live-cycle the 3D Home Screen atmosphere & diorama biome!
   */
  public setPreviewBiome(biomeId: BiomeId | null): void {
    this.previewBiomeOverride = biomeId;
    if (!this.currentLevel) return;
    const targetBiomeId = this.isTitleShowcase
      ? (biomeId ?? this.currentLevel.def.biome)
      : this.currentLevel.def.biome;
    if (this.currentBiome.id !== targetBiomeId) {
      this.currentBiome = BIOMES[targetBiomeId];
      this.rebuildBoardForCurrentLevel(false);
    }
  }

  public setCameraMode(mode: CameraViewMode): void {
    this.cameraMode = mode;
    this.updateCameraTargets();
  }

  /**
   * Adapts 3D camera distance and view-frustum centering to the exact measured HUD bounds
   * so the board never sits behind top headers, bottom toolbars, or the optional D-pad.
   */
  public setPlayableViewportInsets(insets: ViewportInsets): void {
    const nextTop = Math.max(0, Math.round(insets.top));
    const nextBottom = Math.max(0, Math.round(insets.bottom));
    const nextLeft = Math.max(0, Math.round(insets.left ?? 12));
    const nextRight = Math.max(0, Math.round(insets.right ?? 12));

    if (
      Math.abs(nextTop - this.viewportInsets.top) < 2 &&
      Math.abs(nextBottom - this.viewportInsets.bottom) < 2 &&
      Math.abs(nextLeft - this.viewportInsets.left) < 2 &&
      Math.abs(nextRight - this.viewportInsets.right) < 2
    ) {
      return;
    }

    this.viewportInsets = {
      top: nextTop,
      bottom: nextBottom,
      left: nextLeft,
      right: nextRight,
    };
    this.updateCameraTargets();
  }

  /**
   * Blocks pointer swipes on the canvas whenever a modal, pause menu, or settings sheet is open.
   */
  public setInputBlocked(blocked: boolean): void {
    this.inputBlocked = blocked;
    if (blocked) {
      this.pointerDownPos = null;
      this.pointerIdActive = null;
      this.lastSwipeDirInGesture = null;
    }
  }

  public setSwipeSensitivity(mode: SwipeSensitivity): void {
    this.swipeSensitivity = mode;
  }

  public setSkin(skinId: CatSkinId): void {
    this.currentSkin = CAT_SKINS[skinId] ?? CAT_SKINS.golden;
    this.catRig.applySkin(this.currentSkin);
    this.sharedBodyMaterials.bodyMain.color.set(this.currentSkin.bodyMainHex);
    this.sharedBodyMaterials.bodyMain.metalness = this.currentSkin.metallic ?? 0.04;
    this.sharedBodyMaterials.bodyMain.roughness = this.currentSkin.metallic ? 0.28 : 0.45;
    this.sharedBodyMaterials.bodyMain.emissive.set(this.currentSkin.emissiveHex ?? '#000000');
    this.sharedBodyMaterials.bodyMain.emissiveIntensity = this.currentSkin.emissiveIntensity ?? 0;
    this.sharedBodyMaterials.bodyHighlight.color.set(this.currentSkin.bodyHighlightHex);
    this.sharedBodyMaterials.bodyStripe.color.set(this.currentSkin.bodyStripeHex);
    this.sharedBodyMaterials.bodyStripe.metalness = this.currentSkin.metallic ? 0.42 : 0.04;
    this.sharedBodyMaterials.bodyStripe.emissive.set('#000000');
    this.sharedBodyMaterials.bodyStripe.emissiveIntensity = 0;
  }

  public setCatFace(faceId: CatFaceId): void {
    this.catRig.applyFace(faceId);
  }

  /**
   * Switches the active 3D Voxel Theme immediately without losing the current puzzle state!
   */
  public setVoxelTheme(themeId: VoxelThemeId): void {
    if (this.currentThemeId === themeId) return;
    this.currentThemeId = themeId;
    if (this.currentLevel) {
      this.rebuildBoardForCurrentLevel(false);
    }
  }

  public setWeatherEnabled(enabled: boolean): void {
    this.weatherSystem.setWeatherEnabled(enabled);
  }

  public isAnimatingSlide(): boolean {
    return this.activeSlide !== null;
  }

  /**
   * Builds the full 3D recessed pit, outer rim, obstacle blocks,
   * special Cushion/Portal tiles, and themed perimeter props for a level.
   */
  public loadLevel(level: ParsedLevel, state: PuzzleState, immediateAtmosphere = false): void {
    this.activeSlide = null;
    this.stretchBoxMesh.visible = false;
    this.clearHint();
    this.clearGapHighlights();
    this.stopConfetti();

    const firstLoad = this.currentLevel === null;
    this.currentLevel = level;
    const effectiveBiomeId = this.isTitleShowcase
      ? (this.previewBiomeOverride ?? level.def.biome)
      : level.def.biome;
    this.currentBiome = BIOMES[effectiveBiomeId];

    this.rebuildBoardForCurrentLevel(firstLoad || immediateAtmosphere);

    // Sync cat head & body immediately
    this.syncPuzzleStateImmediate(state);
    this.updateCameraTargets(true);
  }

  private rebuildBoardForCurrentLevel(immediateAtmosphere = false): void {
    const level = this.currentLevel;
    if (!level) return;

    this.currentVisuals = resolveEffectiveBoardVisuals(this.currentBiome, this.currentThemeId);
    const pal = this.currentVisuals.palette;
    const matProfile = this.currentVisuals.material;

    // Update target sky/fog/lighting palette for smooth atmospheric transition
    this.targetBgColor.set(pal.groundHex);
    this.targetFogColor.set(pal.fogHex);
    this.targetKeyColor.set(pal.keyLightHex);
    this.targetHemiSkyColor.set(pal.hemiSkyHex);
    this.targetHemiGroundColor.set(pal.hemiGroundHex);
    this.targetRimColor.set(matProfile.rimLightHex);
    this.targetKeyIntensity = matProfile.keyLightIntensity;
    this.targetHemiIntensity = matProfile.hemiLightIntensity;
    this.targetRimIntensity = matProfile.rimLightIntensity;

    if (immediateAtmosphere) {
      (this.scene.background as THREE.Color).copy(this.targetBgColor);
      if (this.scene.fog instanceof THREE.Fog) {
        this.scene.fog.color.copy(this.targetFogColor);
      }
      this.keyLight.color.copy(this.targetKeyColor);
      this.keyLight.intensity = this.targetKeyIntensity;
      this.hemiLight.color.copy(this.targetHemiSkyColor);
      this.hemiLight.groundColor.copy(this.targetHemiGroundColor);
      this.hemiLight.intensity = this.targetHemiIntensity;
      this.rimLight.color.copy(this.targetRimColor);
      this.rimLight.intensity = this.targetRimIntensity;
    }

    const atmosphere = resolveAtmosphereProfile(this.currentBiome.id, this.currentThemeId);
    this.weatherSystem.setProfile(atmosphere, immediateAtmosphere);

    // Clean old board geometry and textures
    this.disposeGroupChildren(this.boardGroup);
    this.levelTextures.forEach((t) => t.dispose());
    this.levelTextures = [];
    this.portalRings = [];
    this.animatedProps = [];

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const groundTex = createThemedGroundTexture(
      matProfile.textureStyle,
      pal.groundHex,
      pal.groundAccentHex,
      maxAniso,
    );
    const { map: pitTex, emissiveMap: pitEmissiveTex } = createPitTileTextureSet(
      matProfile.textureStyle,
      pal.pitFloorHex,
      pal.pitGridLineHex,
      maxAniso,
    );
    this.levelTextures.push(groundTex, pitTex);
    if (pitEmissiveTex) this.levelTextures.push(pitEmissiveTex);

    const groundMat =
      matProfile.groundClearcoat && matProfile.groundClearcoat > 0
        ? new THREE.MeshPhysicalMaterial({
            map: groundTex,
            roughness: matProfile.groundRoughness,
            metalness: matProfile.groundMetalness,
            clearcoat: matProfile.groundClearcoat,
            clearcoatRoughness: matProfile.groundClearcoatRoughness ?? 0.2,
          })
        : new THREE.MeshStandardMaterial({
            map: groundTex,
            roughness: matProfile.groundRoughness,
            metalness: matProfile.groundMetalness,
          });

    const wallSideMat = new THREE.MeshStandardMaterial({
      color: pal.pitWallHex,
      roughness: matProfile.wallRoughness,
      metalness: matProfile.wallMetalness,
    });

    const pitFloorMat = new THREE.MeshStandardMaterial({
      map: pitTex,
      roughness: matProfile.pitRoughness,
      metalness: matProfile.pitMetalness,
      ...(pitEmissiveTex
        ? {
            emissive: new THREE.Color('#FFFFFF'),
            emissiveMap: pitEmissiveTex,
            emissiveIntensity: matProfile.pitEmissiveIntensity ?? 0.55,
          }
        : {}),
    });

    const rimMat = new THREE.MeshStandardMaterial({
      color: pal.rimHex,
      roughness: matProfile.rimRoughness,
      metalness: matProfile.rimMetalness,
      ...(matProfile.rimEmissiveHex
        ? {
            emissive: new THREE.Color(matProfile.rimEmissiveHex),
            emissiveIntensity: matProfile.rimEmissiveIntensity ?? 0.75,
          }
        : {}),
    });

    const collarMat = new THREE.MeshStandardMaterial({
      color: pal.innerCollarHex,
      roughness: matProfile.collarRoughness,
      metalness: matProfile.collarMetalness,
      ...(matProfile.collarEmissiveHex
        ? {
            emissive: new THREE.Color(matProfile.collarEmissiveHex),
            emissiveIntensity: matProfile.collarEmissiveIntensity ?? 0.55,
          }
        : {}),
    });

    const { rows, cols, tiles } = level;

    // 1. Seamless surrounding outer ground apron (4 huge slabs around the grid bounding box so NO void ever shows!)
    const halfW = (cols * TILE_SIZE) / 2;
    const halfH = (rows * TILE_SIZE) / 2;
    const apronSize = 48;

    const addApron = (x: number, z: number, w: number, d: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, PIT_DEPTH, d), groundMat);
      m.position.set(x, -PIT_DEPTH / 2, z);
      m.receiveShadow = true;
      m.castShadow = true;
      this.boardGroup.add(m);
    };
    // North, South, West, East outer aprons
    addApron(0, -(halfH + apronSize / 2), cols + apronSize * 2, apronSize);
    addApron(0, halfH + apronSize / 2, cols + apronSize * 2, apronSize);
    addApron(-(halfW + apronSize / 2), 0, apronSize, rows);
    addApron(halfW + apronSize / 2, 0, apronSize, rows);

    // 2. Flood-fill walls from outside the grid to distinguish OUTER walls (which get crisp white rims)
    //    from INTERIOR obstacle islands (which are clean flat biome pillars with NO white rim, matching Screenshots 1-3!)
    const padR = rows + 2;
    const padC = cols + 2;
    const isOuterWall: boolean[][] = Array.from({ length: padR }, () => Array(padC).fill(false));
    const q: [number, number][] = [[0, 0]];
    isOuterWall[0][0] = true;
    while (q.length > 0) {
      const [pr, pc] = q.shift()!;
      for (const [dr, dc] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        const nr = pr + dr;
        const nc = pc + dc;
        if (nr < 0 || nr >= padR || nc < 0 || nc >= padC || isOuterWall[nr][nc]) continue;
        const gr = nr - 1;
        const gc = nc - 1;
        const isWallCell =
          gr < 0 || gr >= rows || gc < 0 || gc >= cols || tiles[gr][gc] === 'WALL';
        if (isWallCell) {
          isOuterWall[nr][nc] = true;
          q.push([nr, nc]);
        }
      }
    }

    const isOuterWallAt = (r: number, c: number) => {
      const pr = r + 1;
      const pc = c + 1;
      if (pr < 0 || pr >= padR || pc < 0 || pc >= padC) return true;
      return isOuterWall[pr][pc];
    };

    // 3. Build playable recessed floor tiles, raised wall blocks (with warm terracotta inner pit walls!),
    //    and interactive Cushion / Portal props
    const tileFloorGeo = new THREE.PlaneGeometry(TILE_SIZE, TILE_SIZE);
    // Multi-material wall cube: top is biome ground color, sides facing the pit are deep terracotta shadow wall!
    const wallBoxGeo = new THREE.BoxGeometry(TILE_SIZE, PIT_DEPTH, TILE_SIZE);
    const pillarMaterials = [
      wallSideMat, // +x
      wallSideMat, // -x
      groundMat, // +y (top flush with outer ground!)
      wallSideMat, // -y
      wallSideMat, // +z
      wallSideMat, // -z
    ];

    // Also add a thin shadow-casting rim wall right along outer grid boundaries where a pit cell touches grid edge
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const { x, z } = this.cellToWorld(r, c);
        const kind = tiles[r][c];
        if (kind === 'WALL') {
          const block = new THREE.Mesh(wallBoxGeo, pillarMaterials);
          block.position.set(x, -PIT_DEPTH / 2, z);
          block.castShadow = true;
          block.receiveShadow = true;
          this.boardGroup.add(block);
        } else {
          // Recessed pit floor tile
          const floorMesh = new THREE.Mesh(tileFloorGeo, pitFloorMat);
          floorMesh.rotation.x = -Math.PI / 2;
          floorMesh.position.set(x, PIT_FLOOR_Y, z);
          floorMesh.receiveShadow = true;
          this.boardGroup.add(floorMesh);

          // Special tile 3D props
          if (kind === 'CUSHION') {
            const cushion = buildCushionTileGroup();
            cushion.position.set(x, PIT_FLOOR_Y, z);
            this.boardGroup.add(cushion);
          } else if (kind === 'PORTAL_A' || kind === 'PORTAL_B') {
            const portal = buildPortalTileGroup(kind);
            portal.group.position.set(x, PIT_FLOOR_Y, z);
            this.boardGroup.add(portal.group);
            this.portalRings.push({ outer: portal.ringOuter, inner: portal.ringInner });
          }
        }
      }
    }

    // Add terracotta inner faces on the outer apron walls where playable tiles touch the grid boundary
    const edgeWallGeoH = new THREE.PlaneGeometry(TILE_SIZE, PIT_DEPTH);
    const edgeWallGeoV = new THREE.PlaneGeometry(TILE_SIZE, PIT_DEPTH);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (tiles[r][c] === 'WALL') continue;
        const { x, z } = this.cellToWorld(r, c);
        if (r === 0) {
          const m = new THREE.Mesh(edgeWallGeoH, wallSideMat);
          m.position.set(x, -PIT_DEPTH / 2, z - 0.498);
          m.receiveShadow = true;
          this.boardGroup.add(m);
        }
        if (r === rows - 1) {
          const m = new THREE.Mesh(edgeWallGeoH, wallSideMat);
          m.rotation.y = Math.PI;
          m.position.set(x, -PIT_DEPTH / 2, z + 0.498);
          m.receiveShadow = true;
          this.boardGroup.add(m);
        }
        if (c === 0) {
          const m = new THREE.Mesh(edgeWallGeoV, wallSideMat);
          m.rotation.y = Math.PI / 2;
          m.position.set(x - 0.498, -PIT_DEPTH / 2, z);
          m.receiveShadow = true;
          this.boardGroup.add(m);
        }
        if (c === cols - 1) {
          const m = new THREE.Mesh(edgeWallGeoV, wallSideMat);
          m.rotation.y = -Math.PI / 2;
          m.position.set(x + 0.498, -PIT_DEPTH / 2, z);
          m.receiveShadow = true;
          this.boardGroup.add(m);
        }
      }
    }

    // 4. Trace Crisp White Outer Rim Frame around every boundary separating a pit cell from an OUTER wall
    //    (Matches Screenshots 1, 2, 3: crisp white frame + thin inner biome collar lip!)
    const rimThick = 0.135;
    const rimHeight = 0.05;
    const collarOffset = 0.095; // gap between pit edge and white stripe for the biome inner collar!
    const rimCenterOffset = 0.5 + collarOffset + rimThick / 2;

    const addRimBar = (x: number, z: number, w: number, d: number, isCollar = false) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, isCollar ? 0.025 : rimHeight, d),
        isCollar ? collarMat : rimMat,
      );
      m.position.set(x, isCollar ? 0.012 : rimHeight / 2 + 0.005, z);
      m.receiveShadow = true;
      this.boardGroup.add(m);
    };

    const cornerSet = new Set<string>();
    const addCornerCap = (cx: number, cz: number) => {
      const k = `${cx.toFixed(2)},${cz.toFixed(2)}`;
      if (cornerSet.has(k)) return;
      cornerSet.add(k);
      addRimBar(cx, cz, rimThick, rimThick);
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (tiles[r][c] === 'WALL') continue;
        const { x, z } = this.cellToWorld(r, c);

        const wallN = isOuterWallAt(r - 1, c);
        const wallS = isOuterWallAt(r + 1, c);
        const wallW = isOuterWallAt(r, c - 1);
        const wallE = isOuterWallAt(r, c + 1);

        if (wallN) {
          addRimBar(x, z - rimCenterOffset, TILE_SIZE + rimThick * 0.25, rimThick);
          addCornerCap(x - rimCenterOffset, z - rimCenterOffset);
          addCornerCap(x + rimCenterOffset, z - rimCenterOffset);
        }
        if (wallS) {
          addRimBar(x, z + rimCenterOffset, TILE_SIZE + rimThick * 0.25, rimThick);
          addCornerCap(x - rimCenterOffset, z + rimCenterOffset);
          addCornerCap(x + rimCenterOffset, z + rimCenterOffset);
        }
        if (wallW) {
          addRimBar(x - rimCenterOffset, z, rimThick, TILE_SIZE + rimThick * 0.25);
          addCornerCap(x - rimCenterOffset, z - rimCenterOffset);
          addCornerCap(x - rimCenterOffset, z + rimCenterOffset);
        }
        if (wallE) {
          addRimBar(x + rimCenterOffset, z, rimThick, TILE_SIZE + rimThick * 0.25);
          addCornerCap(x + rimCenterOffset, z - rimCenterOffset);
          addCornerCap(x + rimCenterOffset, z + rimCenterOffset);
        }

        // Fill inner convex corner turns seamlessly
        if (!wallN && !wallW && isOuterWallAt(r - 1, c - 1)) {
          addRimBar(x - rimCenterOffset, z - rimCenterOffset, rimThick, rimThick);
        }
        if (!wallN && !wallE && isOuterWallAt(r - 1, c + 1)) {
          addRimBar(x + rimCenterOffset, z - rimCenterOffset, rimThick, rimThick);
        }
        if (!wallS && !wallW && isOuterWallAt(r + 1, c - 1)) {
          addRimBar(x - rimCenterOffset, z + rimCenterOffset, rimThick, rimThick);
        }
        if (!wallS && !wallE && isOuterWallAt(r + 1, c + 1)) {
          addRimBar(x + rimCenterOffset, z + rimCenterOffset, rimThick, rimThick);
        }
      }
    }

    // 5. Theme / Biome-specific perimeter 3D props
    const { group: propGroup, animatedProps } = buildBiomePerimeterProps(
      {
        id: `${this.currentBiome.id}_${this.currentThemeId}`,
        groundAccentHex: pal.groundAccentHex,
        propStyle: pal.propStyle,
      },
      rows,
      cols,
      this.cellToWorld,
    );
    this.boardGroup.add(propGroup);
    this.animatedProps = animatedProps;

    // 6. Adjust shadow frustum tightly to board size for razor-sharp shadows
    const span = Math.max(rows, cols) * 0.82 + 3.2;
    this.keyLight.shadow.camera.left = -span;
    this.keyLight.shadow.camera.right = span;
    this.keyLight.shadow.camera.top = span;
    this.keyLight.shadow.camera.bottom = -span;
    this.keyLight.shadow.camera.updateProjectionMatrix();
  }

  /**
   * Immediately snaps the cat head and stretched body to `state` (used on load, undo, restart).
   */
  public syncPuzzleStateImmediate(state: PuzzleState): void {
    this.activeSlide = null;
    this.stretchBoxMesh.visible = false;
    this.clearHint();

    this.rebuildBodyMeshes(state.path, state.portalBreaks);

    const headPos = this.cellToWorld(state.head.r, state.head.c);
    this.catRig.root.position.set(headPos.x, PIT_FLOOR_Y, headPos.z);
    this.catRig.inner.scale.set(1, 1, 1);
    this.catContactShadow.position.set(headPos.x, PIT_FLOOR_Y + 0.015, headPos.z);

    if (state.status === 'VICTORY') {
      this.currentExpr = 'happy';
      this.catRig.setExpression('happy');
    } else if (state.status === 'TRAPPED') {
      this.currentExpr = 'trapped';
      this.catRig.setExpression('trapped');
    } else {
      this.currentExpr = 'normal';
      this.catRig.setExpression('normal');
    }
  }

  private rebuildBodyMeshes(path: CellPos[], portalBreaks: number[]): void {
    this.disposeGroupChildren(this.catBodyContainer);
    if (!this.currentLevel || path.length <= 1) return;
    const bodyGroup = buildCatBodyMeshGroup(
      path,
      portalBreaks,
      this.currentSkin,
      this.cellToWorld,
      PIT_FLOOR_Y,
      BODY_HEIGHT,
      this.sharedBodyMaterials,
    );
    this.catBodyContainer.add(bodyGroup);
  }

  /**
   * Smoothly animates a Longcat slide move at 60fps, stretching the body seamlessly
   * behind the gliding cat head and firing callbacks on tile ticks, portal warps, and impact.
   */
  public animateSlide(
    prevState: PuzzleState,
    move: MoveRecord,
    onComplete: () => void,
  ): void {
    this.clearHint();
    this.clearGapHighlights();

    const flatSteps: { from: CellPos; to: CellPos; isWarp: boolean; stepIdx: number }[] = [];
    let cursor = prevState.head;
    let stepCounter = 0;

    for (const seg of move.segments) {
      for (let i = 0; i < seg.cells.length; i++) {
        const target = seg.cells[i];
        flatSteps.push({ from: cursor, to: target, isWarp: false, stepIdx: stepCounter++ });
        cursor = target;
      }
      if (seg.teleportedTo) {
        // The next segment starts at teleportedTo; mark warp transition cleanly
        // Note: `computeSlide` already puts `teleportedTo` as the first cell of the next segment!
        // We convert that next step into a warp step right below.
      }
    }

    // Tag warp steps accurately using teleportedFrom -> teleportedTo pairs
    for (const seg of move.segments) {
      if (seg.teleportedFrom && seg.teleportedTo) {
        for (const st of flatSteps) {
          if (
            st.from.r === seg.teleportedFrom.r &&
            st.from.c === seg.teleportedFrom.c &&
            st.to.r === seg.teleportedTo.r &&
            st.to.c === seg.teleportedTo.c
          ) {
            st.isWarp = true;
          }
        }
      }
    }

    if (flatSteps.length === 0) {
      onComplete();
      return;
    }

    this.activeSlide = {
      basePath: [...prevState.path],
      baseBreaks: [...prevState.portalBreaks],
      move,
      flatSteps,
      currentStepIdx: 0,
      stepProgress: 0,
      totalTilesStepped: 0,
      onStepTile: this.callbacks.onTileStep,
      onPortalWarp: this.callbacks.onPortalWarp,
      onComplete,
    };

    // Immediately show first body tile underneath previous head
    this.rebuildBodyMeshes([...prevState.path, flatSteps[0].to], prevState.portalBreaks);
  }

  /**
   * Cute tactile bump when player tries sliding into an immediately blocked wall/body.
   */
  public triggerBump(dir: Direction): void {
    this.bumpDir = dir;
    this.bumpTimer = 0.16;
  }

  /**
   * Highlights unfilled gap tiles with a soft coral pulsing border when trapped.
   */
  public showRemainingGaps(gaps: CellPos[]): void {
    this.clearGapHighlights();
    if (!this.currentLevel || gaps.length === 0) return;

    const frameMat = new THREE.MeshBasicMaterial({
      color: '#FF3B5C',
      transparent: true,
      opacity: 0.78,
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: '#FF3B5C',
      transparent: true,
      opacity: 0.24,
    });

    for (const cell of gaps) {
      const { x, z } = this.cellToWorld(cell.r, cell.c);
      const group = new THREE.Group();
      group.position.set(x, PIT_FLOOR_Y + 0.03, z);

      const pad = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), innerMat);
      pad.rotation.x = -Math.PI / 2;
      group.add(pad);

      const barH = new THREE.BoxGeometry(0.88, 0.04, 0.09);
      const barV = new THREE.BoxGeometry(0.09, 0.04, 0.88);
      const n = new THREE.Mesh(barH, frameMat);
      n.position.z = -0.4;
      const s = new THREE.Mesh(barH, frameMat);
      s.position.z = 0.4;
      const w = new THREE.Mesh(barV, frameMat);
      w.position.x = -0.4;
      const e = new THREE.Mesh(barV, frameMat);
      e.position.x = 0.4;
      group.add(n, s, w, e);

      this.gapHighlightGroup.add(group);
      this.gapMeshes.push(pad);
    }
  }

  public clearGapHighlights(): void {
    this.disposeGroupChildren(this.gapHighlightGroup);
    this.gapMeshes = [];
  }

  /**
   * Renders a glowing animated 3D chevron arrow in the exact next solution direction.
   */
  public showHintDirection(head: CellPos, dir: Direction): void {
    this.clearHint();
    if (!this.currentLevel) return;

    const delta = DIR_DELTA[dir];
    const start = this.cellToWorld(head.r, head.c);

    const arrowGroup = new THREE.Group();
    arrowGroup.position.set(start.x + delta.c * 0.88, 0.28, start.z + delta.r * 0.88);

    const shape = new THREE.Shape();
    shape.moveTo(0, 0.34);
    shape.lineTo(0.28, -0.14);
    shape.lineTo(0.11, -0.14);
    shape.lineTo(0.11, -0.34);
    shape.lineTo(-0.11, -0.34);
    shape.lineTo(-0.11, -0.14);
    shape.lineTo(-0.28, -0.14);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      emissive: '#FFE014',
      emissiveIntensity: 0.55,
      roughness: 0.2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;

    // Orient arrow cleanly to direction (+Z is DOWN, -Z is UP, +X is RIGHT, -X is LEFT)
    if (dir === 'UP') mesh.rotation.y = 0;
    else if (dir === 'DOWN') mesh.rotation.y = Math.PI;
    else if (dir === 'RIGHT') mesh.rotation.y = -Math.PI / 2;
    else if (dir === 'LEFT') mesh.rotation.y = Math.PI / 2;

    arrowGroup.add(mesh);
    arrowGroup.userData = { baseX: arrowGroup.position.x, baseZ: arrowGroup.position.z, dir };
    this.hintGroup.add(arrowGroup);
  }

  public clearHint(): void {
    this.disposeGroupChildren(this.hintGroup);
  }

  private initConfettiPool(): void {
    const geo = new THREE.PlaneGeometry(0.32, 0.44);
    for (let i = 0; i < 90; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        roughness: 0.4,
        metalness: 0.05,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.confettiGroup.add(mesh);
      this.confettiPieces.push({
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        life: 0,
        maxLife: 1,
      });
    }
  }

  /**
   * Triggers a crisp 3D tumbling confetti burst matching Screenshots 2 & 3!
   */
  public triggerVictoryConfetti(): void {
    this.confettiActive = true;
    const colors = this.currentVisuals.palette.confettiHexes;
    const spreadX = this.currentLevel ? this.currentLevel.cols * 0.75 + 2.0 : 5;
    const spreadZ = this.currentLevel ? this.currentLevel.rows * 0.65 + 1.5 : 4;

    for (let i = 0; i < this.confettiPieces.length; i++) {
      const p = this.confettiPieces[i];
      (p.mesh.material as THREE.MeshStandardMaterial).color.set(colors[i % colors.length]);
      p.mesh.position.set(
        (Math.random() - 0.5) * spreadX * 1.15,
        0.5 + Math.random() * 2.2,
        (Math.random() - 0.5) * spreadZ * 1.15,
      );
      p.mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      const scale = 0.75 + Math.random() * 0.75;
      p.mesh.scale.set(scale, scale, scale);
      p.mesh.visible = true;

      p.vx = (Math.random() - 0.5) * 4.2;
      p.vy = 3.2 + Math.random() * 4.5;
      p.vz = (Math.random() - 0.5) * 3.8;
      p.rx = (Math.random() - 0.5) * 9;
      p.ry = (Math.random() - 0.5) * 9;
      p.rz = (Math.random() - 0.5) * 9;
      p.life = 0;
      p.maxLife = 2.6 + Math.random() * 1.4;
    }
  }

  private stopConfetti(): void {
    this.confettiActive = false;
    for (const p of this.confettiPieces) {
      p.mesh.visible = false;
    }
  }

  /**
   * Auto-frames the camera across desktop, tablet, portrait phones, and short landscape phones
   * using actual measured HUD insets so EVERY tile fits inside the unobstructed playable area.
   */
  private updateCameraTargets(snap = false): void {
    const rows = this.currentLevel ? this.currentLevel.rows : 5;
    const cols = this.currentLevel ? this.currentLevel.cols : 5;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    const aspect = width / height;

    const topInset = Math.min(this.viewportInsets.top, height * 0.42);
    const bottomInset = Math.min(this.viewportInsets.bottom, height * 0.62);
    const leftInset = Math.min(this.viewportInsets.left, width * 0.32);
    const rightInset = Math.min(this.viewportInsets.right, width * 0.35);

    const usableH = Math.max(height * 0.28, height - topInset - bottomInset);
    const usableW = Math.max(width * 0.42, width - leftInset - rightInset);
    const usableHFrac = usableH / height;
    const usableWFrac = usableW / width;

    // Breathing room around the recessed voxel rim & corner decor
    const marginZ = this.isTitleShowcase ? 1.85 : 1.45;
    const marginX = this.isTitleShowcase ? 1.75 : 1.35;
    const isDiorama = this.isTitleShowcase || this.cameraMode === 'diorama';

    // Oblique angles project slightly wider horizontally and shallower vertically
    const boardSpanX = isDiorama ? cols * 1.1 + rows * 0.28 + marginX : cols + marginX;
    const boardSpanZ = isDiorama ? rows * 0.94 + cols * 0.22 + marginZ : rows + marginZ;

    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const tanHalf = Math.tan(vFovRad / 2);

    const distForHeight = boardSpanZ / (2 * tanHalf * usableHFrac);
    const distForWidth = boardSpanX / (2 * tanHalf * Math.max(aspect, 0.42) * usableWFrac);
    const baseDist = Math.max(distForHeight, distForWidth, 10.6);

    // Shift frustum cleanly so world (0,0,0) centers inside the exact playable rectangle
    const maxShiftY = height * 0.28;
    const maxShiftX = width * 0.22;
    this.viewOffsetTargetY = THREE.MathUtils.clamp((bottomInset - topInset) * 0.5, -maxShiftY, maxShiftY);
    this.viewOffsetTargetX = THREE.MathUtils.clamp((rightInset - leftInset) * 0.5, -maxShiftX, maxShiftX);

    if (this.isTitleShowcase) {
      this.camPosTarget.set(baseDist * 0.24, baseDist * 0.86, baseDist * 0.54);
      this.camLookTarget.set(0, -0.22, 0);
    } else if (this.cameraMode === 'diorama') {
      this.camPosTarget.set(baseDist * 0.32, baseDist * 0.82, baseDist * 0.64);
      this.camLookTarget.set(0, -0.22, 0);
    } else {
      this.camPosTarget.set(0, baseDist * 1.02, baseDist * 0.16);
      this.camLookTarget.set(0, -0.25, 0);
    }

    if (snap) {
      this.camPosCurrent.copy(this.camPosTarget);
      this.camLookCurrent.copy(this.camLookTarget);
      this.viewOffsetCurrentX = this.viewOffsetTargetX;
      this.viewOffsetCurrentY = this.viewOffsetTargetY;
      this.applyCameraViewOffset();
      this.camera.position.copy(this.camPosCurrent);
      this.camera.lookAt(this.camLookCurrent);
    }
  }

  private applyCameraViewOffset(): void {
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    if (
      Math.abs(this.viewOffsetCurrentX) < 0.25 &&
      Math.abs(this.viewOffsetCurrentY) < 0.25
    ) {
      if (this.camera.view && this.camera.view.enabled) {
        this.camera.clearViewOffset();
      }
      return;
    }
    this.camera.setViewOffset(
      width,
      height,
      this.viewOffsetCurrentX,
      this.viewOffsetCurrentY,
      width,
      height,
    );
  }

  private updateSlideAnimation(dt: number): void {
    const anim = this.activeSlide;
    if (!anim) return;

    // Snappy Longcat glide speed (~22 tiles/sec)
    const tilesPerSec = 23;
    anim.stepProgress += dt * tilesPerSec;

    while (anim.stepProgress >= 1 && anim.currentStepIdx < anim.flatSteps.length) {
      anim.stepProgress -= 1;
      const finishedStep = anim.flatSteps[anim.currentStepIdx];
      anim.totalTilesStepped++;

      if (finishedStep.isWarp) {
        anim.onPortalWarp();
      } else {
        anim.onStepTile(anim.totalTilesStepped);
      }

      // Commit the finished cell to the permanent body path so body mesh stays razor-sharp
      anim.basePath.push(finishedStep.to);
      if (finishedStep.isWarp) {
        anim.baseBreaks.push(anim.basePath.length - 2);
      }

      anim.currentStepIdx++;
      if (anim.currentStepIdx < anim.flatSteps.length) {
        const nextPreviewPath = [...anim.basePath, anim.flatSteps[anim.currentStepIdx].to];
        this.rebuildBodyMeshes(nextPreviewPath, anim.baseBreaks);
      }
    }

    if (anim.currentStepIdx >= anim.flatSteps.length) {
      // Finished entire slide!
      this.stretchBoxMesh.visible = false;
      const finalHead = anim.move.newHead;
      const finalPos = this.cellToWorld(finalHead.r, finalHead.c);
      this.catRig.root.position.set(finalPos.x, PIT_FLOOR_Y, finalPos.z);
      this.catContactShadow.position.set(finalPos.x, PIT_FLOOR_Y + 0.015, finalPos.z);

      this.rebuildBodyMeshes(anim.basePath, anim.baseBreaks);

      // Squash & micro shake on impact!
      this.squashTimer = 0.2;
      this.squashAxis = anim.move.direction === 'LEFT' || anim.move.direction === 'RIGHT' ? 'x' : 'z';
      this.shakeIntensity = Math.min(0.11, 0.03 + anim.totalTilesStepped * 0.012);

      const doneCb = anim.onComplete;
      const isCushion = anim.move.stoppedByCushion;
      const count = anim.totalTilesStepped;
      this.activeSlide = null;

      this.callbacks.onSlideImpact(isCushion, count);
      doneCb();
      return;
    }

    // Interpolate cat head smoothly between current step's `from` and `to`
    const curStep = anim.flatSteps[anim.currentStepIdx];
    const fromW = this.cellToWorld(curStep.from.r, curStep.from.c);
    const toW = this.cellToWorld(curStep.to.r, curStep.to.c);

    if (curStep.isWarp) {
      // Instant blink across portal
      this.catRig.root.position.set(toW.x, PIT_FLOOR_Y, toW.z);
      this.catContactShadow.position.set(toW.x, PIT_FLOOR_Y + 0.015, toW.z);
      this.stretchBoxMesh.visible = false;
    } else {
      const t = Math.min(1, anim.stepProgress);
      const hx = THREE.MathUtils.lerp(fromW.x, toW.x, t);
      const hz = THREE.MathUtils.lerp(fromW.z, toW.z, t);
      this.catRig.root.position.set(hx, PIT_FLOOR_Y, hz);
      this.catContactShadow.position.set(hx, PIT_FLOOR_Y + 0.015, hz);

      // Stretch seamless bridge right between `from` and current head position
      const dx = hx - fromW.x;
      const dz = hz - fromW.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.02) {
        this.stretchBoxMesh.visible = true;
        this.stretchBoxMesh.position.set(
          (fromW.x + hx) / 2,
          PIT_FLOOR_Y + BODY_HEIGHT / 2,
          (fromW.z + hz) / 2,
        );
        if (Math.abs(dx) >= Math.abs(dz)) {
          this.stretchBoxMesh.scale.set(dist + 0.12, 1, 0.992);
        } else {
          this.stretchBoxMesh.scale.set(0.992, 1, dist + 0.12);
        }
      }
    }
  }

  private updateFrame(dt: number): void {
    this.elapsed += dt;

    // 1. Slide kinematics
    this.updateSlideAnimation(dt);

    // 2. Cat head idle life (gentle breathing, ear twitch, periodic blink, squash-and-stretch, bump)
    const breathe = 1 + Math.sin(this.elapsed * 3.1) * 0.018;
    let sx = 1;
    let sy = breathe;
    let sz = 1;

    if (this.squashTimer > 0) {
      this.squashTimer = Math.max(0, this.squashTimer - dt);
      const wave = Math.sin((this.squashTimer / 0.2) * Math.PI);
      if (this.squashAxis === 'x') {
        sx = 1 - wave * 0.18;
        sz = 1 + wave * 0.14;
        sy = 1 + wave * 0.12;
      } else {
        sz = 1 - wave * 0.18;
        sx = 1 + wave * 0.14;
        sy = 1 + wave * 0.12;
      }
    }
    this.catRig.inner.scale.set(sx, sy, sz);

    // Cute ear twitch, floating Halo, flapping Cloud Wings & dancing Solar Flame animations
    const earBob = Math.sin(this.elapsed * 2.4) * 0.012;
    this.catRig.leftEar.position.y = BODY_HEIGHT + 0.025 + Math.max(0, earBob);
    this.catRig.rightEar.position.y = BODY_HEIGHT + 0.025 + Math.max(0, -earBob);
    if (this.catRig.haloMesh.visible) {
      this.catRig.haloMesh.position.y = Math.sin(this.elapsed * 3.4) * 0.045;
      this.catRig.haloMesh.rotation.y = this.elapsed * 1.1;
    }
    if (this.catRig.wingsGroup.visible) {
      const flap = Math.sin(this.elapsed * 6.2) * 0.26;
      this.catRig.leftWing.rotation.z = 0.14 + flap;
      this.catRig.rightWing.rotation.z = -0.14 - flap;
    }
    if (this.catRig.flameGroup.visible) {
      const flicker = 1 + Math.sin(this.elapsed * 11.5) * 0.14 + Math.cos(this.elapsed * 7.2) * 0.08;
      this.catRig.flameGroup.scale.set(1, flicker, 1);
      this.catRig.flameGroup.position.y = Math.sin(this.elapsed * 8.4) * 0.018;
    }
    if (this.catRig.laurelGroup.visible) {
      this.catRig.laurelStarMesh.rotation.y = this.elapsed * 2.2;
      this.catRig.laurelStarMesh.position.y = BODY_HEIGHT + 0.25 + Math.sin(this.elapsed * 3.8) * 0.04;
    }

    // Live animated skin shimmer across head & stretched body (zero-GC)
    if (this.currentSkin.animationType) {
      this.catRig.updateAnimatedSkin(this.elapsed, this.currentSkin);
      updateAnimatedBodyMaterials(this.elapsed, this.currentSkin, this.sharedBodyMaterials);
    }

    // Blocked bump nudge
    if (this.bumpTimer > 0) {
      this.bumpTimer = Math.max(0, this.bumpTimer - dt);
      const d = DIR_DELTA[this.bumpDir];
      const nudge = Math.sin((this.bumpTimer / 0.16) * Math.PI) * 0.14;
      this.catRig.inner.position.set(d.c * nudge, 0, d.r * nudge);
    } else {
      this.catRig.inner.position.set(0, 0, 0);
    }

    // Periodic blink when normal
    if (this.currentExpr === 'normal' && !this.activeSlide) {
      if (this.blinkActive > 0) {
        this.blinkActive -= dt;
        if (this.blinkActive <= 0) {
          this.catRig.setExpression('normal');
        }
      } else {
        this.blinkCooldown -= dt;
        if (this.blinkCooldown <= 0) {
          this.blinkActive = 0.13;
          this.blinkCooldown = 2.6 + Math.random() * 2.5;
          this.catRig.setExpression('blink');
        }
      }
    }

    // 3. Spin portals & gently sway biome props
    for (const p of this.portalRings) {
      p.outer.rotation.z = this.elapsed * 1.4;
      p.inner.rotation.z = -this.elapsed * 2.4;
    }
    for (let i = 0; i < this.animatedProps.length; i++) {
      const prop = this.animatedProps[i];
      prop.rotation.y = Math.sin(this.elapsed * 1.4 + i * 0.9) * 0.12;
    }

    // 4. Animate 3D Hint chevron arrow
    if (this.hintGroup.children.length > 0) {
      const arrow = this.hintGroup.children[0];
      const { baseX, baseZ, dir } = arrow.userData as {
        baseX: number;
        baseZ: number;
        dir: Direction;
      };
      const delta = DIR_DELTA[dir];
      const bob = Math.sin(this.elapsed * 7.5) * 0.12;
      arrow.position.set(baseX + delta.c * bob, 0.32 + Math.abs(bob) * 0.4, baseZ + delta.r * bob);
    }

    // 5. Pulse unfilled gap highlights when trapped
    if (this.gapMeshes.length > 0) {
      const pulse = 0.18 + (Math.sin(this.elapsed * 6.5) * 0.5 + 0.5) * 0.34;
      for (const m of this.gapMeshes) {
        (m.material as THREE.MeshBasicMaterial).opacity = pulse;
      }
    }

    // 6. Update 3D tumbling confetti
    if (this.confettiActive) {
      let anyAlive = false;
      for (const p of this.confettiPieces) {
        if (!p.mesh.visible) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.mesh.visible = false;
          continue;
        }
        anyAlive = true;
        p.vy -= 7.8 * dt; // gravity
        p.vx *= 1 - 0.8 * dt;
        p.vz *= 1 - 0.8 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += p.rx * dt;
        p.mesh.rotation.y += p.ry * dt;
        p.mesh.rotation.z += p.rz * dt;
      }
      if (!anyAlive) this.confettiActive = false;
    }

    // 6.5. Smooth biome atmosphere, lighting & dynamic 3D weather transition
    const atmoLerp = 1 - Math.exp(-3.6 * dt);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(this.targetBgColor, atmoLerp);
    }
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.lerp(this.targetFogColor, atmoLerp);
    }
    this.keyLight.color.lerp(this.targetKeyColor, atmoLerp);
    this.keyLight.intensity = THREE.MathUtils.lerp(this.keyLight.intensity, this.targetKeyIntensity, atmoLerp);
    this.hemiLight.color.lerp(this.targetHemiSkyColor, atmoLerp);
    this.hemiLight.groundColor.lerp(this.targetHemiGroundColor, atmoLerp);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, this.targetHemiIntensity, atmoLerp);
    this.rimLight.color.lerp(this.targetRimColor, atmoLerp);
    this.rimLight.intensity = THREE.MathUtils.lerp(this.rimLight.intensity, this.targetRimIntensity, atmoLerp);
    this.weatherSystem.update(dt);

    // 7. Smooth exponential camera damping + subtle title orbit + impact micro-shake + HUD view-offset
    const dampLambda = this.reducedMotion ? 18 : 7.0;
    const dampAlpha = 1 - Math.exp(-dampLambda * dt);

    if (this.isTitleShowcase && !this.reducedMotion) {
      const orbitX = Math.sin(this.elapsed * 0.32) * 1.15;
      const orbitZ = Math.cos(this.elapsed * 0.32) * 0.5;
      this._tmpVec.set(this.camPosTarget.x + orbitX, this.camPosTarget.y, this.camPosTarget.z + orbitZ);
      this.camPosCurrent.lerp(this._tmpVec, 1 - Math.exp(-3.0 * dt));
    } else {
      this.camPosCurrent.lerp(this.camPosTarget, dampAlpha);
    }
    this.camLookCurrent.lerp(this.camLookTarget, dampAlpha);

    const prevOffX = this.viewOffsetCurrentX;
    const prevOffY = this.viewOffsetCurrentY;
    this.viewOffsetCurrentX = THREE.MathUtils.lerp(this.viewOffsetCurrentX, this.viewOffsetTargetX, dampAlpha);
    this.viewOffsetCurrentY = THREE.MathUtils.lerp(this.viewOffsetCurrentY, this.viewOffsetTargetY, dampAlpha);
    if (
      Math.abs(this.viewOffsetCurrentX - prevOffX) > 0.05 ||
      Math.abs(this.viewOffsetCurrentY - prevOffY) > 0.05
    ) {
      this.applyCameraViewOffset();
    }

    let shakeX = 0;
    let shakeZ = 0;
    if (!this.reducedMotion && this.shakeIntensity > 0.001) {
      shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      shakeZ = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.exp(-18 * dt);
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.position.set(
      this.camPosCurrent.x + shakeX,
      this.camPosCurrent.y,
      this.camPosCurrent.z + shakeZ,
    );
    this.camera.lookAt(this.camLookCurrent);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const rawDt = this._clock.getDelta();
    const dt = Math.min(rawDt, 0.05);

    this.updateFrame(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    this.reducedMotionMedia?.removeEventListener?.('change', this.handleReducedMotionChange);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.handlePointerDown);
    el.removeEventListener('pointermove', this.handlePointerMove);
    el.removeEventListener('pointerup', this.handlePointerUp);
    el.removeEventListener('pointercancel', this.handlePointerUp);
    el.removeEventListener('webglcontextlost', this.handleContextLost);
    el.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.disposeGroupChildren(this.boardGroup);
    this.disposeGroupChildren(this.catBodyContainer);
    this.disposeGroupChildren(this.gapHighlightGroup);
    this.disposeGroupChildren(this.hintGroup);
    this.disposeGroupChildren(this.confettiGroup);

    this.levelTextures.forEach((t) => t.dispose());
    this.sharedBodyMaterials.bodyMain.dispose();
    this.sharedBodyMaterials.bodyHighlight.dispose();
    this.sharedBodyMaterials.bodyStripe.dispose();
    this.stretchBoxMesh.geometry.dispose();
    this.catContactShadow.geometry.dispose();
    (this.catContactShadow.material as THREE.Material).dispose();

    this.weatherSystem.dispose();
    if (this.scene.environment) {
      this.scene.environment.dispose();
    }
    this.renderer.dispose();
    if (el.parentNode) {
      el.parentNode.removeChild(el);
    }
  }
}
