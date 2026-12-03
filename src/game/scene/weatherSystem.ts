import * as THREE from 'three';
import { BiomeId, VoxelThemeId } from '../types';

export type WeatherStyle =
  | 'sun_motes'
  | 'meadow_pollen'
  | 'snowfall'
  | 'sakura_petals'
  | 'starlight_fireflies'
  | 'cyber_sparks'
  | 'volcanic_embers';

export interface AtmosphereProfile {
  label: string;
  weatherStyle: WeatherStyle;
  zenithHex: string;
  horizonHex: string;
  glowHex: string;
  starIntensity: number; // 0 = daytime, 1 = crisp night stars
  particlePrimaryHex: string;
  particleSecondaryHex: string;
  particleEmissiveHex: string;
  particleEmissiveIntensity: number;
  windX: number;
  fallSpeed: number; // negative = falls down, positive = rises up
  driftAmp: number;
  baseScale: number;
}

const BIOME_ATMOSPHERES: Record<BiomeId, AtmosphereProfile> = {
  peach: {
    label: 'Warm Sunbeams',
    weatherStyle: 'sun_motes',
    zenithHex: '#FFE0B8',
    horizonHex: '#FBB68B',
    glowHex: '#FFF6D8',
    starIntensity: 0,
    particlePrimaryHex: '#FFF6CC',
    particleSecondaryHex: '#FFD59E',
    particleEmissiveHex: '#FFE8A3',
    particleEmissiveIntensity: 0.45,
    windX: 0.55,
    fallSpeed: -0.22,
    driftAmp: 0.42,
    baseScale: 0.085,
  },
  meadow: {
    label: 'Floating Pollen',
    weatherStyle: 'meadow_pollen',
    zenithHex: '#92EEB6',
    horizonHex: '#46D452',
    glowHex: '#E9FFCC',
    starIntensity: 0,
    particlePrimaryHex: '#FFFFFF',
    particleSecondaryHex: '#FEF08A',
    particleEmissiveHex: '#FFFBEB',
    particleEmissiveIntensity: 0.35,
    windX: 0.42,
    fallSpeed: -0.18,
    driftAmp: 0.58,
    baseScale: 0.09,
  },
  frost: {
    label: 'Alpine Snowfall',
    weatherStyle: 'snowfall',
    zenithHex: '#D8F3FF',
    horizonHex: '#93D8FA',
    glowHex: '#FFFFFF',
    starIntensity: 0.05,
    particlePrimaryHex: '#FFFFFF',
    particleSecondaryHex: '#E0F2FE',
    particleEmissiveHex: '#E0F2FE',
    particleEmissiveIntensity: 0.35,
    windX: 0.35,
    fallSpeed: -1.15,
    driftAmp: 0.65,
    baseScale: 0.1,
  },
  sakura: {
    label: 'Cherry Blossoms',
    weatherStyle: 'sakura_petals',
    zenithHex: '#FFE2EC',
    horizonHex: '#F9B4C8',
    glowHex: '#FFF5F8',
    starIntensity: 0,
    particlePrimaryHex: '#FFD6E7',
    particleSecondaryHex: '#FFF5F9',
    particleEmissiveHex: '#FFB8D4',
    particleEmissiveIntensity: 0.2,
    windX: 1.05,
    fallSpeed: -0.78,
    driftAmp: 0.85,
    baseScale: 0.135,
  },
  twilight: {
    label: 'Starlight Fireflies',
    weatherStyle: 'starlight_fireflies',
    zenithHex: '#251F52',
    horizonHex: '#6B62B8',
    glowHex: '#C4B5FD',
    starIntensity: 0.9,
    particlePrimaryHex: '#FEF08A',
    particleSecondaryHex: '#E9D5FF',
    particleEmissiveHex: '#FACC15',
    particleEmissiveIntensity: 0.95,
    windX: 0.18,
    fallSpeed: 0.32,
    driftAmp: 0.72,
    baseScale: 0.088,
  },
};

const THEME_ATMOSPHERE_OVERRIDES: Partial<Record<VoxelThemeId, AtmosphereProfile>> = {
  wood: {
    label: 'Workshop Sunmotes',
    weatherStyle: 'sun_motes',
    zenithHex: '#F2CFA2',
    horizonHex: '#D59D64',
    glowHex: '#FFF3D6',
    starIntensity: 0,
    particlePrimaryHex: '#FFF7E0',
    particleSecondaryHex: '#FDE68A',
    particleEmissiveHex: '#FDE68A',
    particleEmissiveIntensity: 0.35,
    windX: 0.32,
    fallSpeed: -0.15,
    driftAmp: 0.4,
    baseScale: 0.08,
  },
  ice: {
    label: 'Glacier Flurry',
    weatherStyle: 'snowfall',
    zenithHex: '#E8F9FF',
    horizonHex: '#B6EBFF',
    glowHex: '#FFFFFF',
    starIntensity: 0.08,
    particlePrimaryHex: '#FFFFFF',
    particleSecondaryHex: '#BAE6FD',
    particleEmissiveHex: '#E0F2FE',
    particleEmissiveIntensity: 0.4,
    windX: 0.48,
    fallSpeed: -1.35,
    driftAmp: 0.72,
    baseScale: 0.105,
  },
  neon: {
    label: 'Synth Data Sparks',
    weatherStyle: 'cyber_sparks',
    zenithHex: '#0A081A',
    horizonHex: '#181633',
    glowHex: '#22D3EE',
    starIntensity: 0.85,
    particlePrimaryHex: '#67E8F9',
    particleSecondaryHex: '#F472B6',
    particleEmissiveHex: '#22D3EE',
    particleEmissiveIntensity: 1.0,
    windX: 0.12,
    fallSpeed: 0.95,
    driftAmp: 0.25,
    baseScale: 0.09,
  },
  marble: {
    label: 'Golden Sunbeams',
    weatherStyle: 'sun_motes',
    zenithHex: '#FFFFFF',
    horizonHex: '#F0EDE7',
    glowHex: '#FEF3C7',
    starIntensity: 0,
    particlePrimaryHex: '#FDE68A',
    particleSecondaryHex: '#FFFFFF',
    particleEmissiveHex: '#F59E0B',
    particleEmissiveIntensity: 0.4,
    windX: 0.24,
    fallSpeed: -0.14,
    driftAmp: 0.36,
    baseScale: 0.082,
  },
  obsidian: {
    label: 'Rising Lava Embers',
    weatherStyle: 'volcanic_embers',
    zenithHex: '#120D14',
    horizonHex: '#28252E',
    glowHex: '#F97316',
    starIntensity: 0.45,
    particlePrimaryHex: '#FDBA74',
    particleSecondaryHex: '#F97316',
    particleEmissiveHex: '#EA580C',
    particleEmissiveIntensity: 1.0,
    windX: 0.38,
    fallSpeed: 1.15,
    driftAmp: 0.55,
    baseScale: 0.09,
  },
};

export function resolveAtmosphereProfile(
  biomeId: BiomeId,
  themeId: VoxelThemeId,
): AtmosphereProfile {
  return THEME_ATMOSPHERE_OVERRIDES[themeId] ?? BIOME_ATMOSPHERES[biomeId];
}

const PARTICLE_COUNT = 72;
const VOLUME_HALF_X = 12.5;
const VOLUME_HALF_Z = 10.5;
const VOLUME_MIN_Y = 0.25;
const VOLUME_MAX_Y = 8.5;

/**
 * Procedural 3D Skybox Dome + Dynamic Biome Weather Particle Engine.
 * Smoothly interpolates sky gradients, horizon glow, starlight, and weather particles
 * when transitioning across biomes and themes with zero per-frame allocations.
 */
export class WeatherAtmosphereSystem {
  public readonly group = new THREE.Group();

  private readonly skyMesh: THREE.Mesh;
  private readonly skyUniforms: {
    uZenith: { value: THREE.Color };
    uHorizon: { value: THREE.Color };
    uGlow: { value: THREE.Color };
    uStarIntensity: { value: number };
    uTime: { value: number };
  };

  private readonly particlesMesh: THREE.InstancedMesh;
  private readonly particleMat: THREE.MeshStandardMaterial;

  // Flat typed arrays for zero-GC updates
  private readonly posX = new Float32Array(PARTICLE_COUNT);
  private readonly posY = new Float32Array(PARTICLE_COUNT);
  private readonly posZ = new Float32Array(PARTICLE_COUNT);
  private readonly phase = new Float32Array(PARTICLE_COUNT);
  private readonly speedMul = new Float32Array(PARTICLE_COUNT);
  private readonly scaleMul = new Float32Array(PARTICLE_COUNT);
  private readonly rotSpeed = new Float32Array(PARTICLE_COUNT);

  // Smooth transition targets
  private targetProfile: AtmosphereProfile;
  private readonly targetZenith = new THREE.Color();
  private readonly targetHorizon = new THREE.Color();
  private readonly targetGlow = new THREE.Color();
  private readonly targetEmissive = new THREE.Color();
  private readonly curColorA = new THREE.Color();
  private readonly curColorB = new THREE.Color();
  private readonly targetColorA = new THREE.Color();
  private readonly targetColorB = new THREE.Color();

  private weatherEnabled = true;
  private reducedMotion = false;
  private weatherFade = 1;
  private elapsed = 0;

  // Reusable scratch objects
  private readonly _dummy = new THREE.Object3D();
  private readonly _tmpColor = new THREE.Color();

  constructor(initialProfile: AtmosphereProfile) {
    this.targetProfile = initialProfile;

    if (typeof window !== 'undefined' && window.matchMedia) {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    // 1. Procedural Atmospheric Skybox Dome (seamless zenith-to-horizon + sun halo + subtle night stars)
    this.skyUniforms = {
      uZenith: { value: new THREE.Color(initialProfile.zenithHex) },
      uHorizon: { value: new THREE.Color(initialProfile.horizonHex) },
      uGlow: { value: new THREE.Color(initialProfile.glowHex) },
      uStarIntensity: { value: initialProfile.starIntensity },
      uTime: { value: 0 },
    };

    const skyGeo = new THREE.SphereGeometry(68, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGlow;
        uniform float uStarIntensity;
        uniform float uTime;
        varying vec3 vWorldDir;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y * 1.15 + 0.15, 0.0, 1.0);
          vec3 col = mix(uHorizon, uZenith, smoothstep(0.0, 0.88, h));

          // Soft key-light atmospheric sun/moon glow in upper-right quadrant
          vec3 sunDir = normalize(vec3(0.42, 0.72, -0.35));
          float sunAmt = max(dot(dir, sunDir), 0.0);
          col = mix(col, uGlow, pow(sunAmt, 6.0) * 0.32);

          // Crisp procedural twinkling stars for twilight / neon / obsidian skies
          if (uStarIntensity > 0.01 && dir.y > 0.05) {
            vec2 starUv = floor(dir.xz / (dir.y + 0.35) * 42.0);
            float n = hash21(starUv);
            if (n > 0.968) {
              float twinkle = 0.55 + 0.45 * sin(uTime * 2.2 + n * 90.0);
              float fade = smoothstep(0.05, 0.35, dir.y);
              col += vec3(0.95, 0.96, 1.0) * uStarIntensity * twinkle * fade * 0.75;
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.skyMesh.renderOrder = -10;
    this.group.add(this.skyMesh);

    // 2. Dynamic Biome Weather Particles (single InstancedMesh draw call!)
    const particleGeo = new THREE.OctahedronGeometry(0.55, 0);
    this.particleMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      emissive: new THREE.Color(initialProfile.particleEmissiveHex),
      emissiveIntensity: initialProfile.particleEmissiveIntensity,
      roughness: 0.35,
      metalness: 0.05,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    });

    this.particlesMesh = new THREE.InstancedMesh(particleGeo, this.particleMat, PARTICLE_COUNT);
    this.particlesMesh.frustumCulled = false;
    this.particlesMesh.castShadow = false;
    this.particlesMesh.receiveShadow = false;

    // Seed particles deterministically across the atmospheric volume
    let s = 90210;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    this.curColorA.set(initialProfile.particlePrimaryHex);
    this.curColorB.set(initialProfile.particleSecondaryHex);
    this.targetColorA.copy(this.curColorA);
    this.targetColorB.copy(this.curColorB);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      this.posX[i] = (rand() - 0.5) * VOLUME_HALF_X * 2;
      this.posY[i] = VOLUME_MIN_Y + rand() * (VOLUME_MAX_Y - VOLUME_MIN_Y);
      this.posZ[i] = (rand() - 0.5) * VOLUME_HALF_Z * 2;
      this.phase[i] = rand() * Math.PI * 2;
      this.speedMul[i] = 0.65 + rand() * 0.75;
      this.scaleMul[i] = 0.65 + rand() * 0.75;
      this.rotSpeed[i] = (rand() - 0.5) * 2.8;

      this._tmpColor.copy(i % 2 === 0 ? this.curColorA : this.curColorB);
      this.particlesMesh.setColorAt(i, this._tmpColor);
    }
    if (this.particlesMesh.instanceColor) {
      this.particlesMesh.instanceColor.needsUpdate = true;
    }

    this.group.add(this.particlesMesh);
    this.setProfile(initialProfile, true);
  }

  public setWeatherEnabled(enabled: boolean): void {
    this.weatherEnabled = enabled;
    this.particlesMesh.visible = enabled;
  }

  public setProfile(profile: AtmosphereProfile, immediate = false): void {
    const styleChanged = this.targetProfile.weatherStyle !== profile.weatherStyle;
    this.targetProfile = profile;
    this.targetZenith.set(profile.zenithHex);
    this.targetHorizon.set(profile.horizonHex);
    this.targetGlow.set(profile.glowHex);
    this.targetEmissive.set(profile.particleEmissiveHex);
    this.targetColorA.set(profile.particlePrimaryHex);
    this.targetColorB.set(profile.particleSecondaryHex);

    if (immediate) {
      this.skyUniforms.uZenith.value.copy(this.targetZenith);
      this.skyUniforms.uHorizon.value.copy(this.targetHorizon);
      this.skyUniforms.uGlow.value.copy(this.targetGlow);
      this.skyUniforms.uStarIntensity.value = profile.starIntensity;
      this.particleMat.emissive.copy(this.targetEmissive);
      this.particleMat.emissiveIntensity = profile.particleEmissiveIntensity;
      this.curColorA.copy(this.targetColorA);
      this.curColorB.copy(this.targetColorB);
      this.applyInstanceColors();
      this.weatherFade = 1;
    } else if (styleChanged) {
      // Soft cross-fade dip when weather style switches between biomes
      this.weatherFade = 0.15;
    }
  }

  private applyInstanceColors(): void {
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      this._tmpColor.copy(i % 2 === 0 ? this.curColorA : this.curColorB);
      this.particlesMesh.setColorAt(i, this._tmpColor);
    }
    if (this.particlesMesh.instanceColor) {
      this.particlesMesh.instanceColor.needsUpdate = true;
    }
  }

  public update(dt: number): void {
    const motionFactor = this.reducedMotion ? 0.25 : 1.0;
    this.elapsed += dt * motionFactor;
    this.skyUniforms.uTime.value = this.elapsed;

    // 1. Smoothly damp skybox colors & stars toward target biome atmosphere
    const colorBlend = 1 - Math.exp(-3.4 * dt);
    this.skyUniforms.uZenith.value.lerp(this.targetZenith, colorBlend);
    this.skyUniforms.uHorizon.value.lerp(this.targetHorizon, colorBlend);
    this.skyUniforms.uGlow.value.lerp(this.targetGlow, colorBlend);
    this.skyUniforms.uStarIntensity.value = THREE.MathUtils.lerp(
      this.skyUniforms.uStarIntensity.value,
      this.targetProfile.starIntensity,
      colorBlend,
    );

    if (!this.weatherEnabled) return;

    // Smoothly blend weather particle palette & fade back up
    const prevAR = this.curColorA.r;
    const prevAG = this.curColorA.g;
    const prevAB = this.curColorA.b;
    this.curColorA.lerp(this.targetColorA, colorBlend);
    this.curColorB.lerp(this.targetColorB, colorBlend);
    if (
      Math.abs(this.curColorA.r - prevAR) +
        Math.abs(this.curColorA.g - prevAG) +
        Math.abs(this.curColorA.b - prevAB) >
      0.001
    ) {
      this.applyInstanceColors();
    }

    this.particleMat.emissive.lerp(this.targetEmissive, colorBlend);
    this.particleMat.emissiveIntensity = THREE.MathUtils.lerp(
      this.particleMat.emissiveIntensity,
      this.targetProfile.particleEmissiveIntensity,
      colorBlend,
    );
    this.weatherFade = THREE.MathUtils.lerp(this.weatherFade, 1, 1 - Math.exp(-3.0 * dt));
    this.particleMat.opacity = 0.86 * this.weatherFade;

    // 2. Advance biome-specific weather kinematics (zero allocations!)
    const prof = this.targetProfile;
    const style = prof.weatherStyle;
    const moveDt = dt * motionFactor;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const ph = this.phase[i];
      const sp = this.speedMul[i];

      this.posX[i] += (prof.windX * sp + Math.sin(this.elapsed * 0.9 + ph) * prof.driftAmp * 0.45) * moveDt;
      this.posY[i] += prof.fallSpeed * sp * moveDt;
      this.posZ[i] += Math.cos(this.elapsed * 0.75 + ph * 1.3) * prof.driftAmp * 0.35 * moveDt;

      // Wrap seamlessly inside bounding volume
      if (this.posX[i] > VOLUME_HALF_X) this.posX[i] -= VOLUME_HALF_X * 2;
      else if (this.posX[i] < -VOLUME_HALF_X) this.posX[i] += VOLUME_HALF_X * 2;

      if (this.posZ[i] > VOLUME_HALF_Z) this.posZ[i] -= VOLUME_HALF_Z * 2;
      else if (this.posZ[i] < -VOLUME_HALF_Z) this.posZ[i] += VOLUME_HALF_Z * 2;

      if (this.posY[i] < VOLUME_MIN_Y) {
        this.posY[i] = VOLUME_MAX_Y;
      } else if (this.posY[i] > VOLUME_MAX_Y) {
        this.posY[i] = VOLUME_MIN_Y;
      }

      const s = prof.baseScale * this.scaleMul[i];
      let sx = s;
      let sy = s;
      let sz = s;

      // Distinct silhouettes per weather type
      if (style === 'sakura_petals') {
        sx = s * 1.45;
        sy = s * 0.22;
        sz = s * 0.9;
      } else if (style === 'cyber_sparks') {
        sx = s * 0.42;
        sy = s * 2.4;
        sz = s * 0.42;
      } else if (style === 'volcanic_embers') {
        const flicker = 0.72 + 0.35 * Math.sin(this.elapsed * 7.5 + ph * 3);
        sx = s * flicker;
        sy = s * 1.35 * flicker;
        sz = s * flicker;
      } else if (style === 'starlight_fireflies') {
        const glow = 0.65 + 0.45 * Math.sin(this.elapsed * 3.6 + ph * 2);
        sx = s * glow;
        sy = s * glow;
        sz = s * glow;
      }

      this._dummy.position.set(this.posX[i], this.posY[i], this.posZ[i]);
      if (style === 'cyber_sparks') {
        this._dummy.rotation.set(0, this.elapsed * this.rotSpeed[i], 0);
      } else {
        this._dummy.rotation.set(
          this.elapsed * this.rotSpeed[i] + ph,
          this.elapsed * this.rotSpeed[i] * 0.7,
          Math.sin(this.elapsed * 1.2 + ph) * 0.6,
        );
      }
      this._dummy.scale.set(sx, sy, sz);
      this._dummy.updateMatrix();
      this.particlesMesh.setMatrixAt(i, this._dummy.matrix);
    }

    this.particlesMesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.skyMesh.geometry.dispose();
    (this.skyMesh.material as THREE.Material).dispose();
    this.particlesMesh.geometry.dispose();
    this.particleMat.dispose();
  }
}
