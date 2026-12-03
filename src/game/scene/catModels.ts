import * as THREE from 'three';
import { CatSkinPalette } from '../biomes';
import { ThemePropStyle } from '../themes';
import { CatFaceId, CellPos } from '../types';

// Reusable zero-GC scratch colors for live animated skins (aurora, ember, cyber, crystal, sovereign)
const _animColorA = new THREE.Color();
const _animColorB = new THREE.Color();
const _animColorC = new THREE.Color();
const _animEmissive = new THREE.Color();

export interface CatHeadRig {
  root: THREE.Group;
  inner: THREE.Group;
  leftEar: THREE.Mesh;
  rightEar: THREE.Mesh;
  eyesNormal: THREE.Group;
  eyesHappy: THREE.Group;
  eyesTrapped: THREE.Group;
  haloMesh: THREE.Group;
  wingsGroup: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  flameGroup: THREE.Group;
  laurelGroup: THREE.Group;
  laurelStarMesh: THREE.Mesh;
  applySkin: (skin: CatSkinPalette) => void;
  updateAnimatedSkin: (elapsed: number, skin: CatSkinPalette) => void;
  applyFace: (faceId: CatFaceId) => void;
  setExpression: (expr: 'normal' | 'happy' | 'trapped' | 'blink') => void;
}

/**
 * Builds the iconic blocky Longcat head as a composite multi-part THREE.Group with
 * 12 unlockable & premium animated 3D Cat Face styles/accessories.
 */
export function buildCatHeadRig(
  skin: CatSkinPalette,
  tileHeight = 0.62,
  initialFace: CatFaceId = 'classic',
): CatHeadRig {
  const root = new THREE.Group();
  const inner = new THREE.Group();
  root.add(inner);

  const crownMat = new THREE.MeshStandardMaterial({
    color: skin.headCrownHex,
    roughness: 0.46,
    metalness: 0.04,
  });
  const earMat = new THREE.MeshStandardMaterial({
    color: skin.earHex,
    roughness: 0.54,
    metalness: 0.04,
  });
  const muzzleMat = new THREE.MeshStandardMaterial({
    color: skin.muzzleHex,
    roughness: 0.36,
    metalness: 0.02,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: skin.eyeHex,
    roughness: 0.14,
    metalness: 0.18,
  });
  const noseMat = new THREE.MeshStandardMaterial({
    color: skin.noseHex,
    roughness: 0.32,
    metalness: 0.05,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: skin.blushHex,
    roughness: 0.65,
    metalness: 0,
  });
  const highlightMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.1,
    metalness: 0.1,
  });

  // 1. Primary silhouette: Bevelled rectangular cranium (ExtrudeGeometry)
  const w = 0.94;
  const d = 0.94;
  const shape = new THREE.Shape();
  const r = 0.06;
  shape.moveTo(-w / 2 + r, -d / 2);
  shape.lineTo(w / 2 - r, -d / 2);
  shape.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
  shape.lineTo(w / 2, d / 2 - r);
  shape.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
  shape.lineTo(-w / 2 + r, d / 2);
  shape.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
  shape.lineTo(-w / 2, -d / 2 + r);
  shape.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);

  const craniumGeo = new THREE.ExtrudeGeometry(shape, {
    depth: tileHeight - 0.06,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  craniumGeo.rotateX(-Math.PI / 2);
  const cranium = new THREE.Mesh(craniumGeo, crownMat);
  cranium.position.y = 0.03;
  cranium.castShadow = true;
  cranium.receiveShadow = true;
  inner.add(cranium);

  const topY = tileHeight;

  // 2. White lower muzzle & cheek plate (matching the exact crisp white lower half in screenshots!)
  const muzzleGeo = new THREE.BoxGeometry(0.955, tileHeight * 0.42, 0.47);
  const muzzle = new THREE.Mesh(muzzleGeo, muzzleMat);
  muzzle.position.set(0, tileHeight - tileHeight * 0.2 + 0.008, 0.245);
  muzzle.castShadow = true;
  muzzle.receiveShadow = true;
  inner.add(muzzle);

  // Small yellow forehead dip between the eyes (just like the pixel cat face in the screenshots!)
  const browTabGeo = new THREE.BoxGeometry(0.24, 0.04, 0.14);
  const browTab = new THREE.Mesh(browTabGeo, crownMat);
  browTab.position.set(0, topY + 0.008, 0.055);
  inner.add(browTab);

  // 3 & 4. Raised square voxel ears (top-left & top-right on upper face)
  const earGeo = new THREE.BoxGeometry(0.23, 0.08, 0.23);
  const leftEar = new THREE.Mesh(earGeo, earMat);
  leftEar.position.set(-0.27, topY + 0.025, -0.24);
  leftEar.castShadow = true;
  inner.add(leftEar);

  const rightEar = new THREE.Mesh(earGeo, earMat);
  rightEar.position.set(0.27, topY + 0.025, -0.24);
  rightEar.castShadow = true;
  inner.add(rightEar);

  // 5. Cute pink rectangular nose right under the brow dip
  const noseGeo = new THREE.BoxGeometry(0.21, 0.045, 0.12);
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0, topY + 0.02, 0.175);
  inner.add(nose);

  // 6 & 7. Subtle rosy cheek accents
  const blushGeo = new THREE.BoxGeometry(0.11, 0.025, 0.08);
  const leftBlush = new THREE.Mesh(blushGeo, blushMat);
  leftBlush.position.set(-0.37, topY + 0.012, 0.32);
  inner.add(leftBlush);

  const rightBlush = new THREE.Mesh(blushGeo, blushMat);
  rightBlush.position.set(0.37, topY + 0.012, 0.32);
  inner.add(rightBlush);

  // 8. Normal Eyes Group (two crisp vertical charcoal rectangles + subtle white specular dots)
  const eyesNormal = new THREE.Group();
  const eyeGeo = new THREE.BoxGeometry(0.125, 0.05, 0.25);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.26, topY + 0.02, 0.14);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.26, topY + 0.02, 0.14);

  const glintGeo = new THREE.BoxGeometry(0.04, 0.055, 0.04);
  const leftGlint = new THREE.Mesh(glintGeo, highlightMat);
  leftGlint.position.set(-0.285, topY + 0.025, 0.075);
  const rightGlint = new THREE.Mesh(glintGeo, highlightMat);
  rightGlint.position.set(0.235, topY + 0.025, 0.075);

  eyesNormal.add(leftEye, rightEye, leftGlint, rightGlint);
  inner.add(eyesNormal);

  // 9. Happy Victory Eyes Group (^ ^)
  const eyesHappy = new THREE.Group();
  const arcBarGeo = new THREE.BoxGeometry(0.11, 0.045, 0.045);
  [-0.26, 0.26].forEach((xCenter) => {
    const a1 = new THREE.Mesh(arcBarGeo, eyeMat);
    a1.position.set(xCenter - 0.04, topY + 0.022, 0.13);
    a1.rotation.y = Math.PI / 4;
    const a2 = new THREE.Mesh(arcBarGeo, eyeMat);
    a2.position.set(xCenter + 0.04, topY + 0.022, 0.13);
    a2.rotation.y = -Math.PI / 4;
    eyesHappy.add(a1, a2);
  });
  eyesHappy.visible = false;
  inner.add(eyesHappy);

  // 10. Trapped Eyes Group (X X)
  const eyesTrapped = new THREE.Group();
  const xBarGeo = new THREE.BoxGeometry(0.17, 0.045, 0.045);
  [-0.26, 0.26].forEach((xCenter) => {
    const b1 = new THREE.Mesh(xBarGeo, eyeMat);
    b1.position.set(xCenter, topY + 0.022, 0.14);
    b1.rotation.y = Math.PI / 4;
    const b2 = new THREE.Mesh(xBarGeo, eyeMat);
    b2.position.set(xCenter, topY + 0.022, 0.14);
    b2.rotation.y = -Math.PI / 4;
    eyesTrapped.add(b1, b2);
  });
  eyesTrapped.visible = false;
  inner.add(eyesTrapped);

  // 11. Subtle side whisker nubs
  const whiskerGeo = new THREE.BoxGeometry(0.08, 0.025, 0.028);
  [-1, 1].forEach((side) => {
    const w1 = new THREE.Mesh(whiskerGeo, earMat);
    w1.position.set(side * 0.49, topY - 0.1, 0.22);
    const w2 = new THREE.Mesh(whiskerGeo, earMat);
    w2.position.set(side * 0.49, topY - 0.1, 0.34);
    inner.add(w1, w2);
  });

  // ==================== 8 UNLOCKABLE 3D CAT FACE ACCESSORIES ====================
  const faceGroups: Partial<Record<CatFaceId, THREE.Group>> = {};

  // A. Cool Shades (sunglasses across eyes with cyan gleam bars)
  const shadesGroup = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#181826', roughness: 0.2, metalness: 0.4 });
  const lensMat = new THREE.MeshStandardMaterial({
    color: '#0F172A',
    emissive: '#0284C7',
    emissiveIntensity: 0.28,
    roughness: 0.12,
    metalness: 0.65,
  });
  const gleamMat = new THREE.MeshStandardMaterial({
    color: '#7DD3FC',
    emissive: '#38BDF8',
    emissiveIntensity: 0.7,
    roughness: 0.1,
  });
  const leftLens = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.24), lensMat);
  leftLens.position.set(-0.24, topY + 0.045, 0.14);
  const rightLens = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.24), lensMat);
  rightLens.position.set(0.24, topY + 0.045, 0.14);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.07), frameMat);
  bridge.position.set(0, topY + 0.045, 0.09);
  const lGleam = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.16), gleamMat);
  lGleam.position.set(-0.29, topY + 0.048, 0.12);
  lGleam.rotation.y = 0.45;
  const rGleam = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.16), gleamMat);
  rGleam.position.set(0.19, topY + 0.048, 0.12);
  rGleam.rotation.y = 0.45;
  shadesGroup.add(leftLens, rightLens, bridge, lGleam, rGleam);
  inner.add(shadesGroup);
  faceGroups.shades = shadesGroup;

  // B. Sakura Bow (pink twin-loop ribbon perched by right ear)
  const bowGroup = new THREE.Group();
  const bowMat = new THREE.MeshStandardMaterial({ color: '#EC4899', roughness: 0.42, metalness: 0.08 });
  const bowLightMat = new THREE.MeshStandardMaterial({ color: '#FBCFE8', roughness: 0.38 });
  const bowCenter = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.12), bowLightMat);
  bowCenter.position.set(0.31, topY + 0.085, -0.32);
  const bowLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.13), bowMat);
  bowLeft.position.set(0.18, topY + 0.085, -0.34);
  bowLeft.rotation.y = 0.35;
  const bowRight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.13), bowMat);
  bowRight.position.set(0.43, topY + 0.085, -0.25);
  bowRight.rotation.y = -0.35;
  bowGroup.add(bowCenter, bowLeft, bowRight);
  inner.add(bowGroup);
  faceGroups.blush_bow = bowGroup;

  // C. Starry Eyes (sparkling golden star pupils)
  const starryGroup = new THREE.Group();
  const starEyeMat = new THREE.MeshStandardMaterial({
    color: '#FEF08A',
    emissive: '#F59E0B',
    emissiveIntensity: 0.85,
    roughness: 0.15,
  });
  [-0.26, 0.26].forEach((xCenter) => {
    const sH = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.05), starEyeMat);
    sH.position.set(xCenter, topY + 0.04, 0.14);
    const sV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.15), starEyeMat);
    sV.position.set(xCenter, topY + 0.04, 0.14);
    starryGroup.add(sH, sV);
  });
  inner.add(starryGroup);
  faceGroups.starry = starryGroup;

  // D. Shadow Ninja Headband (crimson wrap + brushed steel forehead crest)
  const ninjaGroup = new THREE.Group();
  const clothMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.55 });
  const plateMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.25, metalness: 0.82 });
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.09, 0.16), clothMat);
  band.position.set(0, topY + 0.042, -0.05);
  const crestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.18), plateMat);
  crestPlate.position.set(0, topY + 0.048, -0.05);
  const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.08), clothMat);
  tail1.position.set(0.55, topY + 0.03, -0.14);
  tail1.rotation.y = -0.35;
  const tail2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.08), clothMat);
  tail2.position.set(0.53, topY + 0.03, -0.01);
  tail2.rotation.y = 0.25;
  ninjaGroup.add(band, crestPlate, tail1, tail2);
  inner.add(ninjaGroup);
  faceGroups.ninja = ninjaGroup;

  // E. Iron Paw Crown (Level 50 No-Undo reward — jagged royal gold & ruby crown)
  const crownGroup = new THREE.Group();
  const royalGoldMat = new THREE.MeshStandardMaterial({
    color: '#FACC15',
    emissive: '#D97706',
    emissiveIntensity: 0.22,
    roughness: 0.22,
    metalness: 0.85,
  });
  const rubyMat = new THREE.MeshStandardMaterial({
    color: '#F43F5E',
    emissive: '#E11D48',
    emissiveIntensity: 0.65,
    roughness: 0.15,
  });
  const crownBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.24), royalGoldMat);
  crownBase.position.set(0, topY + 0.08, -0.2);
  crownGroup.add(crownBase);
  [-0.21, 0, 0.21].forEach((px, idx) => {
    const spikeH = idx === 1 ? 0.19 : 0.13;
    const spike = new THREE.Mesh(new THREE.BoxGeometry(0.11, spikeH, 0.12), royalGoldMat);
    spike.position.set(px, topY + 0.14 + spikeH * 0.25, -0.2);
    crownGroup.add(spike);
  });
  const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), rubyMat);
  ruby.position.set(0, topY + 0.11, -0.07);
  crownGroup.add(ruby);
  inner.add(crownGroup);
  faceGroups.iron_crown = crownGroup;

  // F. Cyber Visor (glowing cyan synthwave visor bar)
  const visorGroup = new THREE.Group();
  const visorMat = new THREE.MeshStandardMaterial({
    color: '#67E8F9',
    emissive: '#06B6D4',
    emissiveIntensity: 0.95,
    roughness: 0.15,
    metalness: 0.35,
  });
  const visorBar = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.09, 0.22), visorMat);
  visorBar.position.set(0, topY + 0.055, 0.14);
  const earPodL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.18), frameMat);
  earPodL.position.set(-0.49, topY + 0.02, 0.08);
  const earPodR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.18), frameMat);
  earPodR.position.set(0.49, topY + 0.02, 0.08);
  visorGroup.add(visorBar, earPodL, earPodR);
  inner.add(visorGroup);
  faceGroups.cyber_visor = visorGroup;

  // G. Grandmaster Sovereign Halo (Level 100 Ultimate Reward — floating golden halo + violet diamond crest)
  const haloMesh = new THREE.Group();
  const haloMat = new THREE.MeshStandardMaterial({
    color: '#FEF08A',
    emissive: '#F59E0B',
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.85,
  });
  const diamondMat = new THREE.MeshStandardMaterial({
    color: '#C4B5FD',
    emissive: '#8B5CF6',
    emissiveIntensity: 0.85,
    roughness: 0.12,
    metalness: 0.4,
  });
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.048, 10, 28), haloMat);
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.set(0, topY + 0.26, -0.08);
  const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), diamondMat);
  crownGem.position.set(0, topY + 0.08, -0.06);
  haloMesh.add(haloRing, crownGem);
  inner.add(haloMesh);
  faceGroups.sovereign_halo = haloMesh;

  // H. Arcane Wizard Hat (tiered starlight indigo pointed hat with gold brim ribbon)
  const wizardGroup = new THREE.Group();
  const wizardClothMat = new THREE.MeshStandardMaterial({
    color: '#312E81',
    roughness: 0.48,
    metalness: 0.12,
  });
  const wizardBandMat = new THREE.MeshStandardMaterial({
    color: '#F59E0B',
    emissive: '#D97706',
    emissiveIntensity: 0.22,
    roughness: 0.26,
    metalness: 0.72,
  });
  const wizBrim = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.055, 0.78), wizardClothMat);
  wizBrim.position.set(0, topY + 0.07, -0.14);
  wizBrim.castShadow = true;
  const wizBand = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.52), wizardBandMat);
  wizBand.position.set(0, topY + 0.13, -0.15);
  const wizCone1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.44), wizardClothMat);
  wizCone1.position.set(0, topY + 0.24, -0.17);
  wizCone1.rotation.x = -0.12;
  const wizCone2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.28), wizardClothMat);
  wizCone2.position.set(0.03, topY + 0.37, -0.22);
  wizCone2.rotation.x = -0.24;
  wizCone2.rotation.z = -0.12;
  const wizTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), starEyeMat);
  wizTip.position.set(0.06, topY + 0.47, -0.26);
  wizardGroup.add(wizBrim, wizBand, wizCone1, wizCone2, wizTip);
  inner.add(wizardGroup);
  faceGroups.wizard_hat = wizardGroup;

  // I. Sir Whiskers (brass monocle with crystal lens & dapper curled voxel mustache)
  const monocleGroup = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#F59E0B',
    roughness: 0.22,
    metalness: 0.85,
  });
  const crystalLensMat = new THREE.MeshStandardMaterial({
    color: '#E0F2FE',
    emissive: '#38BDF8',
    emissiveIntensity: 0.28,
    roughness: 0.08,
    metalness: 0.3,
    transparent: true,
    opacity: 0.72,
  });
  const mustacheMat = new THREE.MeshStandardMaterial({ color: '#3F2E26', roughness: 0.58 });
  const monocleRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.028, 8, 18), brassMat);
  monocleRing.rotation.x = Math.PI / 2;
  monocleRing.position.set(0.26, topY + 0.055, 0.14);
  const monocleLens = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 16), crystalLensMat);
  monocleLens.position.set(0.26, topY + 0.052, 0.14);
  const monocleChain = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.025), brassMat);
  monocleChain.position.set(0.43, topY + 0.045, 0.2);
  monocleChain.rotation.y = -0.45;
  const stacheL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.075), mustacheMat);
  stacheL.position.set(-0.13, topY + 0.032, 0.29);
  stacheL.rotation.y = 0.2;
  const stacheR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.075), mustacheMat);
  stacheR.position.set(0.13, topY + 0.032, 0.29);
  stacheR.rotation.y = -0.2;
  const curlL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 0.07), mustacheMat);
  curlL.position.set(-0.25, topY + 0.032, 0.255);
  const curlR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 0.07), mustacheMat);
  curlR.position.set(0.25, topY + 0.032, 0.255);
  monocleGroup.add(monocleRing, monocleLens, monocleChain, stacheL, stacheR, curlL, curlR);
  inner.add(monocleGroup);
  faceGroups.royal_monocle = monocleGroup;

  // J. Cloud Wings (Premium Animated — twin feathered mini wings that flutter gently!)
  const wingsGroup = new THREE.Group();
  const featherWhiteMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    emissive: '#E0F2FE',
    emissiveIntensity: 0.24,
    roughness: 0.28,
    metalness: 0.1,
  });
  const featherGoldMat = new THREE.MeshStandardMaterial({
    color: '#FDE047',
    emissive: '#F59E0B',
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.72,
  });
  const buildWingSide = (side: -1 | 1): THREE.Group => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.48, topY - 0.06, -0.06);
    const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.18), featherWhiteMat);
    f1.position.set(side * 0.14, 0.05, -0.05);
    const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.14), featherWhiteMat);
    f2.position.set(side * 0.18, 0.01, 0.08);
    const f3 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.11), featherGoldMat);
    f3.position.set(side * 0.06, 0.065, -0.06);
    wing.add(f1, f2, f3);
    return wing;
  };
  const leftWing = buildWingSide(-1);
  const rightWing = buildWingSide(1);
  const wingBand = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.08), featherGoldMat);
  wingBand.position.set(0, topY + 0.05, -0.26);
  wingsGroup.add(leftWing, rightWing, wingBand);
  inner.add(wingsGroup);
  faceGroups.angel_wings = wingsGroup;

  // K. Solar Flame Crest (Premium Animated — blazing layered voxel flames dancing above head!)
  const flameGroup = new THREE.Group();
  const flameOuterMat = new THREE.MeshStandardMaterial({
    color: '#F97316',
    emissive: '#EA580C',
    emissiveIntensity: 0.85,
    roughness: 0.22,
  });
  const flameCoreMat = new THREE.MeshStandardMaterial({
    color: '#FEF08A',
    emissive: '#FACC15',
    emissiveIntensity: 1.0,
    roughness: 0.15,
  });
  const flameCrimsonMat = new THREE.MeshStandardMaterial({
    color: '#EF4444',
    emissive: '#DC2626',
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  const fCenter = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.14), flameOuterMat);
  fCenter.position.set(0, topY + 0.16, -0.14);
  const fCore = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.16), flameCoreMat);
  fCore.position.set(0, topY + 0.12, -0.14);
  const fLeft = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.2, 0.12), flameCrimsonMat);
  fLeft.position.set(-0.16, topY + 0.12, -0.16);
  fLeft.rotation.z = 0.24;
  const fRight = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.2, 0.12), flameCrimsonMat);
  fRight.position.set(0.16, topY + 0.12, -0.16);
  fRight.rotation.z = -0.24;
  const fGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), flameCoreMat);
  fGem.position.set(0, topY + 0.045, 0.04);
  flameGroup.add(fCenter, fCore, fLeft, fRight, fGem);
  inner.add(flameGroup);
  faceGroups.flame_crest = flameGroup;

  // L. Champion Laurel (Top Rank Limited — golden victory laurel wreath + floating emerald star!)
  const laurelGroup = new THREE.Group();
  const laurelGoldMat = new THREE.MeshStandardMaterial({
    color: '#FACC15',
    emissive: '#D97706',
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.88,
  });
  const emeraldStarMat = new THREE.MeshStandardMaterial({
    color: '#34D399',
    emissive: '#10B981',
    emissiveIntensity: 0.95,
    roughness: 0.12,
    metalness: 0.45,
  });
  const leafGeo = new THREE.BoxGeometry(0.11, 0.055, 0.16);
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 4; i++) {
      const leaf = new THREE.Mesh(leafGeo, laurelGoldMat);
      const angle = (i - 1.5) * 0.45;
      leaf.position.set(
        side * (0.44 - i * 0.035),
        topY + 0.075 + i * 0.015,
        -0.28 + i * 0.14,
      );
      leaf.rotation.y = side * (0.55 - angle * 0.35);
      leaf.rotation.z = side * -0.22;
      laurelGroup.add(leaf);
    }
  });
  const laurelArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.032, 8, 20, Math.PI),
    laurelGoldMat,
  );
  laurelArch.rotation.x = Math.PI / 2;
  laurelArch.rotation.z = Math.PI;
  laurelArch.position.set(0, topY + 0.08, -0.05);
  const laurelStarMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.105, 0), emeraldStarMat);
  laurelStarMesh.position.set(0, topY + 0.25, -0.08);
  laurelGroup.add(laurelArch, laurelStarMesh);
  inner.add(laurelGroup);
  faceGroups.champion_laurel = laurelGroup;

  const applySkin = (nextSkin: CatSkinPalette) => {
    const metal = nextSkin.metallic ?? 0.04;
    const rough = nextSkin.metallic ? 0.26 : 0.46;
    crownMat.color.set(nextSkin.headCrownHex);
    crownMat.metalness = metal;
    crownMat.roughness = rough;
    crownMat.emissive.set(nextSkin.emissiveHex ?? '#000000');
    crownMat.emissiveIntensity = nextSkin.emissiveIntensity ?? 0;

    earMat.color.set(nextSkin.earHex);
    earMat.metalness = nextSkin.metallic ? 0.45 : 0.04;
    earMat.emissive.set(nextSkin.animationType ? nextSkin.earHex : '#000000');
    earMat.emissiveIntensity = nextSkin.animationType ? 0.16 : 0;
    muzzleMat.color.set(nextSkin.muzzleHex);
    eyeMat.color.set(nextSkin.eyeHex);
    noseMat.color.set(nextSkin.noseHex);
    blushMat.color.set(nextSkin.blushHex);
  };

  // Zero-GC per-frame live material shimmer for Premium Animated & Lv 100 Sovereign skins!
  const updateAnimatedSkin = (elapsed: number, activeSkin: CatSkinPalette) => {
    const anim = activeSkin.animationType;
    if (!anim) return;

    if (anim === 'aurora') {
      const h1 = (elapsed * 0.14) % 1;
      const h2 = (h1 + 0.22) % 1;
      crownMat.color.setHSL(h1, 0.85, 0.62);
      crownMat.emissive.setHSL(h2, 0.9, 0.52);
      crownMat.emissiveIntensity = 0.26 + Math.sin(elapsed * 2.8) * 0.08;
      earMat.color.setHSL((h1 + 0.38) % 1, 0.85, 0.56);
      earMat.emissive.setHSL((h1 + 0.38) % 1, 0.9, 0.45);
      earMat.emissiveIntensity = 0.22;
    } else if (anim === 'crystal') {
      const wave = 0.5 + 0.5 * Math.sin(elapsed * 3.1);
      _animColorA.set('#BAE6FD');
      _animColorB.set('#38BDF8');
      crownMat.color.lerpColors(_animColorA, _animColorB, wave * 0.65);
      crownMat.emissive.set('#7DD3FC');
      crownMat.emissiveIntensity = 0.18 + wave * 0.26;
      earMat.emissive.set('#38BDF8');
      earMat.emissiveIntensity = 0.15 + (1 - wave) * 0.22;
    } else if (anim === 'ember') {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.8);
      _animColorA.set('#FB923C');
      _animColorB.set('#FACC15');
      crownMat.color.lerpColors(_animColorA, _animColorB, pulse * 0.55);
      _animEmissive.set('#EA580C');
      crownMat.emissive.copy(_animEmissive);
      crownMat.emissiveIntensity = 0.24 + pulse * 0.36;
      earMat.emissive.set('#DC2626');
      earMat.emissiveIntensity = 0.22 + (1 - pulse) * 0.24;
    } else if (anim === 'cyber') {
      const wave = 0.5 + 0.5 * Math.sin(elapsed * 4.2);
      _animColorA.set('#06B6D4');
      _animColorB.set('#EC4899');
      crownMat.emissive.lerpColors(_animColorA, _animColorB, wave);
      crownMat.emissiveIntensity = 0.32 + Math.sin(elapsed * 6.5) * 0.12;
      earMat.color.lerpColors(_animColorB, _animColorA, wave);
      earMat.emissive.copy(earMat.color);
      earMat.emissiveIntensity = 0.42;
    } else if (anim === 'lotus_shimmer') {
      const bloom = 0.5 + 0.5 * Math.sin(elapsed * 2.9);
      _animColorA.set('#FDA4AF');
      _animColorB.set('#FDE047');
      crownMat.color.lerpColors(_animColorA, _animColorB, bloom * 0.45);
      crownMat.emissive.set('#F43F5E');
      crownMat.emissiveIntensity = 0.18 + bloom * 0.22;
      earMat.emissive.set('#F59E0B');
      earMat.emissiveIntensity = 0.2 + (1 - bloom) * 0.25;
    } else if (anim === 'champion') {
      const wave = 0.5 + 0.5 * Math.sin(elapsed * 3.4);
      _animColorA.set('#047857');
      _animColorB.set('#10B981');
      crownMat.color.lerpColors(_animColorA, _animColorB, wave * 0.72);
      _animEmissive.set('#059669');
      _animColorC.set('#F59E0B');
      crownMat.emissive.lerpColors(_animEmissive, _animColorC, wave * 0.58);
      crownMat.emissiveIntensity = 0.28 + wave * 0.26;
      earMat.color.set('#FACC15');
      earMat.emissive.set('#F59E0B');
      earMat.emissiveIntensity = 0.34 + (1 - wave) * 0.28;
    } else if (anim === 'sovereign_shimmer') {
      const gleam = 0.5 + 0.5 * Math.sin(elapsed * 2.6);
      _animColorA.set('#FFD54F');
      _animColorB.set('#FFF59D');
      crownMat.color.lerpColors(_animColorA, _animColorB, gleam * 0.45);
      crownMat.emissive.set('#F59E0B');
      crownMat.emissiveIntensity = 0.2 + gleam * 0.22;
      earMat.emissive.set('#8B5CF6');
      earMat.emissiveIntensity = 0.2 + (1 - gleam) * 0.25;
    }
  };

  const applyFace = (faceId: CatFaceId) => {
    for (const [id, grp] of Object.entries(faceGroups)) {
      if (grp) {
        grp.visible = id === faceId;
      }
    }
  };

  applySkin(skin);
  applyFace(initialFace);

  const setExpression = (expr: 'normal' | 'happy' | 'trapped' | 'blink') => {
    eyesNormal.visible = expr === 'normal';
    eyesHappy.visible = expr === 'happy' || expr === 'blink';
    eyesTrapped.visible = expr === 'trapped';
  };

  return {
    root,
    inner,
    leftEar,
    rightEar,
    eyesNormal,
    eyesHappy,
    eyesTrapped,
    haloMesh,
    wingsGroup,
    leftWing,
    rightWing,
    flameGroup,
    laurelGroup,
    laurelStarMesh,
    applySkin,
    updateAnimatedSkin,
    applyFace,
    setExpression,
  };
}

/**
 * Updates the shared stretched Longcat body materials in real time for animated skins
 * with zero per-frame allocations.
 */
export function updateAnimatedBodyMaterials(
  elapsed: number,
  skin: CatSkinPalette,
  sharedMaterials: {
    bodyMain: THREE.MeshStandardMaterial;
    bodyHighlight: THREE.MeshStandardMaterial;
    bodyStripe: THREE.MeshStandardMaterial;
  },
): void {
  const anim = skin.animationType;
  if (!anim) return;

  if (anim === 'aurora') {
    const h1 = (elapsed * 0.14) % 1;
    const h2 = (h1 + 0.22) % 1;
    const h3 = (h1 + 0.52) % 1;
    sharedMaterials.bodyMain.color.setHSL(h1, 0.84, 0.6);
    sharedMaterials.bodyMain.emissive.setHSL(h2, 0.9, 0.5);
    sharedMaterials.bodyMain.emissiveIntensity = 0.22 + Math.sin(elapsed * 2.8) * 0.08;
    sharedMaterials.bodyHighlight.color.setHSL((h1 + 0.1) % 1, 0.65, 0.86);
    sharedMaterials.bodyStripe.color.setHSL(h3, 0.88, 0.54);
    sharedMaterials.bodyStripe.emissive.setHSL(h3, 0.9, 0.44);
    sharedMaterials.bodyStripe.emissiveIntensity = 0.25;
  } else if (anim === 'crystal') {
    const wave = 0.5 + 0.5 * Math.sin(elapsed * 3.1);
    _animColorA.set('#7DD3FC');
    _animColorB.set('#E0F2FE');
    sharedMaterials.bodyMain.color.lerpColors(_animColorA, _animColorB, wave * 0.55);
    sharedMaterials.bodyMain.emissive.set('#38BDF8');
    sharedMaterials.bodyMain.emissiveIntensity = 0.16 + wave * 0.24;
    sharedMaterials.bodyStripe.emissive.set('#0284C7');
    sharedMaterials.bodyStripe.emissiveIntensity = 0.18 + (1 - wave) * 0.2;
  } else if (anim === 'ember') {
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.8);
    _animColorA.set('#F97316');
    _animColorB.set('#FBBF24');
    sharedMaterials.bodyMain.color.lerpColors(_animColorA, _animColorB, pulse * 0.5);
    sharedMaterials.bodyMain.emissive.set('#EA580C');
    sharedMaterials.bodyMain.emissiveIntensity = 0.26 + pulse * 0.34;
    sharedMaterials.bodyStripe.emissive.set('#EF4444');
    sharedMaterials.bodyStripe.emissiveIntensity = 0.35 + (1 - pulse) * 0.35;
  } else if (anim === 'cyber') {
    const wave = 0.5 + 0.5 * Math.sin(elapsed * 4.2);
    _animColorA.set('#06B6D4');
    _animColorB.set('#EC4899');
    _animColorC.set('#22D3EE');
    sharedMaterials.bodyMain.emissive.lerpColors(_animColorA, _animColorB, wave);
    sharedMaterials.bodyMain.emissiveIntensity = 0.28 + Math.sin(elapsed * 6.5) * 0.1;
    sharedMaterials.bodyHighlight.color.lerpColors(_animColorC, _animColorB, 1 - wave);
    sharedMaterials.bodyStripe.color.lerpColors(_animColorB, _animColorC, wave);
    sharedMaterials.bodyStripe.emissive.copy(sharedMaterials.bodyStripe.color);
    sharedMaterials.bodyStripe.emissiveIntensity = 0.55;
  } else if (anim === 'lotus_shimmer') {
    const bloom = 0.5 + 0.5 * Math.sin(elapsed * 2.9);
    _animColorA.set('#FB7185');
    _animColorB.set('#FDBA74');
    sharedMaterials.bodyMain.color.lerpColors(_animColorA, _animColorB, bloom * 0.42);
    sharedMaterials.bodyMain.emissive.set('#F43F5E');
    sharedMaterials.bodyMain.emissiveIntensity = 0.16 + bloom * 0.2;
    sharedMaterials.bodyStripe.emissive.set('#F59E0B');
    sharedMaterials.bodyStripe.emissiveIntensity = 0.24 + (1 - bloom) * 0.22;
  } else if (anim === 'champion') {
    const wave = 0.5 + 0.5 * Math.sin(elapsed * 3.4);
    _animColorA.set('#059669');
    _animColorB.set('#10B981');
    sharedMaterials.bodyMain.color.lerpColors(_animColorA, _animColorB, wave * 0.65);
    _animEmissive.set('#059669');
    _animColorC.set('#F59E0B');
    sharedMaterials.bodyMain.emissive.lerpColors(_animEmissive, _animColorC, wave * 0.52);
    sharedMaterials.bodyMain.emissiveIntensity = 0.24 + wave * 0.24;
    sharedMaterials.bodyStripe.color.set('#FACC15');
    sharedMaterials.bodyStripe.emissive.set('#F59E0B');
    sharedMaterials.bodyStripe.emissiveIntensity = 0.42 + (1 - wave) * 0.28;
  } else if (anim === 'sovereign_shimmer') {
    const gleam = 0.5 + 0.5 * Math.sin(elapsed * 2.6);
    _animColorA.set('#F7C948');
    _animColorB.set('#FEF08A');
    sharedMaterials.bodyMain.color.lerpColors(_animColorA, _animColorB, gleam * 0.4);
    sharedMaterials.bodyMain.emissive.set('#F59E0B');
    sharedMaterials.bodyMain.emissiveIntensity = 0.18 + gleam * 0.2;
    sharedMaterials.bodyStripe.emissive.set('#7C3AED');
    sharedMaterials.bodyStripe.emissiveIntensity = 0.2 + (1 - gleam) * 0.24;
  }
}

/**
 * Rebuilds the seamless stretched Longcat body mesh for `path[0..endIdx]` (excluding the head cell itself).
 * Replicates Screenshot 3's iconic continuous golden fill WITH zero gaps between connected cells
 * and distinct pale-lemon top/left highlight bars + warm orange bottom/right tabby dashes on
 * every exposed body edge so parallel adjacent body passes remain crystal clear!
 */
export function buildCatBodyMeshGroup(
  path: CellPos[],
  portalBreaks: number[],
  skin: CatSkinPalette,
  cellToWorld: (r: number, c: number) => { x: number; z: number },
  pitFloorY: number,
  bodyHeight: number,
  sharedMaterials: {
    bodyMain: THREE.MeshStandardMaterial;
    bodyHighlight: THREE.MeshStandardMaterial;
    bodyStripe: THREE.MeshStandardMaterial;
  },
): THREE.Group {
  const group = new THREE.Group();
  if (path.length <= 1) return group;

  const breakSet = new Set(portalBreaks);
  const bodyCount = path.length - 1; // all cells except the current head cell

  // Helper to check if path[i] connects directly to path[i-1] or path[i+1] in a given cardinal offset
  const isConnected = (idx: number, dr: number, dc: number): boolean => {
    const cur = path[idx];
    if (idx > 0 && !breakSet.has(idx - 1)) {
      const prev = path[idx - 1];
      if (prev.r - cur.r === dr && prev.c - cur.c === dc) return true;
    }
    if (idx + 1 < path.length && !breakSet.has(idx)) {
      const next = path[idx + 1];
      if (next.r - cur.r === dr && next.c - cur.c === dc) return true;
    }
    return false;
  };

  const cellGeo = new THREE.BoxGeometry(0.996, bodyHeight, 0.996);
  const topY = pitFloorY + bodyHeight;
  const centerY = pitFloorY + bodyHeight / 2;

  // Use InstancedMesh for main body blocks for ultra-fast draw calls
  const bodyInst = new THREE.InstancedMesh(cellGeo, sharedMaterials.bodyMain, bodyCount);
  bodyInst.castShadow = true;
  bodyInst.receiveShadow = true;

  const dummy = new THREE.Object3D();

  // Collect highlight edge bars (N/W exposed sides) and tabby stripe dashes (S/E exposed sides)
  const highlightTransforms: { x: number; z: number; sx: number; sz: number }[] = [];
  const stripeTransforms: { x: number; z: number; sx: number; sz: number }[] = [];

  for (let i = 0; i < bodyCount; i++) {
    const cell = path[i];
    const { x, z } = cellToWorld(cell.r, cell.c);
    dummy.position.set(x, centerY, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bodyInst.setMatrixAt(i, dummy.matrix);

    const connN = isConnected(i, -1, 0);
    const connS = isConnected(i, 1, 0);
    const connW = isConnected(i, 0, -1);
    const connE = isConnected(i, 0, 1);

    const edgeInset = 0.455;
    const stripThick = 0.085;

    // North exposed edge -> pale highlight strip (Screenshot 3!)
    if (!connN) {
      highlightTransforms.push({ x, z: z - edgeInset, sx: 0.98, sz: stripThick });
    }
    // West exposed edge -> pale highlight strip
    if (!connW) {
      highlightTransforms.push({ x: x - edgeInset, z, sx: stripThick, sz: 0.98 });
    }

    // South exposed edge -> alternating orange tabby ticks (Screenshot 3!)
    if (!connS) {
      for (const offset of [-0.31, 0.0, 0.31]) {
        stripeTransforms.push({ x: x + offset, z: z + edgeInset, sx: 0.17, sz: stripThick });
      }
    }
    // East exposed edge -> alternating orange tabby ticks
    if (!connE) {
      for (const offset of [-0.31, 0.0, 0.31]) {
        stripeTransforms.push({ x: x + edgeInset, z: z + offset, sx: stripThick, sz: 0.17 });
      }
    }
  }

  bodyInst.instanceMatrix.needsUpdate = true;
  bodyInst.computeBoundingSphere();
  group.add(bodyInst);

  // Add highlight strips via InstancedMesh
  if (highlightTransforms.length > 0) {
    const barGeo = new THREE.BoxGeometry(1, 0.024, 1);
    const hlInst = new THREE.InstancedMesh(
      barGeo,
      sharedMaterials.bodyHighlight,
      highlightTransforms.length,
    );
    for (let i = 0; i < highlightTransforms.length; i++) {
      const t = highlightTransforms[i];
      dummy.position.set(t.x, topY + 0.006, t.z);
      dummy.scale.set(t.sx, 1, t.sz);
      dummy.updateMatrix();
      hlInst.setMatrixAt(i, dummy.matrix);
    }
    hlInst.instanceMatrix.needsUpdate = true;
    hlInst.computeBoundingSphere();
    group.add(hlInst);
  }

  // Add orange tabby stripe ticks via InstancedMesh
  if (stripeTransforms.length > 0) {
    const tickGeo = new THREE.BoxGeometry(1, 0.026, 1);
    const stInst = new THREE.InstancedMesh(
      tickGeo,
      sharedMaterials.bodyStripe,
      stripeTransforms.length,
    );
    for (let i = 0; i < stripeTransforms.length; i++) {
      const t = stripeTransforms[i];
      dummy.position.set(t.x, topY + 0.008, t.z);
      dummy.scale.set(t.sx, 1, t.sz);
      dummy.updateMatrix();
      stInst.setMatrixAt(i, dummy.matrix);
    }
    stInst.instanceMatrix.needsUpdate = true;
    stInst.computeBoundingSphere();
    group.add(stInst);
  }

  // Cute tiny tucked tail accent on the starting tile (path[0])
  const startPos = cellToWorld(path[0].r, path[0].c);
  const tailGeo = new THREE.BoxGeometry(0.28, 0.04, 0.28);
  const tailMesh = new THREE.Mesh(tailGeo, sharedMaterials.bodyStripe);
  tailMesh.position.set(startPos.x, topY + 0.015, startPos.z);
  tailMesh.rotation.y = Math.PI / 4;
  group.add(tailMesh);

  // Sync body materials cleanly (including Level 100 Sovereign metallic shimmer!)
  sharedMaterials.bodyMain.color.set(skin.bodyMainHex);
  sharedMaterials.bodyMain.metalness = skin.metallic ?? 0.04;
  sharedMaterials.bodyMain.roughness = skin.metallic ? 0.28 : 0.45;
  sharedMaterials.bodyMain.emissive.set(skin.emissiveHex ?? '#000000');
  sharedMaterials.bodyMain.emissiveIntensity = skin.emissiveIntensity ?? 0;

  sharedMaterials.bodyHighlight.color.set(skin.bodyHighlightHex);
  sharedMaterials.bodyStripe.color.set(skin.bodyStripeHex);
  sharedMaterials.bodyStripe.metalness = skin.metallic ? 0.42 : 0.04;

  return group;
}

/**
 * Composite 4-part 3D Plush Cushion Stopper ('O' tile).
 */
export function buildCushionTileGroup(): THREE.Group {
  const group = new THREE.Group();

  const baseMat = new THREE.MeshStandardMaterial({
    color: '#D84B7A',
    roughness: 0.72,
    metalness: 0.02,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: '#FF7FA8',
    roughness: 0.6,
    metalness: 0.02,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#FFF4F7',
    roughness: 0.45,
    metalness: 0.05,
  });
  const buttonMat = new THREE.MeshStandardMaterial({
    color: '#FFE066',
    roughness: 0.3,
    metalness: 0.25,
  });

  // 1. Cushion base pad
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.14, 0.78), baseMat);
  base.position.y = 0.07;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // 2. Puffy top pillow layer
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.68), topMat);
  pillow.position.y = 0.17;
  pillow.castShadow = true;
  pillow.receiveShadow = true;
  group.add(pillow);

  // 3. Stitched cream piping corners
  const cornerGeo = new THREE.SphereGeometry(0.065, 10, 8);
  for (const sx of [-0.34, 0.34]) {
    for (const sz of [-0.34, 0.34]) {
      const tassel = new THREE.Mesh(cornerGeo, trimMat);
      tassel.position.set(sx, 0.14, sz);
      group.add(tassel);
    }
  }

  // 4. Center golden tuft button
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 14), buttonMat);
  btn.position.y = 0.225;
  group.add(btn);

  return group;
}

/**
 * Composite 4-part 3D Spinning Warp Portal ('A' = Cyan, 'B' = Amber).
 */
export function buildPortalTileGroup(kind: 'PORTAL_A' | 'PORTAL_B'): {
  group: THREE.Group;
  ringOuter: THREE.Mesh;
  ringInner: THREE.Mesh;
} {
  const group = new THREE.Group();
  const isA = kind === 'PORTAL_A';
  const primaryHex = isA ? '#38BDF8' : '#FBBF24';
  const glowHex = isA ? '#0EA5E9' : '#F59E0B';
  const coreHex = isA ? '#E0F2FE' : '#FEF3C7';

  const outerMat = new THREE.MeshStandardMaterial({
    color: primaryHex,
    emissive: glowHex,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.55,
  });
  const innerMat = new THREE.MeshStandardMaterial({
    color: coreHex,
    emissive: primaryHex,
    emissiveIntensity: 0.6,
    roughness: 0.2,
    metalness: 0.2,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: '#1E1B4B',
    roughness: 0.5,
    metalness: 0.3,
  });

  // 1. Dark recessed portal socket disc
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.04, 24), baseMat);
  socket.position.y = 0.02;
  group.add(socket);

  // 2. Outer metallic torus ring
  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 10, 24), outerMat);
  ringOuter.rotation.x = Math.PI / 2;
  ringOuter.position.y = 0.08;
  group.add(ringOuter);

  // 3. Inner floating diamond ring
  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.035, 8, 4), innerMat);
  ringInner.rotation.x = Math.PI / 2;
  ringInner.position.y = 0.12;
  group.add(ringInner);

  // 4. Glowing center gem
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), innerMat);
  gem.position.y = 0.14;
  group.add(gem);

  return { group, ringOuter, ringInner };
}

/**
 * Builds biome-specific decorative 3D perimeter props around the recessed pit
 * (matching Screenshot 1's sand square pockets & Screenshots 2–3's white pixel daisies!).
 */
export function buildBiomePerimeterProps(
  config: { id: string; groundAccentHex: string; propStyle: ThemePropStyle },
  rows: number,
  cols: number,
  cellToWorld: (r: number, c: number) => { x: number; z: number },
): { group: THREE.Group; animatedProps: THREE.Object3D[] } {
  const group = new THREE.Group();
  const animatedProps: THREE.Object3D[] = [];

  // Deterministic pseudo-random layout around the outside of the board
  let s = rows * 197 + cols * 389 + config.id.charCodeAt(0) * 97 + config.propStyle.length * 41;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const minWorld = cellToWorld(-1, -1);
  const maxWorld = cellToWorld(rows, cols);
  const padX = 1.65;
  const padZ = 1.45;

  const isInsideSafeZone = (x: number, z: number) =>
    x > minWorld.x - padX && x < maxWorld.x + padX && z > minWorld.z - padZ && z < maxWorld.z + padZ;

  // Generate 16–22 nicely spaced organic clusters outside the pit
  const candidates: { x: number; z: number; scale: number }[] = [];
  for (let i = 0; i < 65 && candidates.length < 22; i++) {
    const x = (rand() - 0.5) * (cols + 11.5);
    const z = (rand() - 0.5) * (rows + 8.5);
    if (isInsideSafeZone(x, z)) continue;
    // Keep spaced from other props
    if (candidates.some((p) => Math.hypot(p.x - x, p.z - z) < 1.1)) continue;
    candidates.push({ x, z, scale: 0.78 + rand() * 0.42 });
  }

  const insetMat = new THREE.MeshStandardMaterial({
    color: config.groundAccentHex,
    roughness: 0.85,
    metalness: 0,
  });

  if (config.propStyle === 'sand_pockets') {
    // Screenshot 1 style: clusters of tiny recessed terracotta-peach squares
    for (const pt of candidates) {
      const cluster = new THREE.Group();
      cluster.position.set(pt.x, 0.006, pt.z);
      const sz = 0.28 * pt.scale;
      const sq1 = new THREE.Mesh(new THREE.BoxGeometry(sz, 0.02, sz), insetMat);
      cluster.add(sq1);
      if (rand() > 0.35) {
        const sq2 = new THREE.Mesh(new THREE.BoxGeometry(sz * 0.55, 0.02, sz * 0.55), insetMat);
        sq2.position.set(sz * 1.15, 0, -sz * 0.65);
        cluster.add(sq2);
      }
      if (rand() > 0.5) {
        const sq3 = new THREE.Mesh(new THREE.BoxGeometry(sz * 0.42, 0.02, sz * 0.42), insetMat);
        sq3.position.set(-sz * 0.85, 0, sz * 0.95);
        cluster.add(sq3);
      }
      group.add(cluster);
    }
  } else if (config.propStyle === 'meadow_flowers') {
    // Screenshots 2 & 3 style: 5-part 3D pixel daisies (4 white petals + yellow center) + dark green squares
    const petalMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.45 });
    const centerMat = new THREE.MeshStandardMaterial({ color: '#FFE014', roughness: 0.4 });
    const petalGeo = new THREE.BoxGeometry(0.14, 0.055, 0.14);

    candidates.forEach((pt, idx) => {
      if (idx % 2 === 0) {
        const flower = new THREE.Group();
        flower.position.set(pt.x, 0.028, pt.z);
        flower.scale.setScalar(pt.scale);

        const c = new THREE.Mesh(petalGeo, centerMat);
        const pN = new THREE.Mesh(petalGeo, petalMat);
        pN.position.z = -0.14;
        const pS = new THREE.Mesh(petalGeo, petalMat);
        pS.position.z = 0.14;
        const pE = new THREE.Mesh(petalGeo, petalMat);
        pE.position.x = 0.14;
        const pW = new THREE.Mesh(petalGeo, petalMat);
        pW.position.x = -0.14;
        flower.add(c, pN, pS, pE, pW);
        group.add(flower);
        animatedProps.push(flower);
      } else {
        const tuft = new THREE.Mesh(
          new THREE.BoxGeometry(0.22 * pt.scale, 0.025, 0.22 * pt.scale),
          insetMat,
        );
        tuft.position.set(pt.x, 0.012, pt.z);
        group.add(tuft);
      }
    });
  } else if (config.propStyle === 'frost_crystals') {
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#E0F4FF',
      roughness: 0.18,
      metalness: 0.25,
    });
    const spireMat = new THREE.MeshStandardMaterial({
      color: '#60BDF8',
      roughness: 0.25,
      metalness: 0.2,
    });
    candidates.forEach((pt, idx) => {
      if (idx % 2 === 0) {
        const cluster = new THREE.Group();
        cluster.position.set(pt.x, 0, pt.z);
        cluster.scale.setScalar(pt.scale);
        const c1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), crystalMat);
        c1.scale.set(0.8, 1.45, 0.8);
        c1.position.y = 0.14;
        c1.castShadow = true;
        const c2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), spireMat);
        c2.position.set(0.14, 0.09, 0.08);
        c2.rotation.z = -0.35;
        cluster.add(c1, c2);
        group.add(cluster);
        animatedProps.push(cluster);
      } else {
        const sq = new THREE.Mesh(
          new THREE.BoxGeometry(0.24 * pt.scale, 0.02, 0.24 * pt.scale),
          insetMat,
        );
        sq.position.set(pt.x, 0.01, pt.z);
        group.add(sq);
      }
    });
  } else if (config.propStyle === 'sakura_petals') {
    const blossomMat = new THREE.MeshStandardMaterial({ color: '#FFF0F6', roughness: 0.45 });
    const coreMat = new THREE.MeshStandardMaterial({ color: '#FF6B9D', roughness: 0.4 });
    const petalGeo = new THREE.BoxGeometry(0.13, 0.045, 0.13);

    candidates.forEach((pt, idx) => {
      if (idx % 2 === 0) {
        const blossom = new THREE.Group();
        blossom.position.set(pt.x, 0.025, pt.z);
        blossom.scale.setScalar(pt.scale);
        blossom.rotation.y = rand() * Math.PI;
        const core = new THREE.Mesh(petalGeo, coreMat);
        for (const [dx, dz] of [
          [0, -0.13],
          [0, 0.13],
          [-0.13, 0],
          [0.13, 0],
        ]) {
          const p = new THREE.Mesh(petalGeo, blossomMat);
          p.position.set(dx, 0, dz);
          blossom.add(p);
        }
        blossom.add(core);
        group.add(blossom);
        animatedProps.push(blossom);
      } else {
        const tile = new THREE.Mesh(
          new THREE.BoxGeometry(0.25 * pt.scale, 0.02, 0.25 * pt.scale),
          insetMat,
        );
        tile.position.set(pt.x, 0.01, pt.z);
        group.add(tile);
      }
    });
  } else if (config.propStyle === 'wood_blocks') {
    // Composite Scandinavian wooden toy blocks & brass dowel pegs
    const birchMat = new THREE.MeshStandardMaterial({ color: '#F6E6CA', roughness: 0.52, metalness: 0.03 });
    const walnutMat = new THREE.MeshStandardMaterial({ color: '#7D4B28', roughness: 0.65, metalness: 0.03 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#E2B44B', roughness: 0.24, metalness: 0.78 });

    candidates.forEach((pt, idx) => {
      if (idx % 2 === 0) {
        const stack = new THREE.Group();
        stack.position.set(pt.x, 0, pt.z);
        stack.scale.setScalar(pt.scale);
        stack.rotation.y = rand() * Math.PI;

        const baseBlk = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.22), walnutMat);
        baseBlk.position.y = 0.06;
        baseBlk.castShadow = true;

        const topBlk = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.18), birchMat);
        topBlk.position.set(-0.04, 0.19, 0);
        topBlk.rotation.y = 0.28;
        topBlk.castShadow = true;

        const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 12), brassMat);
        peg.position.set(0.1, 0.15, 0);

        stack.add(baseBlk, topBlk, peg);
        group.add(stack);
      } else {
        const inlay = new THREE.Mesh(
          new THREE.BoxGeometry(0.26 * pt.scale, 0.02, 0.26 * pt.scale),
          insetMat,
        );
        inlay.position.set(pt.x, 0.01, pt.z);
        group.add(inlay);
      }
    });
  } else if (config.propStyle === 'neon_pylons') {
    // Composite synthwave plinths with glowing cyan/magenta energy crystals
    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#25204B',
      roughness: 0.35,
      metalness: 0.5,
    });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: '#67E8F9',
      emissive: '#22D3EE',
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });
    const pinkGlowMat = new THREE.MeshStandardMaterial({
      color: '#F9A8D4',
      emissive: '#EC4899',
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });

    candidates.forEach((pt, idx) => {
      if (idx % 2 === 0) {
        const pylon = new THREE.Group();
        pylon.position.set(pt.x, 0, pt.z);
        pylon.scale.setScalar(pt.scale);

        const base = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.26), plinthMat);
        base.position.y = 0.03;

        const accentMat = idx % 4 === 0 ? cyanGlowMat : pinkGlowMat;
        const core = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.1), accentMat);
        core.position.y = 0.19;

        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.18), accentMat);
        cap.position.y = 0.08;

        pylon.add(base, cap, core);
        group.add(pylon);
        animatedProps.push(pylon);
      } else {
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(0.24 * pt.scale, 0.025, 0.24 * pt.scale),
          idx % 3 === 0 ? cyanGlowMat : insetMat,
        );
        pad.position.set(pt.x, 0.012, pt.z);
        group.add(pad);
      }
    });
  } else if (config.propStyle === 'marble_columns') {
    // Composite mini classical marble pedestals with brushed gold capitals
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#FAF8F3', roughness: 0.24, metalness: 0.06 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#F2C14E', roughness: 0.22, metalness: 0.84 });

    candidates.forEach((pt, idx) => {
      if (idx % 2 === 0) {
        const col = new THREE.Group();
        col.position.set(pt.x, 0, pt.z);
        col.scale.setScalar(pt.scale);

        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.26), stoneMat);
        plinth.position.y = 0.03;
        plinth.castShadow = true;

        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.24, 10), stoneMat);
        shaft.position.y = 0.18;
        shaft.castShadow = true;

        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.24), goldMat);
        cap.position.y = 0.31;

        col.add(plinth, shaft, cap);
        group.add(col);
      } else {
        const tile = new THREE.Mesh(
          new THREE.BoxGeometry(0.24 * pt.scale, 0.02, 0.24 * pt.scale),
          insetMat,
        );
        tile.position.set(pt.x, 0.01, pt.z);
        group.add(tile);
      }
    });
  } else if (config.propStyle === 'obsidian_spires') {
    // Composite volcanic basalt spires with glowing molten amber cores
    const basaltMat = new THREE.MeshStandardMaterial({ color: '#1F1C24', roughness: 0.72, metalness: 0.22 });
    const emberMat = new THREE.MeshStandardMaterial({
      color: '#FDBA74',
      emissive: '#F97316',
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });

    candidates.forEach((pt, idx) => {
      if (idx % 2 === 0) {
        const rock = new THREE.Group();
        rock.position.set(pt.x, 0, pt.z);
        rock.scale.setScalar(pt.scale);

        const spire1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), basaltMat);
        spire1.position.y = 0.13;
        spire1.rotation.y = 0.4;
        spire1.castShadow = true;

        const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), emberMat);
        ember.position.set(0.11, 0.16, 0.05);

        const spire2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.14), basaltMat);
        spire2.position.set(-0.12, 0.075, 0.08);

        rock.add(spire1, spire2, ember);
        group.add(rock);
        animatedProps.push(rock);
      } else {
        const shard = new THREE.Mesh(
          new THREE.BoxGeometry(0.22 * pt.scale, 0.025, 0.22 * pt.scale),
          idx % 3 === 0 ? emberMat : insetMat,
        );
        shard.position.set(pt.x, 0.012, pt.z);
        group.add(shard);
      }
    });
  } else {
    // Starlight twilight tiles & tiny glowing stars
    const starMat = new THREE.MeshStandardMaterial({
      color: '#FEF08A',
      emissive: '#FACC15',
      emissiveIntensity: 0.65,
      roughness: 0.3,
    });
    candidates.forEach((pt, idx) => {
      if (idx % 2 === 0) {
        const star = new THREE.Group();
        star.position.set(pt.x, 0.03, pt.z);
        star.scale.setScalar(pt.scale);
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.09), starMat);
        const v = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.045, 0.28), starMat);
        star.add(h, v);
        group.add(star);
        animatedProps.push(star);
      } else {
        const sq = new THREE.Mesh(
          new THREE.BoxGeometry(0.24 * pt.scale, 0.02, 0.24 * pt.scale),
          insetMat,
        );
        sq.position.set(pt.x, 0.01, pt.z);
        group.add(sq);
      }
    });
  }

  return { group, animatedProps };
}
