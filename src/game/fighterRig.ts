import * as THREE from 'three';
import {
  COMBO_BASE_TRIPLES,
  FIGHTER_PROFILES,
  type ComboId,
  type ComboRank,
  type FighterAction,
  type FighterForm,
  type FighterId,
  type StrikeMoveId,
  type VisualEvolutionTier,
} from '../types/game';
import type { ProceduralTextureSet } from './textures';

export interface FighterRig {
  id: FighterId;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  jawGroup: THREE.Group;
  leftEarPivot: THREE.Group;
  rightEarPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  leftWristPivot: THREE.Group;
  rightWristPivot: THREE.Group;
  leftHandFingers: THREE.Group[];
  rightHandFingers: THREE.Group[];
  leftClawGroup: THREE.Group;
  rightClawGroup: THREE.Group;
  leftCannonMesh: THREE.Mesh;
  rightCannonMesh: THREE.Mesh;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  leftPawPivot: THREE.Group;
  rightPawPivot: THREE.Group;
  tailBasePivot: THREE.Group;
  tailSegments: THREE.Group[];
  wingsGroup: THREE.Group;
  coreGemMesh: THREE.Mesh;
  shieldMesh: THREE.Mesh;
  shadowMesh: THREE.Mesh;
  auraRingMesh: THREE.Mesh;
  emissiveMat: THREE.MeshStandardMaterial;
  armorMat: THREE.MeshPhysicalMaterial;
  bladeMat: THREE.MeshPhysicalMaterial;
  coreMat: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

// Monotonically widening male MMA inverted-wedge torso (narrow hips -> solid oblique waist -> huge chest/lats)
function makeSculptedTorsoGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.01, -0.46),
    new THREE.Vector2(0.162, -0.42),
    new THREE.Vector2(0.218, -0.22),
    new THREE.Vector2(0.325, 0.01),
    new THREE.Vector2(0.485, 0.24),
    new THREE.Vector2(0.44, 0.39),
    new THREE.Vector2(0.23, 0.46),
    new THREE.Vector2(0.01, 0.47),
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.scale(0.96, 1.0, 0.68);
  geo.computeVertexNormals();
  return geo;
}

function makeChiseledPecGeometry(side: -1 | 1): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  if (side === 1) {
    shape.moveTo(0.024, -0.098);
    shape.lineTo(0.272, -0.072);
    shape.bezierCurveTo(0.358, -0.032, 0.378, 0.095, 0.308, 0.178);
    shape.bezierCurveTo(0.212, 0.215, 0.088, 0.195, 0.024, 0.125);
  } else {
    shape.moveTo(-0.024, -0.098);
    shape.lineTo(-0.024, 0.125);
    shape.bezierCurveTo(-0.088, 0.195, -0.212, 0.215, -0.308, 0.178);
    shape.bezierCurveTo(-0.378, 0.095, -0.358, -0.032, -0.272, -0.072);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.078,
    bevelEnabled: true,
    bevelThickness: 0.034,
    bevelSize: 0.025,
    bevelSegments: 4,
    curveSegments: 16,
  });

  // Wrap cleanly along massive ribcage curvature
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const wrap = vx * vx * 1.15 + Math.max(0, vy) * 0.12;
    pos.setZ(i, vz - wrap);
  }
  geo.computeVertexNormals();
  return geo;
}

// Angled side-oblique armor flank plate bridging ribcage down into belt without hourglass pinching
function makeObliquePlateGeometry(side: -1 | 1): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  if (side === 1) {
    shape.moveTo(0.0, -0.145);
    shape.lineTo(0.085, -0.13);
    shape.lineTo(0.115, 0.11);
    shape.lineTo(0.015, 0.135);
  } else {
    shape.moveTo(0.0, -0.145);
    shape.lineTo(-0.015, 0.135);
    shape.lineTo(-0.115, 0.11);
    shape.lineTo(-0.085, -0.13);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 3,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

// Heavyweight full-360° anatomical teardrop deltoid dome
function makeAnatomicalDeltoidGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.005, -0.19),
    new THREE.Vector2(0.11, -0.155),
    new THREE.Vector2(0.156, -0.07),
    new THREE.Vector2(0.168, 0.028),
    new THREE.Vector2(0.148, 0.105),
    new THREE.Vector2(0.095, 0.155),
    new THREE.Vector2(0.005, 0.175),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.scale(1.08, 1.0, 1.06);
  geo.computeVertexNormals();
  return geo;
}

function makeMuscleLimbGeometry(
  topRadius: number,
  midRadius: number,
  bottomRadius: number,
  length: number,
): THREE.LatheGeometry {
  const h = length / 2;
  const pts = [
    new THREE.Vector2(0.005, -h),
    new THREE.Vector2(bottomRadius, -h * 0.86),
    new THREE.Vector2(midRadius * 0.94, -h * 0.2),
    new THREE.Vector2(midRadius * 1.15, h * 0.35),
    new THREE.Vector2(topRadius, h * 0.88),
    new THREE.Vector2(0.005, h),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

function makeCurvedClawGeometry(length = 0.56): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.055, length * 0.28, 0.065, length * 0.65, 0.014, length);
  shape.bezierCurveTo(-0.024, length * 0.62, -0.032, length * 0.25, -0.018, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.center();
  return geo;
}

function makeFelineEarOuterGeometry(isLumen: boolean): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const h = isLumen ? 0.19 : 0.18;
  const w = 0.105;
  shape.moveTo(-w, 0);
  shape.bezierCurveTo(-w * 0.95, h * 0.45, -w * 0.42, h * 0.9, 0, h);
  shape.bezierCurveTo(w * 0.42, h * 0.9, w * 0.95, h * 0.45, w, 0);
  shape.bezierCurveTo(w * 0.4, -0.03, -w * 0.4, -0.03, -w, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 14,
  });
  return geo;
}

function makeAlmondEyeGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.072, -0.008);
  shape.bezierCurveTo(-0.03, 0.042, 0.03, 0.042, 0.078, 0.016);
  shape.bezierCurveTo(0.035, -0.034, -0.03, -0.034, -0.072, -0.008);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.center();
  return geo;
}

function makeFelineNoseGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.032);
  shape.bezierCurveTo(0.02, -0.024, 0.048, 0.006, 0.044, 0.025);
  shape.bezierCurveTo(0.024, 0.032, 0.008, 0.026, 0, 0.022);
  shape.bezierCurveTo(-0.008, 0.026, -0.024, 0.032, -0.044, 0.025);
  shape.bezierCurveTo(-0.048, 0.006, -0.02, -0.024, 0, -0.032);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

function makeWingFeatherGeometry(length: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(length * 0.35, 0.24, length * 0.78, 0.28, length, 0.08);
  shape.bezierCurveTo(length * 0.72, -0.08, length * 0.3, -0.1, 0, -0.04);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
  });
  return geo;
}

export function createFighterRig(
  id: FighterId,
  textures: ProceduralTextureSet,
  castShadows: boolean,
): FighterRig {
  const profile = FIGHTER_PROFILES[id];
  const isLumen = id === 'lumen';
  const maps = isLumen ? textures.lumen : textures.umbra;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const armorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isLumen ? 0xf6f9fe : 0xd8e0ec,
      map: maps.map,
      emissive: 0xffffff,
      emissiveMap: maps.emissiveMap,
      emissiveIntensity: isLumen ? 0.5 : 0.8,
      roughnessMap: maps.roughnessMap,
      roughness: 0.26,
      metalness: isLumen ? 0.36 : 0.74,
      clearcoat: 0.8,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.05,
    }),
  );

  const plateArmorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isLumen ? 0xe7eff9 : 0x222938,
      metalness: isLumen ? 0.32 : 0.74,
      roughness: isLumen ? 0.24 : 0.28,
      clearcoat: 0.78,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.05,
    }),
  );

  const furMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: maps.furMap,
      metalness: 0.06,
      roughness: 0.78,
      envMapIntensity: 0.65,
    }),
  );

  const tailFurMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: maps.tailMap,
      metalness: 0.04,
      roughness: 0.84,
      envMapIntensity: 0.6,
    }),
  );

  const undersuitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isLumen ? 0x1a2333 : 0x090c13,
      metalness: 0.38,
      roughness: 0.68,
      envMapIntensity: 0.85,
    }),
  );

  const pawPadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isLumen ? 0x334155 : 0x14171f,
      metalness: 0.05,
      roughness: 0.9,
    }),
  );

  const socketMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x05070d,
      metalness: 0.15,
      roughness: 0.84,
    }),
  );

  const trimMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isLumen ? 0x94a3b8 : 0x475569,
      metalness: 0.88,
      roughness: 0.24,
      clearcoat: 0.65,
      envMapIntensity: 1.15,
    }),
  );

  const bearingMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isLumen ? 0xdbe4f0 : 0x64748b,
      metalness: 0.94,
      roughness: 0.16,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.25,
    }),
  );

  const emissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: profile.glowHex,
      emissive: profile.glowHex,
      emissiveIntensity: 1.55,
      roughness: 0.18,
      metalness: 0.1,
    }),
  );

  const clawMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isLumen ? 0xe0f2fe : 0xef4444,
      emissive: isLumen ? 0x38bdf8 : 0xdc2626,
      emissiveIntensity: isLumen ? 1.25 : 1.45,
      metalness: 0.32,
      roughness: 0.14,
      clearcoat: 0.9,
    }),
  );

  const eyeIrisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isLumen ? 0x38bdf8 : 0xef4444,
      emissive: isLumen ? 0x0ea5e9 : 0xdc2626,
      emissiveIntensity: 1.8,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );

  const pupilMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x02040a,
    }),
  );

  const corneaMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.05,
      metalness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );

  const noseMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isLumen ? 0x475569 : 0x161922,
      roughness: 0.36,
      metalness: 0.1,
      clearcoat: 0.45,
    }),
  );

  const fangMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      emissive: isLumen ? 0x93c5fd : 0x331111,
      emissiveIntensity: 0.18,
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 0.85,
    }),
  );

  const bladeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: profile.glowHex,
      emissive: profile.glowHex,
      emissiveIntensity: 1.25,
      metalness: 0.25,
      roughness: 0.12,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.9,
    }),
  );

  const coreMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isLumen ? 0xbae6fd : 0xfca5a5,
      emissive: profile.glowHex,
      emissiveIntensity: 1.45,
      metalness: 0.15,
      roughness: 0.08,
      clearcoat: 0.95,
    }),
  );

  const root = new THREE.Group();
  root.scale.setScalar(0.98);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 1.40;
  root.add(bodyPivot);

  // =========================================================================
  // COMPACT NARROW MALE PELVIS & ARMORED FIGHTER BELT (NO WIDE HIP FLARE)
  // =========================================================================
  const pelvisGeo = trackGeo(makeMuscleLimbGeometry(0.168, 0.162, 0.142, 0.24));
  const pelvis = new THREE.Mesh(pelvisGeo, undersuitMat);
  pelvis.scale.set(0.94, 1, 0.72);
  bodyPivot.add(pelvis);

  const beltMesh = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.172, 0.026, 12, 28)),
    plateArmorMat,
  );
  beltMesh.rotation.x = Math.PI / 2;
  beltMesh.position.y = 0.08;
  beltMesh.scale.set(0.98, 0.75, 1);
  bodyPivot.add(beltMesh);

  const beltBuckle = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.046, 14, 12)),
    emissiveMat,
  );
  beltBuckle.position.set(0, 0.08, 0.136);
  beltBuckle.scale.set(1.25, 0.64, 0.45);
  bodyPivot.add(beltBuckle);

  const codpiece = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.092, 16, 14)),
    armorMat,
  );
  codpiece.position.set(0, -0.055, 0.098);
  codpiece.scale.set(0.68, 1.18, 0.62);
  bodyPivot.add(codpiece);

  // =========================================================================
  // POWERFUL MALE V-WEDGE TORSO (Broad Pecs + 6-Pack + Sculpted Obliques)
  // =========================================================================
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.46;
  bodyPivot.add(torsoGroup);

  const torsoGeo = trackGeo(makeSculptedTorsoGeometry());
  const torsoUndersuit = new THREE.Mesh(torsoGeo, undersuitMat);
  torsoGroup.add(torsoUndersuit);

  const pecSlitGeo = trackGeo(new THREE.CapsuleGeometry(0.011, 0.115, 6, 10));
  const trapYokeGeo = trackGeo(new THREE.CapsuleGeometry(0.086, 0.24, 8, 14));

  ([-1, 1] as const).forEach((side) => {
    const pec = new THREE.Mesh(trackGeo(makeChiseledPecGeometry(side)), armorMat);
    pec.position.set(0, 0.19, 0.258);
    pec.rotation.x = -0.1;
    torsoGroup.add(pec);

    const pecSlit = new THREE.Mesh(pecSlitGeo, emissiveMat);
    pecSlit.position.set(side * 0.18, 0.22, 0.324);
    pecSlit.scale.set(1, 1, 0.42);
    pecSlit.rotation.y = side * 0.28;
    pecSlit.rotation.z = side * 0.94;
    torsoGroup.add(pecSlit);

    // Towering muscular traps bridging heavy bull-neck to broad shoulders
    const trapYoke = new THREE.Mesh(trapYokeGeo, plateArmorMat);
    trapYoke.position.set(side * 0.225, 0.382, 0.025);
    trapYoke.scale.set(1.02, 1.0, 0.9);
    trapYoke.rotation.z = side * 1.14;
    trapYoke.rotation.y = side * 0.22;
    torsoGroup.add(trapYoke);

    // Heavy beveled side-oblique flank plates framing the 6-pack abs
    const obliquePlate = new THREE.Mesh(trackGeo(makeObliquePlateGeometry(side)), armorMat);
    obliquePlate.position.set(side * 0.165, -0.115, 0.105);
    obliquePlate.rotation.y = side * 0.88;
    obliquePlate.rotation.z = side * -0.18;
    torsoGroup.add(obliquePlate);
  });

  // Massive Upper-Back Lat Carapace
  const backShell = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.3, 22, 16)),
    armorMat,
  );
  backShell.position.set(0, 0.23, -0.1);
  backShell.scale.set(1.28, 0.96, 0.58);
  torsoGroup.add(backShell);

  // Flush Recessed Sternum Core & Lower Core Slit
  const sternumGroove = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.032, 0.175, 6, 12)),
    socketMat,
  );
  sternumGroove.position.set(0, 0.2, 0.3);
  sternumGroove.scale.set(1.05, 1, 0.42);
  torsoGroup.add(sternumGroove);

  const coreGemMesh = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.02, 0.085, 6, 12)),
    coreMat,
  );
  coreGemMesh.position.set(0, 0.22, 0.318);
  coreGemMesh.scale.set(1.15, 1.0, 0.42);
  torsoGroup.add(coreGemMesh);

  const lowerCoreSlit = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.011, 0.068, 4, 8)),
    emissiveMat,
  );
  lowerCoreSlit.position.set(0, 0.118, 0.288);
  lowerCoreSlit.scale.set(1.0, 1.0, 0.42);
  torsoGroup.add(lowerCoreSlit);

  // Solid Brick-Like Heavyweight 6-Pack Abs
  const abPadGeo = trackGeo(new THREE.SphereGeometry(0.066, 16, 12));
  const abRowsY = [0.008, -0.102, -0.212];
  const abRowsX = [0.076, 0.07, 0.064];
  const abRowsZ = [0.214, 0.188, 0.164];
  const abScaleX = [1.22, 1.12, 1.02];

  abRowsY.forEach((yPos, rowIdx) => {
    [-1, 1].forEach((side) => {
      const abPad = new THREE.Mesh(abPadGeo, plateArmorMat);
      abPad.position.set(side * abRowsX[rowIdx], yPos, abRowsZ[rowIdx]);
      abPad.scale.set(abScaleX[rowIdx], 0.84, 0.56);
      abPad.rotation.y = side * 0.2;
      torsoGroup.add(abPad);
    });
  });

  // Thick Heavyweight Bull-Neck
  const neckGeo = trackGeo(makeMuscleLimbGeometry(0.15, 0.172, 0.188, 0.25));
  const neck = new THREE.Mesh(neckGeo, furMat);
  neck.position.set(0, 0.465, 0.028);
  torsoGroup.add(neck);

  // =========================================================================
  // FIERCE ROARING FELINE HEAD (Fur, Tiger/Panther Stripes, Fangs & Eyes)
  // =========================================================================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.64, 0.07);
  headGroup.scale.setScalar(1.06);
  torsoGroup.add(headGroup);

  const craniumGeo = trackGeo(new THREE.SphereGeometry(0.228, 28, 20));
  const cranium = new THREE.Mesh(craniumGeo, furMat);
  cranium.scale.set(1.0, 0.92, 1.15);
  headGroup.add(cranium);

  const browRidgeGeo = trackGeo(new THREE.CapsuleGeometry(0.028, 0.098, 6, 10));
  [-1, 1].forEach((side) => {
    const browRidge = new THREE.Mesh(browRidgeGeo, furMat);
    browRidge.position.set(side * 0.092, 0.088, 0.212);
    browRidge.rotation.z = side * 1.16;
    browRidge.rotation.y = side * 0.34;
    headGroup.add(browRidge);
  });

  const foreheadMark = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.026, 0)),
    isLumen ? emissiveMat : trimMat,
  );
  foreheadMark.position.set(0, 0.148, 0.214);
  foreheadMark.scale.set(0.75, 1.25, 0.4);
  headGroup.add(foreheadMark);

  const socketGeo = trackGeo(makeAlmondEyeGeometry());
  const irisGeo = trackGeo(makeAlmondEyeGeometry());
  const pupilGeo = trackGeo(new THREE.CapsuleGeometry(0.0085, 0.032, 4, 8));
  const corneaGeo = trackGeo(new THREE.SphereGeometry(0.038, 14, 12));

  [-1, 1].forEach((side) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.092, 0.044, 0.218);
    eyeGroup.rotation.y = side * 0.36;
    eyeGroup.rotation.z = side * 0.24;

    const socket = new THREE.Mesh(socketGeo, socketMat);
    socket.scale.set(side * 1.2, 1.25, 0.9);
    socket.position.z = -0.004;
    eyeGroup.add(socket);

    const iris = new THREE.Mesh(irisGeo, eyeIrisMat);
    iris.scale.set(side * 0.94, 0.94, 0.85);
    iris.position.z = 0.004;
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.z = 0.014;
    pupil.scale.set(0.72, 1.0, 0.45);
    eyeGroup.add(pupil);

    const cornea = new THREE.Mesh(corneaGeo, corneaMat);
    cornea.scale.set(1.55, 0.72, 0.45);
    cornea.position.z = 0.012;
    eyeGroup.add(cornea);

    headGroup.add(eyeGroup);
  });

  const bridgeGeo = trackGeo(makeMuscleLimbGeometry(0.046, 0.054, 0.042, 0.165));
  const nasalBridge = new THREE.Mesh(bridgeGeo, furMat);
  nasalBridge.position.set(0, 0.02, 0.26);
  nasalBridge.rotation.x = 0.56;
  nasalBridge.scale.set(0.95, 1, 0.78);
  headGroup.add(nasalBridge);

  const noseGeo = trackGeo(makeFelineNoseGeometry());
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0, -0.03, 0.338);
  nose.rotation.x = 0.18;
  headGroup.add(nose);

  const nostrilGeo = trackGeo(new THREE.SphereGeometry(0.011, 8, 8));
  [-1, 1].forEach((side) => {
    const nostril = new THREE.Mesh(nostrilGeo, socketMat);
    nostril.position.set(side * 0.022, -0.034, 0.348);
    nostril.scale.set(1.2, 0.8, 0.6);
    headGroup.add(nostril);
  });

  const whiskerPadGeo = trackGeo(new THREE.SphereGeometry(0.066, 14, 12));
  [-1, 1].forEach((side) => {
    const pad = new THREE.Mesh(whiskerPadGeo, furMat);
    pad.position.set(side * 0.058, -0.07, 0.28);
    pad.scale.set(1.08, 0.82, 1.14);
    headGroup.add(pad);
  });

  const mouthCavity = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.09, 12, 10)),
    socketMat,
  );
  mouthCavity.position.set(0, -0.095, 0.212);
  mouthCavity.scale.set(1.02, 0.74, 1.1);
  headGroup.add(mouthCavity);

  const fangGeo = trackGeo(new THREE.ConeGeometry(0.019, 0.098, 10));
  const toothGeo = trackGeo(new THREE.ConeGeometry(0.009, 0.038, 8));
  [-1, 1].forEach((side) => {
    const upperFang = new THREE.Mesh(fangGeo, fangMat);
    upperFang.position.set(side * 0.054, -0.114, 0.294);
    upperFang.rotation.x = Math.PI - 0.12;
    upperFang.rotation.z = side * 0.06;
    headGroup.add(upperFang);
  });
  [-0.026, -0.009, 0.009, 0.026].forEach((tx) => {
    const t = new THREE.Mesh(toothGeo, fangMat);
    t.position.set(tx, -0.106, 0.307);
    t.rotation.x = Math.PI - 0.1;
    headGroup.add(t);
  });

  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.098, 0.11);
  headGroup.add(jawGroup);

  const jawGeo = trackGeo(makeMuscleLimbGeometry(0.075, 0.096, 0.108, 0.215));
  const jawMesh = new THREE.Mesh(jawGeo, furMat);
  jawMesh.rotation.x = Math.PI / 2;
  jawMesh.scale.set(0.98, 1, 0.66);
  jawMesh.position.set(0, -0.028, 0.1);
  jawGroup.add(jawMesh);

  [-1, 1].forEach((side) => {
    const lowerFang = new THREE.Mesh(fangGeo, fangMat);
    lowerFang.scale.set(0.75, 0.72, 0.75);
    lowerFang.position.set(side * 0.044, 0.02, 0.177);
    lowerFang.rotation.x = 0.14;
    jawGroup.add(lowerFang);
  });
  [-0.02, 0, 0.02].forEach((tx) => {
    const t = new THREE.Mesh(toothGeo, fangMat);
    t.scale.set(0.85, 0.75, 0.85);
    t.position.set(tx, 0.012, 0.187);
    jawGroup.add(t);
  });

  const earOuterGeo = trackGeo(makeFelineEarOuterGeometry(isLumen));
  const buildEar = (side: -1 | 1) => {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.155, 0.17, -0.015);
    earPivot.rotation.z = side * -0.28;
    earPivot.rotation.y = side * 0.28;
    earPivot.rotation.x = -0.12;

    const earOuter = new THREE.Mesh(earOuterGeo, furMat);
    earPivot.add(earOuter);

    const earInnerRim = new THREE.Mesh(earOuterGeo, socketMat);
    earInnerRim.scale.set(0.68, 0.72, 0.55);
    earInnerRim.position.set(0, 0.012, 0.022);
    earPivot.add(earInnerRim);

    headGroup.add(earPivot);
    return earPivot;
  };

  const leftEarPivot = buildEar(-1);
  const rightEarPivot = buildEar(1);

  const cheekRuffGeo = trackGeo(new THREE.ConeGeometry(0.072, 0.155, 10));
  [-1, 1].forEach((side) => {
    for (let c = 0; c < 2; c++) {
      const ruff = new THREE.Mesh(cheekRuffGeo, furMat);
      ruff.position.set(side * (0.205 - c * 0.01), -0.04 - c * 0.048, 0.065 - c * 0.03);
      ruff.rotation.z = side * (-Math.PI * 0.62 - c * 0.14);
      ruff.rotation.y = side * -0.35;
      headGroup.add(ruff);
    }
  });

  // =========================================================================
  // ARMS: ANATOMICAL ROUND DELTOIDS + BEARING ELBOWS + TIGHTLY CLENCHED CLAWED FISTS
  // =========================================================================
  const buildBallBearingJoint = (radius: number) => {
    const joint = new THREE.Group();
    const ball = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(radius, 22, 18)),
      bearingMat,
    );
    joint.add(ball);

    const glowRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(radius * 0.9, radius * 0.13, 10, 24)),
      emissiveMat,
    );
    glowRing.rotation.y = Math.PI / 2;
    joint.add(glowRing);

    return joint;
  };

  const deltoidDomeGeo = trackGeo(makeAnatomicalDeltoidGeometry());
  const deltoidRingGeo = trackGeo(new THREE.TorusGeometry(0.16, 0.012, 8, 20, Math.PI * 0.72));
  const bicepGeo = trackGeo(makeMuscleLimbGeometry(0.118, 0.14, 0.094, 0.54));
  const bicepArmorGeo = trackGeo(makeMuscleLimbGeometry(0.112, 0.128, 0.09, 0.36));
  const forearmGeo = trackGeo(makeMuscleLimbGeometry(0.106, 0.128, 0.076, 0.44));
  const forearmVentGeo = trackGeo(new THREE.CapsuleGeometry(0.01, 0.16, 6, 10));
  const wristCuffGeo = trackGeo(new THREE.TorusGeometry(0.078, 0.016, 10, 20));

  // Anatomical Fist Geometries (+Z = Dorsal Knuckles, -Z = Palm, -Y = Fingers)
  const palmCoreGeo = trackGeo(new THREE.SphereGeometry(0.078, 18, 14));
  const dorsalPlateGeo = trackGeo(new THREE.SphereGeometry(0.076, 18, 14));
  const knuckleGlowGeo = trackGeo(new THREE.CapsuleGeometry(0.01, 0.08, 6, 10));
  const fingerPhalanxGeo = trackGeo(new THREE.CapsuleGeometry(0.0175, 0.029, 6, 10));
  const clawConeGeo = trackGeo(new THREE.ConeGeometry(0.0125, 0.072, 8));
  const thumbPhalanxGeo = trackGeo(new THREE.CapsuleGeometry(0.019, 0.038, 6, 10));
  const energyClawGeo = trackGeo(makeCurvedClawGeometry(0.28));
  const cannonGeo = trackGeo(makeMuscleLimbGeometry(0.024, 0.03, 0.022, 0.18));

  const buildArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.465, 0.315, 0);

    // Massive Anatomical Armored Deltoid Dome
    const deltoid = new THREE.Mesh(deltoidDomeGeo, armorMat);
    deltoid.position.set(side * 0.018, -0.02, 0);
    deltoid.rotation.z = side * -0.14;
    pivot.add(deltoid);

    const deltoidArc = new THREE.Mesh(deltoidRingGeo, emissiveMat);
    deltoidArc.position.set(side * 0.028, -0.015, 0);
    deltoidArc.rotation.y = side === -1 ? Math.PI * 0.65 : -Math.PI * 0.35;
    deltoidArc.rotation.x = Math.PI * 0.46;
    pivot.add(deltoidArc);

    // Muscular Bicep + Tapered Outer Bicep Armor Shield (non-spherical)
    const bicep = new THREE.Mesh(bicepGeo, undersuitMat);
    bicep.position.set(0, -0.28, 0);
    pivot.add(bicep);

    const bicepShell = new THREE.Mesh(bicepArmorGeo, plateArmorMat);
    bicepShell.position.set(side * 0.026, -0.29, 0.014);
    bicepShell.scale.set(0.9, 1.0, 1.04);
    pivot.add(bicepShell);

    // Articulated Elbow Pivot & Smooth Metallic Bearing Joint
    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.56, 0.012);
    pivot.add(elbowPivot);

    const elbowBearing = buildBallBearingJoint(0.088);
    elbowPivot.add(elbowBearing);

    // Heavy Muscular Armored Forearm Bracer + Flush Neon Vent (relative to elbowPivot)
    const forearm = new THREE.Mesh(forearmGeo, armorMat);
    forearm.position.set(0, -0.21, 0.014);
    elbowPivot.add(forearm);

    const forearmVent = new THREE.Mesh(forearmVentGeo, emissiveMat);
    forearmVent.position.set(side * 0.094, -0.21, 0.022);
    forearmVent.scale.set(0.55, 1.0, 0.8);
    elbowPivot.add(forearmVent);

    // Tightly Clenched Armored Clawed Combat Fist
    const wristGroup = new THREE.Group();
    wristGroup.position.set(0, -0.425, 0.03);
    wristGroup.rotation.y = side * 1.05;
    elbowPivot.add(wristGroup);

    const wristCuff = new THREE.Mesh(wristCuffGeo, trimMat);
    wristCuff.rotation.x = Math.PI / 2;
    wristGroup.add(wristCuff);

    const palmCore = new THREE.Mesh(palmCoreGeo, undersuitMat);
    palmCore.position.set(0, -0.062, -0.004);
    palmCore.scale.set(1.06, 0.98, 0.78);
    wristGroup.add(palmCore);

    const dorsalPlate = new THREE.Mesh(dorsalPlateGeo, plateArmorMat);
    dorsalPlate.position.set(0, -0.06, 0.022);
    dorsalPlate.scale.set(1.08, 0.96, 0.68);
    wristGroup.add(dorsalPlate);

    const knuckleGlow = new THREE.Mesh(knuckleGlowGeo, emissiveMat);
    knuckleGlow.position.set(0, -0.072, 0.066);
    knuckleGlow.rotation.z = Math.PI / 2;
    knuckleGlow.scale.set(1, 1, 0.5);
    wristGroup.add(knuckleGlow);

    // 4 Tightly Curled Segmented Armored Fingers with Curved Tip Claws
    const handFingers: THREE.Group[] = [];
    const fingerOffsets = [-0.047, -0.016, 0.016, 0.047];
    const fingerYOffsets = [-0.006, 0.003, 0.001, -0.008];

    fingerOffsets.forEach((xOff, idx) => {
      const fPivot = new THREE.Group();
      fPivot.position.set(xOff, -0.106 + fingerYOffsets[idx], 0.022);
      fPivot.rotation.x = 0.58;

      const proxSeg = new THREE.Mesh(fingerPhalanxGeo, armorMat);
      proxSeg.position.set(0, -0.02, 0);
      fPivot.add(proxSeg);

      const distPivot = new THREE.Group();
      distPivot.position.set(0, -0.04, 0);
      distPivot.rotation.x = 1.32;
      fPivot.add(distPivot);

      const distSeg = new THREE.Mesh(fingerPhalanxGeo, plateArmorMat);
      distSeg.scale.set(0.92, 0.85, 0.92);
      distSeg.position.set(0, -0.016, 0);
      distPivot.add(distSeg);

      const clawPivot = new THREE.Group();
      clawPivot.position.set(0, -0.032, 0.004);
      clawPivot.rotation.x = 0.35;

      const clawMesh = new THREE.Mesh(clawConeGeo, clawMat);
      clawMesh.position.set(0, -0.028, 0);
      clawMesh.rotation.x = Math.PI;
      clawPivot.add(clawMesh);

      distPivot.add(clawPivot);
      wristGroup.add(fPivot);
      handFingers.push(fPivot);
    });

    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(side * -0.062, -0.056, -0.006);
    thumbPivot.rotation.z = side * -0.78;
    thumbPivot.rotation.x = 0.62;

    const thumbBody = new THREE.Mesh(thumbPhalanxGeo, armorMat);
    thumbBody.position.set(0, -0.022, 0);
    thumbPivot.add(thumbBody);

    const thumbClaw = new THREE.Mesh(clawConeGeo, clawMat);
    thumbClaw.scale.set(0.85, 0.82, 0.85);
    thumbClaw.position.set(0, -0.056, -0.004);
    thumbClaw.rotation.x = Math.PI + 0.25;
    thumbPivot.add(thumbClaw);

    wristGroup.add(thumbPivot);
    handFingers.push(thumbPivot);

    // Retractable Energy Fang-Claws extending along outer gauntlet in Beast/Hybrid attack
    const clawGroup = new THREE.Group();
    clawGroup.position.set(side * 0.074, -0.39, 0.036);
    elbowPivot.add(clawGroup);

    [-1, 1].forEach((offset) => {
      const blade = new THREE.Mesh(energyClawGeo, bladeMat);
      blade.position.set(side * 0.008, -0.095, offset * 0.022);
      blade.rotation.x = Math.PI - 0.08;
      clawGroup.add(blade);
    });

    const cannon = new THREE.Mesh(cannonGeo, trimMat);
    cannon.position.set(side * 0.092, -0.3, 0.024);
    elbowPivot.add(cannon);

    const muzzleGlow = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.022, 0.0065, 8, 16)),
      emissiveMat,
    );
    muzzleGlow.rotation.x = Math.PI / 2;
    muzzleGlow.position.set(0, -0.092, 0);
    cannon.add(muzzleGlow);

    torsoGroup.add(pivot);
    return { pivot, elbowPivot, wristGroup, handFingers, clawGroup, cannon };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // =========================================================================
  // PLUSH THICK MULTI-SEGMENT FLUFFY FELINE TAIL
  // =========================================================================
  const tailBasePivot = new THREE.Group();
  tailBasePivot.position.set(0, 0.02, -0.19);
  bodyPivot.add(tailBasePivot);

  const tailSegments: THREE.Group[] = [];
  let parentTail: THREE.Group = tailBasePivot;
  const tailSegCount = 6;

  for (let i = 0; i < tailSegCount; i++) {
    const segGroup = new THREE.Group();
    if (i > 0) segGroup.position.set(0, 0, -0.165);
    const isTip = i === tailSegCount - 1;
    const radiusTop = 0.076 - i * 0.0046;
    const radiusBot = isTip ? 0.028 : 0.072 - i * 0.0046;

    const segMesh = new THREE.Mesh(
      trackGeo(makeMuscleLimbGeometry(radiusTop, radiusTop * 1.14, radiusBot, isTip ? 0.19 : 0.22)),
      tailFurMat,
    );
    segMesh.rotation.x = Math.PI / 2;
    segMesh.position.z = -0.085;
    segGroup.add(segMesh);

    if (isTip) {
      const tipFluff = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.046, 12, 10)),
        tailFurMat,
      );
      tipFluff.position.z = -0.175;
      tipFluff.scale.set(0.95, 0.95, 1.38);
      segGroup.add(tipFluff);
    }

    parentTail.add(segGroup);
    tailSegments.push(segGroup);
    parentTail = segGroup;
  }

  // =========================================================================
  // LAYERED LUMINOUS HYBRID WING BLADES
  // =========================================================================
  const wingsGroup = new THREE.Group();
  wingsGroup.position.set(0, 0.28, -0.27);
  wingsGroup.visible = false;
  wingsGroup.scale.setScalar(0.001);
  torsoGroup.add(wingsGroup);

  const featherLengths = [1.2, 0.95, 0.7];
  [-1, 1].forEach((side) => {
    featherLengths.forEach((len, idx) => {
      const featherGeo = trackGeo(makeWingFeatherGeometry(len));
      const feather = new THREE.Mesh(featherGeo, bladeMat);
      feather.position.set(side * 0.16, 0.06 - idx * 0.1, -idx * 0.02);
      feather.scale.x = side;
      feather.rotation.z = side * (0.28 - idx * 0.24);
      feather.rotation.y = side * 0.26;
      wingsGroup.add(feather);
    });
  });

  // =========================================================================
  // SCULPTED MALE QUAD & SHIN ARMOR + ARTICULATED KNEES + GROUNDED 4-TOE PAWS
  // =========================================================================
  const thighGeo = trackGeo(makeMuscleLimbGeometry(0.145, 0.165, 0.105, 0.64));
  const thighArmorGeo = trackGeo(makeMuscleLimbGeometry(0.132, 0.156, 0.102, 0.5));
  const shinGeo = trackGeo(makeMuscleLimbGeometry(0.102, 0.122, 0.076, 0.54));
  const shinArmorGeo = trackGeo(makeMuscleLimbGeometry(0.1, 0.118, 0.076, 0.44));
  const legVentGeo = trackGeo(new THREE.CapsuleGeometry(0.011, 0.175, 6, 10));
  const metatarsalGeo = trackGeo(makeMuscleLimbGeometry(0.074, 0.082, 0.086, 0.2));
  const toeSegmentGeo = trackGeo(makeMuscleLimbGeometry(0.036, 0.043, 0.034, 0.145));
  const pawClawGeo = trackGeo(new THREE.ConeGeometry(0.016, 0.085, 8));

  const buildLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.185, -0.04, 0);

    // Muscular Undersuit Thigh + Forward-Swept Quad Armor Shell (zero wide hip bulge)
    const thigh = new THREE.Mesh(thighGeo, undersuitMat);
    thigh.position.set(0, -0.31, 0.01);
    pivot.add(thigh);

    const thighShell = new THREE.Mesh(thighArmorGeo, armorMat);
    thighShell.position.set(side * 0.01, -0.305, 0.035);
    thighShell.scale.set(0.92, 1.0, 1.05);
    pivot.add(thighShell);

    const thighVent = new THREE.Mesh(legVentGeo, emissiveMat);
    thighVent.position.set(side * 0.118, -0.305, 0.04);
    thighVent.scale.set(0.55, 1.0, 0.85);
    pivot.add(thighVent);

    // Articulated Knee Pivot + Round Metallic Bearing Joint + Kneecap
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.63, 0.022);
    pivot.add(kneePivot);

    const kneeBearing = buildBallBearingJoint(0.094);
    kneePivot.add(kneeBearing);

    const kneeCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.078, 16, 14)),
      plateArmorMat,
    );
    kneeCap.position.set(0, 0.015, 0.068);
    kneeCap.scale.set(0.92, 1.08, 0.68);
    kneePivot.add(kneeCap);

    // Contoured Armored Shin Greave + Flush Vertical Vent (relative to kneePivot)
    const shin = new THREE.Mesh(shinGeo, undersuitMat);
    shin.position.set(0, -0.275, -0.022);
    kneePivot.add(shin);

    const shinShell = new THREE.Mesh(shinArmorGeo, armorMat);
    shinShell.position.set(0, -0.27, 0.015);
    shinShell.scale.set(0.92, 1.0, 1.04);
    kneePivot.add(shinShell);

    const shinVent = new THREE.Mesh(legVentGeo, emissiveMat);
    shinVent.position.set(side * 0.048, -0.27, 0.092);
    shinVent.scale.set(0.55, 0.9, 0.8);
    kneePivot.add(shinVent);

    // Grounded Ankle / Paw Pivot (counter-rotated flat to arena deck)
    const pawPivot = new THREE.Group();
    pawPivot.position.set(0, -0.56, -0.042);
    kneePivot.add(pawPivot);

    const ankleBearing = buildBallBearingJoint(0.072);
    pawPivot.add(ankleBearing);

    const metatarsal = new THREE.Mesh(metatarsalGeo, plateArmorMat);
    metatarsal.position.set(0, -0.08, 0.055);
    metatarsal.rotation.x = -0.58;
    metatarsal.scale.set(1.22, 1, 0.92);
    pawPivot.add(metatarsal);

    // Wide 4-Toed Clawed Feline Paw
    const pawGroup = new THREE.Group();
    pawGroup.position.set(0, -0.16, 0.115);
    pawPivot.add(pawGroup);

    const centralPad = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.094, 14, 10)),
      pawPadMat,
    );
    centralPad.position.set(0, -0.01, -0.01);
    centralPad.scale.set(1.36, 0.48, 1.2);
    pawGroup.add(centralPad);

    const toeAngles = [-0.3, -0.1, 0.1, 0.3];
    const toeZOffsets = [0.064, 0.102, 0.102, 0.064];
    const toeXOffsets = [-0.084, -0.03, 0.03, 0.084];

    toeAngles.forEach((ang, idx) => {
      const toeGroup = new THREE.Group();
      toeGroup.position.set(toeXOffsets[idx], 0, toeZOffsets[idx]);
      toeGroup.rotation.y = -ang;

      const toeBody = new THREE.Mesh(toeSegmentGeo, plateArmorMat);
      toeBody.rotation.x = Math.PI / 2 - 0.16;
      toeBody.position.set(0, 0.008, 0.048);
      toeGroup.add(toeBody);

      const toeKnuckle = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.028, 8, 8)),
        trimMat,
      );
      toeKnuckle.position.set(0, 0.026, 0.026);
      toeGroup.add(toeKnuckle);

      const toePad = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.031, 10, 8)),
        pawPadMat,
      );
      toePad.position.set(0, -0.018, 0.058);
      toePad.scale.set(1.06, 0.55, 1.26);
      toeGroup.add(toePad);

      const claw = new THREE.Mesh(pawClawGeo, clawMat);
      claw.position.set(0, -0.002, 0.135);
      claw.rotation.x = Math.PI * 0.56;
      toeGroup.add(claw);

      pawGroup.add(toeGroup);
    });

    bodyPivot.add(pivot);
    return { pivot, kneePivot, pawPivot };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Energy Block Shield
  const shieldGeo = trackGeo(new THREE.IcosahedronGeometry(1.26, 2));
  const shieldMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: profile.glowHex,
      wireframe: true,
      transparent: true,
      opacity: 0,
    }),
  );
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
  shieldMesh.position.set(0, 1.18, 0.18);
  root.add(shieldMesh);

  // Ground Aura Ring
  const auraGeo = trackGeo(new THREE.RingGeometry(0.82, 1.06, 36));
  const auraMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: profile.glowHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );
  const auraRingMesh = new THREE.Mesh(auraGeo, auraMat);
  auraRingMesh.rotation.x = -Math.PI / 2;
  auraRingMesh.position.y = 0.03;
  root.add(auraRingMesh);

  // Contact Shadow Plane
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(2.35, 2.35));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.02;
  root.add(shadowMesh);

  if (castShadows) {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && obj !== shadowMesh && obj !== auraRingMesh && obj !== shieldMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
  }

  return {
    id,
    root,
    bodyPivot,
    torsoGroup,
    headGroup,
    jawGroup,
    leftEarPivot,
    rightEarPivot,
    leftArmPivot: leftArm.pivot,
    rightArmPivot: rightArm.pivot,
    leftElbowPivot: leftArm.elbowPivot,
    rightElbowPivot: rightArm.elbowPivot,
    leftWristPivot: leftArm.wristGroup,
    rightWristPivot: rightArm.wristGroup,
    leftHandFingers: leftArm.handFingers,
    rightHandFingers: rightArm.handFingers,
    leftClawGroup: leftArm.clawGroup,
    rightClawGroup: rightArm.clawGroup,
    leftCannonMesh: leftArm.cannon,
    rightCannonMesh: rightArm.cannon,
    leftLegPivot: leftLeg.pivot,
    rightLegPivot: rightLeg.pivot,
    leftKneePivot: leftLeg.kneePivot,
    rightKneePivot: rightLeg.kneePivot,
    leftPawPivot: leftLeg.pawPivot,
    rightPawPivot: rightLeg.pawPivot,
    tailBasePivot,
    tailSegments,
    wingsGroup,
    coreGemMesh,
    shieldMesh,
    shadowMesh,
    auraRingMesh,
    emissiveMat,
    armorMat,
    bladeMat,
    coreMat,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export interface RigPoseInput {
  form: FighterForm;
  action: FighterAction;
  comboId: ComboId;
  activeStrikes?: StrikeMoveId[];
  actionProgress: number;
  moveSpeedNorm: number;
  isBlocking: boolean;
  isCrouching: boolean;
  verticalY: number;
  visualTier: VisualEvolutionTier;
  comboRank: ComboRank;
  coreReady: boolean;
  coreCharge: number;
  hitFlash?: number;
  legStagger?: boolean;
}

export function updateFighterRigPose(
  rig: FighterRig,
  input: RigPoseInput,
  dt: number,
  elapsed: number,
): void {
  const k =
    input.action === 'melee' ||
    input.action === 'air_strike' ||
    input.action === 'crouch_sweep' ||
    input.action === 'whip' ||
    input.action === 'clinch_knee' ||
    input.action === 'clinched' ||
    input.action === 'clinch_escape'
      ? 38
      : 18;
  const damp = (cur: number, target: number, speed = k) => THREE.MathUtils.damp(cur, target, speed, dt);

  const isBeast = input.form === 'beast';
  const isHybrid = input.form === 'hybrid';
  const isLumen = rig.id === 'lumen';
  const chargeNorm = THREE.MathUtils.clamp(input.coreCharge / 100, 0, 1);
  const tier = input.visualTier;

  // NOTE ON ANATOMICAL COORDINATES (rig faces +Z, +Y up, +Y x +Z = +X):
  // rig.right* (+X side) = Anatomical LEFT (Lead side in Orthodox boxing stance)
  // rig.left*  (-X side) = Anatomical RIGHT (Rear power side in Orthodox boxing stance)

  const bounce = input.verticalY > 0.1 ? 0 : Math.sin(elapsed * 4.4);
  let targetBodyY =
    (isBeast ? 1.18 : isHybrid ? 1.56 + Math.sin(elapsed * 5) * 0.05 : 1.37) +
    bounce * 0.018 +
    input.verticalY;

  // Orthodox Baseline: Bladed hips & torso (left shoulder/foot forward, right shoulder/foot back)
  let targetBodyX = 0;
  let targetBodyYaw = isBeast ? -0.06 : -0.22;
  let targetBodyZ = 0;
  let targetTorsoX = isBeast ? 0.48 : isHybrid ? 0.16 : 0.14;
  let targetTorsoY = isBeast ? -0.04 : -0.16;
  let targetTorsoZ = 0;

  // Head counter-rotates to lock eyes straight on opponent; chin tucked behind lead shoulder
  let targetHeadX = isBeast ? -0.34 : 0.08;
  let targetJawOpen = isBeast ? 0.3 : 0.09;

  const baseEarZ = -0.28;
  const twitch = Math.sin(elapsed * 2.1 + (isLumen ? 0 : 1.7)) > 0.94 ? 0.18 : 0;
  let targetEarBackX = isBeast ? -0.4 : -0.12;

  // REAR POWER ARM (Anatomical Right, -X -> leftArmPivot): Glued tightly to right jaw/cheek, elbow at ribs
  let targetLArmX = -0.52;
  let targetLArmY = 0.34;
  let targetLArmZ = -0.14;
  let targetLElbowX = -1.96;
  let targetLElbowZ = 0.06;
  let targetLWristY = -1.38; // Vertical palm-in guard

  // LEAD JAB ARM (Anatomical Left, +X -> rightArmPivot): Slightly forward protecting chin/mid-line
  let targetRArmX = -0.68 + bounce * 0.025;
  let targetRArmY = -0.24;
  let targetRArmZ = 0.18;
  let targetRElbowX = -1.68 - bounce * 0.03;
  let targetRElbowZ = -0.06;
  let targetRWristY = 1.35; // Vertical palm-in guard

  // Orthodox Footwork Base: Lead foot (+X, rightLegPivot) forward, Rear foot (-X, leftLegPivot) coiled behind
  let targetLLegX = -0.04 + bounce * 0.02; // Rear leg (-X)
  let targetRLegX = -0.34 - bounce * 0.02; // Lead leg (+X) stepped forward
  let targetLLegZ = -0.15;
  let targetRLegZ = 0.13;
  let targetLKneeX = 0.24 - bounce * 0.02;
  let targetRKneeX = 0.44 + bounce * 0.02;

  const tierWingBase = tier >= 5 ? 0.88 : tier === 4 ? 0.62 : tier === 3 ? 0.36 : 0;
  let targetWingScale = isHybrid ? 1.35 + (tier - 1) * 0.06 : tierWingBase;
  const tierClawBase = tier >= 5 ? 1.24 : tier === 4 ? 1.04 : tier === 3 ? 0.82 : tier === 2 ? 0.56 : 0.001;
  let targetClawScale = isBeast || isHybrid ? Math.max(1.08, tierClawBase + 0.12) : tierClawBase;
  let targetFingerCurl = input.isBlocking ? 0.72 : input.action === 'melee' ? 0.64 : 0.6;

  // Airborne Jump Pose
  if (input.verticalY > 0.14 && input.action !== 'ko') {
    targetTorsoX = 0.24;
    targetLLegX = -0.56;
    targetRLegX = -0.72;
    targetLKneeX = 0.92;
    targetRKneeX = 1.05;
    targetEarBackX = -0.32;
  }

  // Crouching Duck Pose
  if (input.isCrouching && input.verticalY <= 0.1 && input.action !== 'ko') {
    targetBodyY -= 0.44;
    targetTorsoX = 0.44;
    targetHeadX = 0.24;
    targetLLegX = -0.78;
    targetRLegX = -0.9;
    targetLKneeX = 1.48;
    targetRKneeX = 1.54;
    targetLArmX = -0.82;
    targetRArmX = -0.86;
    targetLElbowX = -2.04;
    targetRElbowX = -1.96;
  }

  if (input.action === 'move' || (input.moveSpeedNorm > 0.15 && input.verticalY <= 0.1 && !input.isCrouching)) {
    const stride = Math.sin(elapsed * (isBeast ? 15 : 11));
    targetBodyYaw = -0.14;
    targetTorsoY = -0.08 + stride * 0.08;
    targetLLegX = stride * 0.52 - 0.14;
    targetRLegX = -stride * 0.52 - 0.14;
    targetLKneeX = 0.32 + Math.max(0, stride) * 0.26;
    targetRKneeX = 0.32 + Math.max(0, -stride) * 0.26;
    targetLLegZ = -0.11;
    targetRLegZ = 0.11;
    // Keep boxing high guard active while stepping
    targetLArmX = -0.56 - stride * 0.12;
    targetRArmX = -0.72 + stride * 0.12;
    targetLElbowX = -1.78;
    targetRElbowX = -1.55;
    targetBodyY += Math.abs(stride) * 0.055;
    if (input.legStagger) {
      // Subtle low-kick limp wobble
      targetTorsoZ += Math.sin(elapsed * 14) * 0.09;
      targetRKneeX += 0.2;
      targetBodyY -= 0.06;
    }
  } else if (input.legStagger && input.verticalY <= 0.1 && input.action !== 'ko') {
    targetRKneeX += 0.18;
    targetTorsoZ += 0.06;
    targetBodyY -= 0.05;
  }

  const p = input.actionProgress;
  let kickingRearLeg = 0;
  let kickingLeadTeep = 0;
  let kickingLeadSwitch = 0;
  let kickingSpinBack = 0;

  const pulseWindow = (prog: number, start: number, end: number): number => {
    if (prog < start || prog > end) return 0;
    return Math.pow(Math.sin(((prog - start) / (end - start)) * Math.PI), 0.72);
  };

  if (input.action === 'dash') {
    targetBodyYaw = -0.2;
    targetTorsoX = 0.56;
    targetTorsoY = 0;
    targetLArmX = 0.55;
    targetRArmX = 0.55;
    targetLArmY = 0;
    targetRArmY = 0;
    targetLElbowX = -0.55;
    targetRElbowX = -0.55;
    targetLLegX = -0.46;
    targetRLegX = 0.42;
    targetLKneeX = 0.46;
    targetRKneeX = 0.26;
    targetEarBackX = -0.55;
  } else if (input.action === 'air_strike' || input.action === 'meteor_slam') {
    const slam = pulseWindow(p, 0, 1);
    targetClawScale = Math.max(targetClawScale, 1.22);
    targetBodyYaw = 0.18 * slam;
    targetTorsoX = 0.52 * slam + 0.18;
    targetLArmX = THREE.MathUtils.lerp(-2.35, -0.4, p);
    targetRArmX = THREE.MathUtils.lerp(-2.35, -0.4, p);
    targetLElbowX = -0.35;
    targetRElbowX = -0.35;
    targetLLegX = -0.68;
    targetRLegX = -0.35;
    targetLKneeX = 0.88;
    targetRKneeX = 0.45;
    targetJawOpen = 0.36;
  } else if (input.action === 'crouch_sweep') {
    const sweep = pulseWindow(p, 0, 1);
    targetBodyY -= 0.48;
    targetBodyYaw = 0.95 * sweep;
    targetTorsoY = 0.65 * sweep;
    targetTorsoX = 0.32;
    targetTorsoZ = -0.28 * sweep;
    kickingRearLeg = sweep;
    targetLLegX = -1.25 * sweep - 0.2;
    targetLLegZ = -0.45 * sweep;
    targetLKneeX = 0.12;
    targetRLegX = -0.82;
    targetRKneeX = 1.44;
    targetLArmZ = -0.75 * sweep;
    targetRArmZ = 0.45;
  } else if (input.action === 'slip') {
    const slip = pulseWindow(p, 0, 1);
    targetBodyY -= 0.17 * slip;
    targetBodyYaw = -0.28 * slip;
    targetTorsoX = 0.34 * slip + 0.12;
    targetTorsoY = -0.34 * slip;
    targetTorsoZ = 0.3 * slip;
    targetHeadX = 0.14;
    targetLArmX = -0.82;
    targetRArmX = -0.84;
    targetLArmY = 0.44;
    targetRArmY = -0.44;
    targetLElbowX = -2.0;
    targetRElbowX = -1.92;
    targetLKneeX = 0.52 + 0.18 * slip;
    targetRKneeX = 0.56 + 0.18 * slip;
    targetEarBackX = -0.36;
  } else if (input.action === 'melee') {
    targetHeadX = 0.11;
    targetClawScale = Math.max(
      targetClawScale,
      isBeast || isHybrid ? 1.18 + input.comboRank * 0.08 : tier >= 2 ? 0.68 + input.comboRank * 0.14 : 0.001,
    );
    targetEarBackX = -0.38;

    let jab = 0;
    let cross = 0;
    let hook = 0;
    let rearHook = 0;
    let uppercut = 0;
    let bodyHook = 0;
    let overhand = 0;
    let spinBackfist = 0;
    let slipMove = 0;
    let lowKick = 0;
    let bodyKick = 0;
    let highKick = 0;
    let switchKick = 0;
    let teep = 0;
    let sideKick = 0;
    let spinKick = 0;
    let axeKick = 0;
    let elbowL = 0;
    let elbowR = 0;
    let spinElbow = 0;
    let knee = 0;
    let flyingKnee = 0;
    let spinPhase = 0;

    const seq =
      input.activeStrikes && input.activeStrikes.length > 0
        ? input.activeStrikes
        : COMBO_BASE_TRIPLES[input.comboId];

    const stageCount = seq.length;
    for (let sIdx = 0; sIdx < stageCount; sIdx++) {
      let winStart = 0;
      let winEnd = 0.94;
      if (stageCount === 2) {
        winStart = sIdx === 0 ? 0.0 : 0.34;
        winEnd = sIdx === 0 ? 0.42 : 0.92;
      } else if (stageCount >= 3) {
        if (sIdx === 0) {
          winStart = 0.0;
          winEnd = 0.33;
        } else if (sIdx === 1) {
          winStart = 0.28;
          winEnd = 0.66;
        } else {
          winStart = 0.61;
          winEnd = 0.97;
        }
      }

      const w = pulseWindow(p, winStart, winEnd);
      const mv = seq[sIdx];

      if (mv === 'jab') jab = Math.max(jab, w);
      else if (mv === 'cross') cross = Math.max(cross, w);
      else if (mv === 'lead_hook') hook = Math.max(hook, w);
      else if (mv === 'rear_hook') rearHook = Math.max(rearHook, w);
      else if (mv === 'uppercut') uppercut = Math.max(uppercut, w);
      else if (mv === 'body_hook') bodyHook = Math.max(bodyHook, w);
      else if (mv === 'slip_counter_cross') {
        slipMove = Math.max(slipMove, pulseWindow(p, winStart, winStart + 0.16));
        cross = Math.max(cross, w);
      } else if (mv === 'overhand') overhand = Math.max(overhand, w);
      else if (mv === 'spinning_backfist') {
        spinBackfist = Math.max(spinBackfist, w);
        if (p >= winStart && p <= winEnd) {
          spinPhase = Math.max(spinPhase, THREE.MathUtils.clamp((p - winStart) / Math.max(0.05, winEnd - winStart), 0, 1));
        }
      } else if (mv === 'low_kick') lowKick = Math.max(lowKick, w);
      else if (mv === 'body_kick') bodyKick = Math.max(bodyKick, w);
      else if (mv === 'high_kick') highKick = Math.max(highKick, w);
      else if (mv === 'switch_kick') switchKick = Math.max(switchKick, w);
      else if (mv === 'teep') teep = Math.max(teep, w);
      else if (mv === 'side_kick') sideKick = Math.max(sideKick, w);
      else if (mv === 'spin_back_kick') {
        spinKick = Math.max(spinKick, w);
        if (p >= winStart && p <= winEnd) {
          spinPhase = Math.max(spinPhase, THREE.MathUtils.clamp((p - winStart) / Math.max(0.05, winEnd - winStart), 0, 1));
        }
      } else if (mv === 'question_mark_kick') axeKick = Math.max(axeKick, w);
      else if (mv === 'horiz_elbow') elbowL = Math.max(elbowL, w);
      else if (mv === 'diag_elbow') elbowR = Math.max(elbowR, w);
      else if (mv === 'spin_elbow') {
        spinElbow = Math.max(spinElbow, w);
        if (p >= winStart && p <= winEnd) {
          spinPhase = Math.max(spinPhase, THREE.MathUtils.clamp((p - winStart) / Math.max(0.05, winEnd - winStart), 0, 1));
        }
      } else if (mv === 'driving_knee') knee = Math.max(knee, w);
      else if (mv === 'flying_knee') flyingKnee = Math.max(flyingKnee, w);
    }

    const totalKickRear = Math.max(lowKick, bodyKick, highKick, axeKick, sideKick);
    kickingRearLeg = totalKickRear;
    kickingLeadTeep = teep;
    kickingLeadSwitch = switchKick;
    kickingSpinBack = Math.max(spinKick, spinBackfist, spinElbow);

    targetJawOpen =
      0.18 +
      0.3 *
        Math.max(
          jab,
          cross,
          hook,
          rearHook,
          uppercut,
          bodyHook,
          overhand,
          spinBackfist,
          lowKick,
          bodyKick,
          highKick,
          switchKick,
          sideKick,
          spinKick,
          axeKick,
          teep,
          elbowL,
          elbowR,
          spinElbow,
          knee,
          flyingKnee,
        );

    // Base kinetic chain across upper body & hips
    targetBodyYaw =
      -0.22 -
      0.06 * jab +
      0.48 * cross +
      0.46 * rearHook +
      0.54 * overhand +
      0.42 * uppercut -
      0.46 * hook -
      0.38 * bodyHook -
      0.24 * slipMove +
      0.66 * lowKick +
      0.74 * bodyKick +
      0.84 * highKick +
      0.78 * axeKick +
      0.92 * sideKick -
      0.74 * switchKick +
      0.18 * teep -
      0.56 * elbowL +
      0.62 * elbowR +
      0.32 * knee +
      0.22 * flyingKnee;

    if (spinPhase > 0.001) {
      // Smooth full 360° rotational turn for Spinning Backfist / Spin Elbow / Spin Back Kick
      targetBodyYaw -= Math.PI * 2 * (spinPhase * spinPhase * (3 - 2 * spinPhase));
    }

    targetTorsoY =
      -0.16 -
      0.14 * jab +
      0.5 * cross +
      0.52 * rearHook +
      0.56 * overhand +
      0.42 * uppercut -
      0.52 * hook -
      0.44 * bodyHook -
      0.28 * slipMove +
      0.36 * lowKick +
      0.42 * bodyKick +
      0.42 * highKick +
      0.38 * axeKick +
      0.48 * sideKick -
      0.46 * switchKick +
      0.14 * teep -
      0.62 * elbowL +
      0.68 * elbowR +
      0.25 * knee +
      0.18 * flyingKnee;

    targetTorsoX =
      0.16 +
      0.08 * jab +
      0.14 * cross +
      0.12 * hook +
      0.14 * rearHook +
      0.3 * overhand +
      0.22 * bodyHook -
      0.16 * uppercut +
      0.24 * slipMove -
      0.08 * lowKick -
      0.18 * bodyKick -
      0.26 * highKick -
      0.34 * axeKick -
      0.28 * sideKick -
      0.22 * switchKick +
      0.32 * spinKick +
      0.18 * spinBackfist -
      0.24 * teep +
      0.16 * elbowL +
      0.34 * elbowR +
      0.32 * spinElbow -
      0.16 * knee -
      0.22 * flyingKnee;

    targetTorsoZ =
      0.32 * slipMove +
      0.24 * overhand +
      0.22 * bodyHook -
      0.16 * lowKick -
      0.28 * bodyKick -
      0.34 * highKick -
      0.38 * axeKick -
      0.4 * sideKick +
      0.32 * switchKick -
      0.18 * elbowR -
      0.22 * spinElbow;
    targetBodyY -= 0.15 * slipMove + 0.08 * uppercut + 0.12 * bodyHook;
    targetBodyY += 0.12 * knee + 0.1 * axeKick + 0.08 * spinKick + 0.42 * flyingKnee;

    // Footwork for boxing, side kicks, body liver kicks, spinning kicks & knees
    if (flyingKnee > 0.02) {
      // Khao Loi airborne knee surge: both legs lift off the canvas, rear knee spears into the head!
      targetRLegX = THREE.MathUtils.lerp(-0.34, -0.78, flyingKnee);
      targetRKneeX = THREE.MathUtils.lerp(0.44, 1.48, flyingKnee);
      targetLLegX = THREE.MathUtils.lerp(-0.04, -2.02, flyingKnee);
      targetLLegZ = -0.04;
      targetLKneeX = THREE.MathUtils.lerp(0.24, 2.08, flyingKnee);
    } else if (spinKick > 0.04) {
      targetRLegX = THREE.MathUtils.lerp(-0.34, -0.18, spinKick);
      targetRKneeX = THREE.MathUtils.lerp(0.44, 0.28, spinKick);
      const backThrust = Math.pow(spinKick, 0.8);
      targetLLegX = THREE.MathUtils.lerp(-0.04, 1.48, backThrust);
      targetLLegZ = -0.12 * backThrust;
      targetLKneeX = THREE.MathUtils.lerp(0.24, 0.08, backThrust);
    } else if (switchKick > 0.02) {
      targetLLegX = -0.14;
      targetLKneeX = 0.24;
      targetRLegX = THREE.MathUtils.lerp(-0.34, -1.46, switchKick);
      targetRLegZ = THREE.MathUtils.lerp(0.13, 0.56, switchKick);
      targetRKneeX = THREE.MathUtils.lerp(0.44, 0.08, switchKick);
    } else if (totalKickRear > 0.02) {
      targetRLegX = THREE.MathUtils.lerp(-0.34, -0.14, totalKickRear);
      targetRKneeX = THREE.MathUtils.lerp(0.44, 0.26, totalKickRear);
      const qmFlare = axeKick > 0.02 ? Math.sin(p * Math.PI * 1.4) * 0.45 : 0;
      const sideLift = sideKick > 0.02 ? -1.42 * sideKick : 0;
      targetLLegX =
        -0.04 - 0.96 * lowKick - 1.32 * bodyKick - 1.66 * highKick - 1.84 * axeKick + sideLift;
      targetLLegZ =
        -0.15 -
        0.44 * lowKick -
        0.6 * bodyKick -
        0.64 * highKick -
        0.54 * axeKick -
        0.72 * sideKick -
        qmFlare;
      targetLKneeX = THREE.MathUtils.lerp(0.24, 0.06, totalKickRear);
    } else if (teep > 0.02) {
      targetLLegX = -0.12;
      targetLKneeX = 0.26;
      const teepChamber = pulseWindow(p, 0.0, 0.14);
      targetRLegX = THREE.MathUtils.lerp(-0.34, -1.52, teep);
      targetRKneeX = THREE.MathUtils.lerp(0.44, 0.1, teep) + teepChamber * 1.15;
    } else if (knee > 0.02) {
      targetRLegX = -0.18;
      targetRKneeX = 0.26;
      targetLLegX = THREE.MathUtils.lerp(-0.04, -1.68, knee);
      targetLLegZ = -0.04;
      targetLKneeX = THREE.MathUtils.lerp(0.24, 1.92, knee);
    } else {
      targetLLegX = THREE.MathUtils.lerp(-0.04, -0.26, Math.max(cross, rearHook, uppercut, overhand, elbowR));
      targetLKneeX = THREE.MathUtils.lerp(0.24, 0.54, Math.max(cross, rearHook, uppercut, overhand, slipMove, elbowR));
      targetRLegX = THREE.MathUtils.lerp(-0.34, -0.44, Math.max(jab, hook, bodyHook, slipMove, elbowL));
      targetRKneeX = THREE.MathUtils.lerp(0.44, 0.58, Math.max(jab, hook, bodyHook, slipMove, elbowL));
    }

    // Lead Side Arm (+X rightArmPivot): Jab / Lead Hook / Liver Body Hook / Lead Elbow / Flying Knee Drive
    if (flyingKnee > 0.02 || knee > 0.02) {
      const kDrive = Math.max(flyingKnee, knee);
      targetRArmX = THREE.MathUtils.lerp(-0.68, -1.78, kDrive);
      targetRArmY = THREE.MathUtils.lerp(-0.24, 0.24, kDrive);
      targetRArmZ = THREE.MathUtils.lerp(0.18, 0.08, kDrive);
      targetRElbowX = THREE.MathUtils.lerp(-1.68, -1.25, kDrive);
      targetRWristY = 1.1;
    } else if (switchKick > 0.02) {
      targetRArmX = THREE.MathUtils.lerp(-0.68, -0.15, switchKick);
      targetRArmY = -0.25;
      targetRArmZ = THREE.MathUtils.lerp(0.18, 0.78, switchKick);
      targetRElbowX = THREE.MathUtils.lerp(-1.68, -0.95, switchKick);
    } else if (elbowL > 0.02) {
      targetRArmX = THREE.MathUtils.lerp(-0.68, -1.44, elbowL);
      targetRArmY = THREE.MathUtils.lerp(-0.24, 1.24, elbowL);
      targetRArmZ = THREE.MathUtils.lerp(0.18, 0.92, elbowL);
      targetRElbowX = THREE.MathUtils.lerp(-1.68, -2.32, elbowL);
      targetRElbowZ = THREE.MathUtils.lerp(-0.06, 0.72, elbowL);
      targetRWristY = 0.3;
    } else if (bodyHook > 0.02) {
      targetRArmX = THREE.MathUtils.lerp(-0.68, -0.98, bodyHook);
      targetRArmY = THREE.MathUtils.lerp(-0.24, 0.92, bodyHook);
      targetRArmZ = THREE.MathUtils.lerp(0.18, 0.74, bodyHook);
      targetRElbowX = THREE.MathUtils.lerp(-1.68, -1.52, bodyHook);
      targetRElbowZ = THREE.MathUtils.lerp(-0.06, 0.42, bodyHook);
      targetRWristY = 0.6;
    } else if (hook > 0.02) {
      targetRArmX = THREE.MathUtils.lerp(-0.68, -1.24, hook);
      targetRArmY = THREE.MathUtils.lerp(-0.24, 1.05, hook);
      targetRArmZ = THREE.MathUtils.lerp(0.18, 0.88, hook);
      targetRElbowX = THREE.MathUtils.lerp(-1.68, -1.42, hook);
      targetRElbowZ = THREE.MathUtils.lerp(-0.06, 0.54, hook);
      targetRWristY = THREE.MathUtils.lerp(1.35, 0.25, hook);
    } else {
      targetRArmX = THREE.MathUtils.lerp(-0.68, -1.5, jab);
      targetRArmY = THREE.MathUtils.lerp(-0.24, 0.36, jab) - 0.1 * cross - 0.12 * highKick;
      targetRArmZ = THREE.MathUtils.lerp(0.18, 0.06, jab) + 0.14 * teep + 0.25 * spinKick;
      targetRElbowX = THREE.MathUtils.lerp(-1.68, -0.06, jab) - 0.22 * cross;
      targetRElbowZ = THREE.MathUtils.lerp(-0.06, 0, jab);
      targetRWristY = THREE.MathUtils.lerp(1.35, 0.1, jab);
    }

    // Rear Side Arm (-X leftArmPivot): Cross / Rear Hook / Overhand Bomb / Spinning Backfist / Diagonal & Spinning Elbow
    if (flyingKnee > 0.02 || knee > 0.02) {
      const kDrive = Math.max(flyingKnee, knee);
      targetLArmX = THREE.MathUtils.lerp(-0.52, -1.78, kDrive);
      targetLArmY = THREE.MathUtils.lerp(0.34, -0.24, kDrive);
      targetLArmZ = THREE.MathUtils.lerp(-0.14, -0.08, kDrive);
      targetLElbowX = THREE.MathUtils.lerp(-1.96, -1.25, kDrive);
      targetLWristY = -1.1;
    } else if (spinElbow > 0.02) {
      // Sok Klap 360° spinning razor elbow slash at head level
      targetLArmX = THREE.MathUtils.lerp(-0.52, -1.54, spinElbow);
      targetLArmY = THREE.MathUtils.lerp(0.34, -1.26, spinElbow);
      targetLArmZ = THREE.MathUtils.lerp(-0.14, -0.68, spinElbow);
      targetLElbowX = THREE.MathUtils.lerp(-1.96, -2.38, spinElbow);
      targetLElbowZ = -0.74 * spinElbow;
      targetLWristY = -0.25;
    } else if (spinBackfist > 0.02) {
      // 360° Spinning Backfist whip horizontal extension
      targetLArmX = THREE.MathUtils.lerp(-0.52, -1.48, spinBackfist);
      targetLArmY = THREE.MathUtils.lerp(0.34, -0.82, spinBackfist);
      targetLArmZ = THREE.MathUtils.lerp(-0.14, -1.12, spinBackfist);
      targetLElbowX = THREE.MathUtils.lerp(-1.96, -0.08, spinBackfist);
      targetLElbowZ = -0.35 * spinBackfist;
      targetLWristY = THREE.MathUtils.lerp(-1.38, 0.95, spinBackfist);
    } else if (overhand > 0.02) {
      // Looping overhead right bomb curving high and plunging onto head/guard
      targetLArmX = THREE.MathUtils.lerp(-2.38, -1.32, overhand);
      targetLArmY = THREE.MathUtils.lerp(0.34, -0.58, overhand);
      targetLArmZ = THREE.MathUtils.lerp(-0.88, -0.14, overhand);
      targetLElbowX = THREE.MathUtils.lerp(-1.96, -0.88, overhand);
      targetLElbowZ = -0.42 * overhand;
      targetLWristY = THREE.MathUtils.lerp(-1.38, -0.25, overhand);
    } else if (rearHook > 0.02) {
      targetLArmX = THREE.MathUtils.lerp(-0.52, -1.28, rearHook);
      targetLArmY = THREE.MathUtils.lerp(0.34, -1.06, rearHook);
      targetLArmZ = THREE.MathUtils.lerp(-0.14, -0.88, rearHook);
      targetLElbowX = THREE.MathUtils.lerp(-1.96, -1.36, rearHook);
      targetLElbowZ = -0.52 * rearHook;
      targetLWristY = THREE.MathUtils.lerp(-1.38, -0.25, rearHook);
    } else if (elbowR > 0.02) {
      targetLArmX = THREE.MathUtils.lerp(-0.52, -1.85, elbowR);
      targetLArmY = THREE.MathUtils.lerp(0.34, -1.08, elbowR);
      targetLArmZ = THREE.MathUtils.lerp(-0.14, -0.7, elbowR);
      targetLElbowX = THREE.MathUtils.lerp(-1.96, -2.35, elbowR);
      targetLElbowZ = -0.68 * elbowR;
      targetLWristY = -0.3;
    } else if (uppercut > 0.02) {
      targetLArmX = THREE.MathUtils.lerp(-0.38, -1.52, uppercut);
      targetLArmY = THREE.MathUtils.lerp(0.34, -0.22, uppercut);
      targetLArmZ = THREE.MathUtils.lerp(-0.14, -0.08, uppercut);
      targetLElbowX = THREE.MathUtils.lerp(-1.96, -1.42, uppercut);
      targetLElbowZ = -0.18 * uppercut;
      targetLWristY = THREE.MathUtils.lerp(-1.38, -2.25, uppercut);
    } else if (totalKickRear > 0.02 || teep > 0.02 || spinKick > 0.02) {
      const bal = Math.max(totalKickRear, teep * 0.75, spinKick);
      targetLArmX = THREE.MathUtils.lerp(-0.52, -0.18, bal);
      targetLArmY = 0.24;
      targetLArmZ = THREE.MathUtils.lerp(-0.14, -0.78, bal);
      targetLElbowX = THREE.MathUtils.lerp(-1.96, -0.95, bal);
    } else {
      targetLArmX = THREE.MathUtils.lerp(-0.52, -1.54, cross);
      targetLArmY = THREE.MathUtils.lerp(0.34, -0.46, cross);
      targetLArmZ = THREE.MathUtils.lerp(-0.14, -0.05, cross);
      targetLElbowX = THREE.MathUtils.lerp(-1.96, -0.05, cross) - 0.08 * jab;
      targetLElbowZ = THREE.MathUtils.lerp(0.06, 0, cross);
      targetLWristY = THREE.MathUtils.lerp(-1.38, -0.1, cross);
    }
  } else if (input.action === 'plasma') {
    const recoil = Math.sin(p * Math.PI);
    targetBodyYaw = 0;
    targetTorsoY = 0;
    targetLArmX = -1.38 + recoil * 0.18;
    targetRArmX = -1.38 + recoil * 0.18;
    targetLArmY = 0.06;
    targetRArmY = -0.06;
    targetLArmZ = 0.04;
    targetRArmZ = -0.04;
    targetLElbowX = -0.16;
    targetRElbowX = -0.16;
    targetLElbowZ = 0;
    targetRElbowZ = 0;
    targetLWristY = -0.2;
    targetRWristY = 0.2;
    targetTorsoX = -0.06 * recoil;
  } else if (input.action === 'whip') {
    // Crisp snapping mid-to-high Roundhouse Kick with tail whip follow-through
    const kickArc = pulseWindow(p, 0.06, 0.92);
    kickingRearLeg = kickArc;
    targetBodyYaw = THREE.MathUtils.lerp(-0.22, 0.64, kickArc);
    targetTorsoY = THREE.MathUtils.lerp(-0.16, 0.42, kickArc);
    targetTorsoX = THREE.MathUtils.lerp(0.14, -0.22, kickArc);
    targetTorsoZ = -0.26 * kickArc;
    targetRLegX = THREE.MathUtils.lerp(-0.34, -0.18, kickArc);
    targetRKneeX = THREE.MathUtils.lerp(0.44, 0.28, kickArc);
    targetLLegX = THREE.MathUtils.lerp(-0.04, -1.42, kickArc);
    targetLLegZ = THREE.MathUtils.lerp(-0.15, -0.56, kickArc);
    targetLKneeX = THREE.MathUtils.lerp(0.24, 0.08, kickArc);
    targetLArmX = THREE.MathUtils.lerp(-0.52, -0.2, kickArc);
    targetLArmZ = THREE.MathUtils.lerp(-0.14, -0.74, kickArc);
    targetLElbowX = THREE.MathUtils.lerp(-1.96, -1.0, kickArc);
    targetRArmX = -0.84;
    targetRElbowX = -1.62;
    targetJawOpen = 0.28 * kickArc;
    targetEarBackX = -0.4;
  } else if (input.action === 'clinch_knee') {
    // Muay Thai Plum: Two-handed neck/head collar-tie pull into rising high knee to head
    const grab = THREE.MathUtils.clamp(p / 0.3, 0, 1);
    const knee = pulseWindow(p, 0.36, 0.96);
    targetBodyYaw = 0;
    targetTorsoY = 0;
    targetTorsoX = THREE.MathUtils.lerp(0.22 * grab, -0.16, knee);
    targetBodyY += 0.14 * knee;
    targetHeadX = 0.1;
    targetJawOpen = 0.24 + 0.22 * knee;
    targetEarBackX = -0.42;

    // Hands clasp forward around opponent's head/neck, then pull downward as the knee erupts
    targetLArmX = THREE.MathUtils.lerp(-1.68, -1.16, knee) * grab - 0.52 * (1 - grab);
    targetRArmX = THREE.MathUtils.lerp(-1.68, -1.16, knee) * grab - 0.68 * (1 - grab);
    targetLArmY = THREE.MathUtils.lerp(0.34, -0.3, grab);
    targetRArmY = THREE.MathUtils.lerp(-0.24, 0.3, grab);
    targetLArmZ = 0.08 * grab;
    targetRArmZ = -0.08 * grab;
    targetLElbowX = THREE.MathUtils.lerp(-0.92, -1.36, knee);
    targetRElbowX = THREE.MathUtils.lerp(-0.92, -1.36, knee);
    targetLWristY = -0.68;
    targetRWristY = 0.68;
    targetFingerCurl = 0.86;

    // Driving rear knee high to head height (Kao Loy / Kao Trong)
    targetRLegX = -0.14;
    targetRKneeX = 0.2;
    targetLLegX = THREE.MathUtils.lerp(-0.04, -1.94, knee);
    targetLLegZ = -0.02;
    targetLKneeX = THREE.MathUtils.lerp(0.24, 2.08, knee);
  } else if (input.action === 'clinched') {
    // Victim trapped in neck collar-tie: head pulled down, then snapped backward on knee impact
    const pull = THREE.MathUtils.clamp(p / 0.32, 0, 1);
    const kneeSnap = pulseWindow(p, 0.54, 1.0);
    targetBodyYaw = 0;
    targetTorsoY = 0;
    targetTorsoX = THREE.MathUtils.lerp(0.42 * pull, -0.48, kneeSnap);
    targetHeadX = THREE.MathUtils.lerp(0.46 * pull, -0.54, kneeSnap);
    targetJawOpen = 0.24 + 0.34 * kneeSnap;
    targetEarBackX = -0.48;
    // Arms try to brace against attacker's biceps/hips
    targetLArmX = THREE.MathUtils.lerp(-1.08, -0.45, kneeSnap);
    targetRArmX = THREE.MathUtils.lerp(-1.08, -0.45, kneeSnap);
    targetLArmZ = -0.35 * kneeSnap - 0.14;
    targetRArmZ = 0.35 * kneeSnap + 0.14;
    targetLElbowX = -1.52;
    targetRElbowX = -1.52;
    targetLLegX = -0.18;
    targetRLegX = -0.36;
    targetLKneeX = 0.44 + 0.14 * pull;
    targetRKneeX = 0.48 + 0.14 * pull;
  } else if (input.action === 'clinch_escape') {
    // Opponent resists neck-tie, thrashes head/shoulders, pries frame inside & shoves free!
    const struggle = p < 0.52 ? Math.sin(p * Math.PI * 6) * (1 - p * 0.5) : 0;
    const shove = pulseWindow(p, 0.44, 0.94);
    targetBodyYaw = struggle * 0.26;
    targetTorsoY = struggle * 0.36;
    targetTorsoX = THREE.MathUtils.lerp(0.18, 0.3, shove);
    targetHeadX = -0.18 - 0.14 * Math.abs(struggle);
    targetJawOpen = 0.28 + 0.14 * shove;
    targetEarBackX = -0.46;
    // Frame arms wedge inside then extend sharply to push attacker back
    targetLArmX = THREE.MathUtils.lerp(-1.26, -1.48, shove);
    targetRArmX = THREE.MathUtils.lerp(-1.26, -1.48, shove);
    targetLArmY = THREE.MathUtils.lerp(0.28, -0.12, shove);
    targetRArmY = THREE.MathUtils.lerp(-0.28, 0.12, shove);
    targetLArmZ = THREE.MathUtils.lerp(-0.42, -0.18, shove);
    targetRArmZ = THREE.MathUtils.lerp(0.42, 0.18, shove);
    targetLElbowX = THREE.MathUtils.lerp(-1.58, -0.1, shove);
    targetRElbowX = THREE.MathUtils.lerp(-1.58, -0.1, shove);
    targetFingerCurl = 0.18;
    targetBodyY += 0.07 * shove;
    targetRLegX = -0.44;
    targetRKneeX = 0.54;
    targetLLegX = -0.16;
    targetLKneeX = 0.36;
  } else if (input.action === 'hit') {
    const stagger = Math.sin(p * Math.PI);
    targetTorsoX = -0.42 * stagger;
    targetHeadX = -0.32 * stagger;
    targetLArmZ = -0.62;
    targetRArmZ = 0.62;
    targetLArmY = 0;
    targetRArmY = 0;
    targetLElbowX = -0.8;
    targetRElbowX = -0.8;
    targetJawOpen = 0.36;
    targetEarBackX = -0.52;
  } else if (input.action === 'transform') {
    const burst = Math.sin(p * Math.PI);
    targetBodyY += 0.42 * burst;
    targetBodyYaw = 0;
    targetTorsoY = 0;
    targetLArmZ = -1.15 * burst;
    targetRArmZ = 1.15 * burst;
    targetLArmX = -0.34;
    targetRArmX = -0.34;
    targetLArmY = 0;
    targetRArmY = 0;
    targetLElbowX = -0.45;
    targetRElbowX = -0.45;
    targetWingScale = isHybrid ? 1.55 : 0;
    targetJawOpen = 0.46 * burst;
  } else if (input.action === 'ko') {
    // Three-phase KO collapse:
    // Phase 1 (0..0.28): Heavy stagger back
    // Phase 2 (0.28..0.62): Collapse onto knees
    // Phase 3 (0.62..1.00): Full flat fall onto back without geometry clipping
    const kp = THREE.MathUtils.clamp(p, 0, 1);
    targetBodyYaw = 0;
    targetTorsoY = 0;
    targetTorsoZ = 0;
    targetWingScale = 0;
    if (kp < 0.28) {
      const t1 = kp / 0.28;
      targetBodyX = THREE.MathUtils.lerp(0, -0.24, t1);
      targetBodyZ = Math.sin(t1 * Math.PI) * 0.08;
      targetBodyY = THREE.MathUtils.lerp(1.37, 1.24, t1);
      targetTorsoX = THREE.MathUtils.lerp(0.14, -0.28, t1);
      targetHeadX = -0.32;
      targetJawOpen = 0.44;
      targetLArmX = -0.36;
      targetRArmX = -0.36;
      targetLArmZ = THREE.MathUtils.lerp(-0.14, -0.78, t1);
      targetRArmZ = THREE.MathUtils.lerp(0.18, 0.78, t1);
      targetLArmY = 0;
      targetRArmY = 0;
      targetLElbowX = -0.65;
      targetRElbowX = -0.65;
      targetLLegX = -0.18;
      targetRLegX = -0.45;
      targetLKneeX = 0.46;
      targetRKneeX = 0.56;
    } else if (kp < 0.62) {
      const t2 = (kp - 0.28) / 0.34;
      targetBodyX = THREE.MathUtils.lerp(-0.24, -0.5, t2);
      targetBodyZ = THREE.MathUtils.lerp(0.04, 0, t2);
      targetBodyY = THREE.MathUtils.lerp(1.24, 0.72, t2);
      targetTorsoX = THREE.MathUtils.lerp(-0.28, -0.16, t2);
      targetHeadX = -0.16;
      targetJawOpen = 0.34;
      targetLArmX = -0.26;
      targetRArmX = -0.26;
      targetLArmZ = THREE.MathUtils.lerp(-0.78, -0.94, t2);
      targetRArmZ = THREE.MathUtils.lerp(0.78, 0.94, t2);
      targetLArmY = 0;
      targetRArmY = 0;
      targetLElbowX = -0.42;
      targetRElbowX = -0.42;
      targetLLegX = THREE.MathUtils.lerp(-0.18, -0.82, t2);
      targetRLegX = THREE.MathUtils.lerp(-0.45, -0.92, t2);
      targetLKneeX = THREE.MathUtils.lerp(0.46, 1.56, t2);
      targetRKneeX = THREE.MathUtils.lerp(0.56, 1.66, t2);
    } else {
      const t3 = Math.min(1, (kp - 0.62) / 0.32);
      const settle = Math.pow(t3, 0.72);
      const bounce =
        kp > 0.88 ? Math.sin(((kp - 0.88) / 0.12) * Math.PI) * 0.04 : 0;
      targetBodyX = THREE.MathUtils.lerp(-0.5, -Math.PI * 0.485, settle);
      targetBodyZ = 0;
      targetBodyY = THREE.MathUtils.lerp(0.72, 0.28, settle) + bounce;
      targetTorsoX = THREE.MathUtils.lerp(-0.16, 0.06, settle);
      targetHeadX = 0.06;
      targetJawOpen = 0.14;
      targetLArmX = -0.18;
      targetRArmX = -0.18;
      targetLArmZ = THREE.MathUtils.lerp(-0.94, -1.16, settle);
      targetRArmZ = THREE.MathUtils.lerp(0.94, 1.16, settle);
      targetLArmY = 0;
      targetRArmY = 0;
      targetLElbowX = -0.28;
      targetRElbowX = -0.28;
      targetLLegX = THREE.MathUtils.lerp(-0.82, -0.06, settle);
      targetRLegX = THREE.MathUtils.lerp(-0.92, -0.14, settle);
      targetLLegZ = -0.18;
      targetRLegZ = 0.18;
      targetLKneeX = THREE.MathUtils.lerp(1.56, 0.16, settle);
      targetRKneeX = THREE.MathUtils.lerp(1.66, 0.22, settle);
    }
  } else if (input.action === 'victory') {
    targetBodyY = 1.44 + Math.sin(elapsed * 4) * 0.05;
    targetBodyYaw = -0.16;
    targetTorsoY = -0.1;
    targetRArmX = -2.25;
    targetRArmY = 0;
    targetRArmZ = 0.32;
    targetRElbowX = -0.22;
    targetRElbowZ = 0;
    targetLArmX = -0.56;
    targetLArmY = 0.34;
    targetLElbowX = -1.9;
    targetLLegZ = -0.15;
    targetRLegZ = 0.15;
    targetLKneeX = 0.28;
    targetRKneeX = 0.28;
    targetWingScale = isHybrid ? 1.38 : 0;
    targetJawOpen = 0.32;
  }

  if (input.isBlocking) {
    // Tight Peek-a-Boo Boxing Shell: Forearms vertical over temples/cheekbones, elbows tight to ribs
    targetBodyYaw = -0.14;
    targetTorsoY = -0.06;
    targetTorsoX = 0.22;
    targetHeadX = 0.16;
    targetLArmX = -0.78;
    targetRArmX = -0.78;
    targetLArmY = 0.48;
    targetRArmY = -0.48;
    targetLArmZ = -0.14;
    targetRArmZ = 0.14;
    targetLElbowX = -1.94;
    targetRElbowX = -1.94;
    targetLElbowZ = 0.08;
    targetRElbowZ = -0.08;
    targetLWristY = -1.45;
    targetRWristY = 1.45;
    targetEarBackX = -0.36;
  }

  // Head yaw counter-rotates against body+torso rotation so eyes stay locked straight at opponent (unless spinning)
  const targetHeadY =
    input.action === 'ko' || kickingSpinBack > 0.05
      ? 0
      : -(targetBodyYaw + targetTorsoY) * 0.92;

  const armDamp = input.action === 'melee' ? 42 : 22;
  const bodyDamp = input.action === 'melee' ? 32 : input.action === 'ko' ? 20 : 18;

  // Gradual physical bulk growth per evolution tier
  const bulkScale = 1 + (tier - 1) * 0.042;
  rig.torsoGroup.scale.set(
    damp(rig.torsoGroup.scale.x, bulkScale, 8),
    damp(rig.torsoGroup.scale.y, 1 + (tier - 1) * 0.018, 8),
    damp(rig.torsoGroup.scale.z, bulkScale, 8),
  );

  // Wrap yaw cleanly into [-PI, PI] when not performing a 360° spin so there is never backward unwinding
  if (kickingSpinBack <= 0.02 && (rig.bodyPivot.rotation.y < -Math.PI || rig.bodyPivot.rotation.y > Math.PI)) {
    rig.bodyPivot.rotation.y =
      (((rig.bodyPivot.rotation.y + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  }

  rig.bodyPivot.position.y = damp(rig.bodyPivot.position.y, targetBodyY, bodyDamp);
  rig.bodyPivot.rotation.x = damp(rig.bodyPivot.rotation.x, targetBodyX, bodyDamp);
  rig.bodyPivot.rotation.y = damp(
    rig.bodyPivot.rotation.y,
    targetBodyYaw,
    kickingSpinBack > 0.02 ? 48 : bodyDamp,
  );
  rig.bodyPivot.rotation.z = damp(rig.bodyPivot.rotation.z, targetBodyZ, bodyDamp);
  rig.torsoGroup.rotation.x = damp(rig.torsoGroup.rotation.x, targetTorsoX, bodyDamp);
  rig.torsoGroup.rotation.y = damp(rig.torsoGroup.rotation.y, targetTorsoY, bodyDamp);
  rig.torsoGroup.rotation.z = damp(rig.torsoGroup.rotation.z, targetTorsoZ);
  rig.headGroup.rotation.x = damp(rig.headGroup.rotation.x, targetHeadX);
  rig.headGroup.rotation.y = damp(rig.headGroup.rotation.y, targetHeadY, bodyDamp);
  rig.jawGroup.rotation.x = damp(rig.jawGroup.rotation.x, targetJawOpen, 18);

  rig.leftEarPivot.rotation.x = damp(rig.leftEarPivot.rotation.x, targetEarBackX, 14);
  rig.rightEarPivot.rotation.x = damp(rig.rightEarPivot.rotation.x, targetEarBackX, 14);
  rig.leftEarPivot.rotation.z = damp(rig.leftEarPivot.rotation.z, -baseEarZ + twitch, 18);
  rig.rightEarPivot.rotation.z = damp(rig.rightEarPivot.rotation.z, baseEarZ, 18);

  rig.leftArmPivot.rotation.x = damp(rig.leftArmPivot.rotation.x, targetLArmX, armDamp);
  rig.leftArmPivot.rotation.y = damp(rig.leftArmPivot.rotation.y, targetLArmY, armDamp);
  rig.leftArmPivot.rotation.z = damp(rig.leftArmPivot.rotation.z, targetLArmZ, armDamp);
  rig.leftElbowPivot.rotation.x = damp(rig.leftElbowPivot.rotation.x, targetLElbowX, armDamp);
  rig.leftElbowPivot.rotation.z = damp(rig.leftElbowPivot.rotation.z, targetLElbowZ, armDamp);
  rig.leftWristPivot.rotation.y = damp(rig.leftWristPivot.rotation.y, targetLWristY, armDamp);

  rig.rightArmPivot.rotation.x = damp(rig.rightArmPivot.rotation.x, targetRArmX, armDamp);
  rig.rightArmPivot.rotation.y = damp(rig.rightArmPivot.rotation.y, targetRArmY, armDamp);
  rig.rightArmPivot.rotation.z = damp(rig.rightArmPivot.rotation.z, targetRArmZ, armDamp);
  rig.rightElbowPivot.rotation.x = damp(rig.rightElbowPivot.rotation.x, targetRElbowX, armDamp);
  rig.rightElbowPivot.rotation.z = damp(rig.rightElbowPivot.rotation.z, targetRElbowZ, armDamp);
  rig.rightWristPivot.rotation.y = damp(rig.rightWristPivot.rotation.y, targetRWristY, armDamp);

  for (let i = 0; i < 4; i++) {
    rig.leftHandFingers[i].rotation.x = damp(rig.leftHandFingers[i].rotation.x, targetFingerCurl, 18);
    rig.rightHandFingers[i].rotation.x = damp(rig.rightHandFingers[i].rotation.x, targetFingerCurl, 18);
  }

  rig.leftLegPivot.rotation.x = damp(rig.leftLegPivot.rotation.x, targetLLegX, bodyDamp);
  rig.leftLegPivot.rotation.z = damp(rig.leftLegPivot.rotation.z, targetLLegZ, 16);
  rig.leftKneePivot.rotation.x = damp(rig.leftKneePivot.rotation.x, targetLKneeX, bodyDamp);

  rig.rightLegPivot.rotation.x = damp(rig.rightLegPivot.rotation.x, targetRLegX, bodyDamp);
  rig.rightLegPivot.rotation.z = damp(rig.rightLegPivot.rotation.z, targetRLegZ, 16);
  rig.rightKneePivot.rotation.x = damp(rig.rightKneePivot.rotation.x, targetRKneeX, bodyDamp);

  // Keep 4-toed feline paws grounded flush & flat, or extended naturally during kicks / KO
  if (input.action === 'ko') {
    const koRelax = THREE.MathUtils.clamp((p - 0.55) / 0.35, 0, 1);
    rig.leftPawPivot.rotation.x = THREE.MathUtils.lerp(
      -(rig.leftLegPivot.rotation.x + rig.leftKneePivot.rotation.x),
      0.32,
      koRelax,
    );
    rig.rightPawPivot.rotation.x = THREE.MathUtils.lerp(
      -(rig.rightLegPivot.rotation.x + rig.rightKneePivot.rotation.x),
      0.34,
      koRelax,
    );
    rig.leftPawPivot.rotation.z = 0;
    rig.rightPawPivot.rotation.z = 0;
  } else if (kickingSpinBack > 0.1) {
    rig.leftPawPivot.rotation.x = THREE.MathUtils.lerp(
      -(rig.leftLegPivot.rotation.x + rig.leftKneePivot.rotation.x),
      -0.3,
      kickingSpinBack,
    );
    rig.leftPawPivot.rotation.z = 0;
    rig.rightPawPivot.rotation.x = -(rig.rightLegPivot.rotation.x + rig.rightKneePivot.rotation.x);
    rig.rightPawPivot.rotation.z = -rig.rightLegPivot.rotation.z;
  } else if (kickingLeadSwitch > 0.12) {
    rig.rightPawPivot.rotation.x = THREE.MathUtils.lerp(
      -(rig.rightLegPivot.rotation.x + rig.rightKneePivot.rotation.x),
      0.4,
      kickingLeadSwitch,
    );
    rig.rightPawPivot.rotation.z = 0;
    rig.leftPawPivot.rotation.x = -(rig.leftLegPivot.rotation.x + rig.leftKneePivot.rotation.x);
    rig.leftPawPivot.rotation.z = -rig.leftLegPivot.rotation.z;
  } else if (kickingRearLeg > 0.12) {
    rig.leftPawPivot.rotation.x = THREE.MathUtils.lerp(
      -(rig.leftLegPivot.rotation.x + rig.leftKneePivot.rotation.x),
      0.42,
      kickingRearLeg,
    );
    rig.leftPawPivot.rotation.z = 0;
    rig.rightPawPivot.rotation.x = -(rig.rightLegPivot.rotation.x + rig.rightKneePivot.rotation.x);
    rig.rightPawPivot.rotation.z = -rig.rightLegPivot.rotation.z;
  } else if (kickingLeadTeep > 0.12) {
    rig.rightPawPivot.rotation.x = THREE.MathUtils.lerp(
      -(rig.rightLegPivot.rotation.x + rig.rightKneePivot.rotation.x),
      -0.25,
      kickingLeadTeep,
    );
    rig.rightPawPivot.rotation.z = 0;
    rig.leftPawPivot.rotation.x = -(rig.leftLegPivot.rotation.x + rig.leftKneePivot.rotation.x);
    rig.leftPawPivot.rotation.z = -rig.leftLegPivot.rotation.z;
  } else {
    rig.leftPawPivot.rotation.x = -(rig.leftLegPivot.rotation.x + rig.leftKneePivot.rotation.x);
    rig.leftPawPivot.rotation.z = -rig.leftLegPivot.rotation.z;
    rig.rightPawPivot.rotation.x = -(rig.rightLegPivot.rotation.x + rig.rightKneePivot.rotation.x);
    rig.rightPawPivot.rotation.z = -rig.rightLegPivot.rotation.z;
  }
  rig.leftPawPivot.rotation.y = -0.22; // Rear right foot angled ~45° total with bodyYaw
  rig.rightPawPivot.rotation.y = 0.2; // Lead left foot aimed toward opponent

  const curWingScale = damp(rig.wingsGroup.scale.x, targetWingScale, 12);
  rig.wingsGroup.visible = curWingScale > 0.03;
  rig.wingsGroup.scale.set(curWingScale, curWingScale, curWingScale);

  const curClawScale = damp(rig.leftClawGroup.scale.y, targetClawScale, 18);
  rig.leftClawGroup.visible = curClawScale > 0.05;
  rig.rightClawGroup.visible = curClawScale > 0.05;
  rig.leftClawGroup.scale.set(1, curClawScale, 1);
  rig.rightClawGroup.scale.set(1, curClawScale, 1);

  if (input.action === 'whip') {
    const whipWave = Math.sin(p * Math.PI);
    rig.tailBasePivot.rotation.y = damp(rig.tailBasePivot.rotation.y, whipWave * 2.25, 28);
    rig.tailBasePivot.rotation.x = damp(rig.tailBasePivot.rotation.x, 0.55 * whipWave, 28);
    rig.tailSegments.forEach((seg, idx) => {
      seg.rotation.y = Math.sin(p * Math.PI * 2 - idx * 0.42) * 0.4;
      seg.rotation.x = 0.14;
    });
  } else {
    rig.tailBasePivot.rotation.y = damp(rig.tailBasePivot.rotation.y, Math.sin(elapsed * 2.5) * 0.34, 10);
    rig.tailBasePivot.rotation.x = damp(rig.tailBasePivot.rotation.x, isBeast ? 0.14 : -0.18, 10);
    rig.tailSegments.forEach((seg, idx) => {
      seg.rotation.y = Math.sin(elapsed * 3.4 - idx * 0.5) * 0.18;
      seg.rotation.x = 0.14 + Math.cos(elapsed * 2.2 - idx * 0.38) * 0.07;
    });
  }

  const tierBoost = 1 + (tier - 1) * 0.2;
  const flashBoost = (input.hitFlash ?? 0) * 1.9;
  const pulseFreq = isHybrid ? 6.5 : isBeast ? 5.0 : 2.6 + chargeNorm * 3.6;
  const heartbeat = 0.5 + 0.5 * Math.sin(elapsed * pulseFreq);

  const baseArmorEmissive =
    (isHybrid
      ? 0.95 + heartbeat * 0.4
      : isBeast
        ? 0.78 + heartbeat * 0.35
        : (isLumen ? 0.46 : 0.76) + chargeNorm * 0.32 + heartbeat * (0.14 + chargeNorm * 0.22)) *
      tierBoost +
    flashBoost * 0.45;

  const baseAccentEmissive =
    (isHybrid
      ? 1.95 + heartbeat * 0.45
      : isBeast
        ? 1.65 + heartbeat * 0.35
        : 1.3 + chargeNorm * 0.42 + heartbeat * 0.22) *
      (1 + (tier - 1) * 0.15) +
    flashBoost;

  rig.armorMat.emissiveIntensity = damp(rig.armorMat.emissiveIntensity, baseArmorEmissive, 18);
  rig.emissiveMat.emissiveIntensity = damp(rig.emissiveMat.emissiveIntensity, baseAccentEmissive, 18);
  rig.coreMat.emissiveIntensity = damp(rig.coreMat.emissiveIntensity, (1.3 + heartbeat * 0.55) * (1 + (tier - 1) * 0.12), 12);

  const gemPulse = 1 + heartbeat * (isHybrid ? 0.14 : 0.05 + chargeNorm * 0.07);
  rig.coreGemMesh.scale.set(1.15 * gemPulse, 1.0 * gemPulse, 0.42 * gemPulse);

  const shieldMat = rig.shieldMesh.material as THREE.MeshBasicMaterial;
  shieldMat.opacity = damp(shieldMat.opacity, input.isBlocking ? 0.48 : 0, 20);
  rig.shieldMesh.scale.setScalar(input.isCrouching ? 0.85 : 1.0);
  rig.shieldMesh.rotation.y += dt * 1.4;

  const auraMat = rig.auraRingMesh.material as THREE.MeshBasicMaterial;
  const targetAuraOpacity = isHybrid
    ? 0.65
    : isBeast
      ? 0.44
      : input.coreReady
        ? 0.42
        : 0.16 + (tier - 1) * 0.07 + chargeNorm * 0.14;
  auraMat.opacity = damp(auraMat.opacity, targetAuraOpacity, 10);
  const auraBaseScale = 1 + (tier - 1) * 0.07;
  const auraPulse = auraBaseScale + Math.sin(elapsed * 6) * (isHybrid ? 0.12 : 0.05);
  rig.auraRingMesh.scale.set(auraPulse, auraPulse, 1);

  const shadowScale = THREE.MathUtils.clamp(1.18 - (rig.bodyPivot.position.y - 1.0) * 0.25, 0.48, 1.25);
  rig.shadowMesh.scale.set(shadowScale, shadowScale, 1);
}
