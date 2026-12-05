import * as THREE from 'three';
import type { FighterId, GamePhase } from '../types/game';
import { createArenaExterior } from './arenaExterior';
import {
  updateRoundPlacardTexture,
  updateScoreboardTexture,
  type ProceduralTextureSet,
  type ScoreboardDrawState,
} from './textures';

export type ArenaCrowdMood = 'idle' | 'cheering' | 'applause';

export interface ArenaRefereeState {
  phase: GamePhase;
  roundNumber: number;
  introProgress: number;
  winnerId: FighterId | null;
  playerX: number;
  playerZ: number;
  opponentX: number;
  opponentZ: number;
  loserX: number;
  loserZ: number;
  winnerX: number;
  winnerZ: number;
  isKO: boolean;
  roundOverProgress: number;
  timerSec: number;
  lumenRounds: number;
  umbraRounds: number;
  lumenStreak: number;
  umbraStreak: number;
}

export interface ArenaEnvironment {
  arenaGroup: THREE.Group;
  starField: THREE.InstancedMesh;
  playerPointLight: THREE.PointLight;
  opponentPointLight: THREE.PointLight;
  setPlacardRound: (roundNumber: number) => void;
  setExteriorVisible: (visible: boolean) => void;
  update: (
    dt: number,
    elapsed: number,
    crowdMood?: ArenaCrowdMood,
    refState?: ArenaRefereeState,
  ) => void;
  dispose: () => void;
}

interface HoverCraftState {
  radius: number;
  speed: number;
  angle: number;
  y: number;
  bobPhase: number;
  scale: number;
}

type CitizenArchetype =
  | 'hoodie_cyan'
  | 'bomber_crimson'
  | 'vip_promoter'
  | 'tuxedo_cat'
  | 'street_kitten'
  | 'siamese_stylist'
  | 'elder_veteran'
  | 'cyber_punk';

interface HeroCitizenRig {
  root: THREE.Group;
  body: THREE.Mesh;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  tail: THREE.Group;
  placard: THREE.Group | null;
  phoneScreenMat: THREE.MeshBasicMaterial | null;
  baseY: number;
  baseYaw: number;
  phaseOffset: number;
  hasPopcorn: boolean;
  hasPlacard: boolean;
  hasPhone: boolean;
  archetype: CitizenArchetype;
}

interface TierSeatData {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
  phase: number;
  hasPopcorn: boolean;
  hasPhone: boolean;
  hasScarf: boolean;
  scarfTeam: 'cyan' | 'red';
  placardType: number; // -1 = none, 0..3 = card type
  garmentType: 0 | 1 | 2 | 3; // 0 hoodie, 1 bomber, 2 suit, 3 jersey
  furType: 0 | 1 | 2 | 3; // 0 tabby, 1 tuxedo, 2 spotted, 3 siamese
  hatType: -1 | 0 | 1 | 2 | 3; // -1 none, 0 cap, 1 headphones, 2 visor, 3 beanie
  furHex: number;
}

interface RefereeRig {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  tailBase: THREE.Group;
  tailMid: THREE.Group;
  tailTip: THREE.Group;
  curX: number;
  curZ: number;
  curYaw: number;
}

interface RingGirlRig {
  root: THREE.Group;
  hipsGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  placardGroup: THREE.Group;
  tailBase: THREE.Group;
  tailMid: THREE.Group;
  tailTip: THREE.Group;
  curX: number;
  curY: number;
  curZ: number;
  curYaw: number;
}

const DEFAULT_REF_STATE: ArenaRefereeState = {
  phase: 'MENU',
  roundNumber: 1,
  introProgress: 0,
  winnerId: null,
  playerX: -1.65,
  playerZ: 0.55,
  opponentX: 1.65,
  opponentZ: 0.55,
  loserX: 1.65,
  loserZ: 0.55,
  winnerX: -1.65,
  winnerZ: 0.55,
  isKO: false,
  roundOverProgress: 0,
  timerSec: 90,
  lumenRounds: 0,
  umbraRounds: 0,
  lumenStreak: 0,
  umbraStreak: 0,
};

// Pre-allocated scratch helpers (zero GC inside render loop)
const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _axisY = new THREE.Vector3(0, 1, 0);
const _scoreboardDrawState: ScoreboardDrawState = {
  roundNumber: 1,
  timerSec: 90,
  lumenRounds: 0,
  umbraRounds: 0,
  lumenStreak: 0,
  umbraStreak: 0,
  phase: 'MENU',
  winnerId: null,
  isKO: false,
  tickerOffset: 0,
};

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

// =========================================================================
// SCULPTED FELINE GEOMETRY BUILDERS (MATCHING HERO RIG FIDELITY)
// =========================================================================
function makeLatheLimb(topR: number, midR: number, botR: number, len: number, segs = 14): THREE.LatheGeometry {
  const h = len * 0.5;
  const pts = [
    new THREE.Vector2(0.004, -h),
    new THREE.Vector2(botR, -h * 0.86),
    new THREE.Vector2(midR * 0.94, -h * 0.2),
    new THREE.Vector2(midR * 1.12, h * 0.34),
    new THREE.Vector2(topR, h * 0.88),
    new THREE.Vector2(0.004, h),
  ];
  const geo = new THREE.LatheGeometry(pts, segs);
  geo.computeVertexNormals();
  return geo;
}

function makeSculptedTorso(
  hipR: number,
  waistR: number,
  chestR: number,
  height: number,
  depthScale = 0.68,
): THREE.LatheGeometry {
  const h = height * 0.5;
  const pts = [
    new THREE.Vector2(0.006, -h),
    new THREE.Vector2(hipR, -h * 0.88),
    new THREE.Vector2(waistR, -h * 0.22),
    new THREE.Vector2(chestR, h * 0.45),
    new THREE.Vector2(chestR * 0.9, h * 0.82),
    new THREE.Vector2(chestR * 0.48, h * 0.98),
    new THREE.Vector2(0.006, h),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.scale(1.0, 1.0, depthScale);
  geo.computeVertexNormals();
  return geo;
}

function makeFelineEar(w: number, h: number, depth = 0.024): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-w, 0);
  shape.bezierCurveTo(-w * 0.92, h * 0.46, -w * 0.4, h * 0.9, 0, h);
  shape.bezierCurveTo(w * 0.4, h * 0.9, w * 0.92, h * 0.46, w, 0);
  shape.bezierCurveTo(w * 0.35, -0.015, -w * 0.35, -0.015, -w, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.36,
    bevelSize: depth * 0.32,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function makeFelineNose(scale = 1): THREE.ExtrudeGeometry {
  const s = scale;
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.022 * s);
  shape.bezierCurveTo(0.015 * s, -0.016 * s, 0.032 * s, 0.005 * s, 0.028 * s, 0.018 * s);
  shape.bezierCurveTo(0.016 * s, 0.022 * s, 0.006 * s, 0.018 * s, 0, 0.014 * s);
  shape.bezierCurveTo(-0.006 * s, 0.018 * s, -0.016 * s, 0.022 * s, -0.028 * s, 0.018 * s);
  shape.bezierCurveTo(-0.032 * s, 0.005 * s, -0.015 * s, -0.016 * s, 0, -0.022 * s);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.015 * s,
    bevelEnabled: true,
    bevelThickness: 0.005 * s,
    bevelSize: 0.004 * s,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function makeAlmondEye(scale = 1): THREE.ExtrudeGeometry {
  const s = scale;
  const shape = new THREE.Shape();
  shape.moveTo(-0.042 * s, -0.004 * s);
  shape.bezierCurveTo(-0.018 * s, 0.024 * s, 0.018 * s, 0.024 * s, 0.044 * s, 0.009 * s);
  shape.bezierCurveTo(0.02 * s, -0.018 * s, -0.018 * s, -0.018 * s, -0.042 * s, -0.004 * s);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.01 * s,
    bevelEnabled: true,
    bevelThickness: 0.003 * s,
    bevelSize: 0.003 * s,
    bevelSegments: 1,
    curveSegments: 8,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

export function createFelisPrimeArena(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  enableShadows: boolean,
): ArenaEnvironment {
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

  const arenaGroup = new THREE.Group();
  scene.add(arenaGroup);

  // Monumental Exterior Arena, Night Skyline, Cars, Ticket Booths & Spectator Queues (shown during 28s Event Trailer)
  const exterior = createArenaExterior(scene, textures, enableShadows);

  // Deep architectural cyber-stadium indigo sky & lighter horizon depth fog
  scene.background = new THREE.Color(0x101933);
  scene.fog = new THREE.FogExp2(0x131e3b, 0.0112);

  // Calibrated 3-point studio + stadium warm fill + dual-neon rim lighting
  const hemiLight = new THREE.HemisphereLight(0xa8ccf8, 0x26314c, 0.94);
  arenaGroup.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.48);
  keyLight.position.set(4, 14, 10);
  if (enableShadows) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 32;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  arenaGroup.add(keyLight);

  // Warm overhead fill to separate spectator faces, seats & stadium walls cleanly
  const stadiumWarmFill = new THREE.DirectionalLight(0xffedd5, 0.48);
  stadiumWarmFill.position.set(-7, 11, 9);
  arenaGroup.add(stadiumWarmFill);

  // Left cyan & right crimson rim lights
  const cyanRimLight = new THREE.DirectionalLight(0x38bdf8, 0.96);
  cyanRimLight.position.set(-10, 6, -6);
  arenaGroup.add(cyanRimLight);

  const crimsonRimLight = new THREE.DirectionalLight(0xef4444, 0.96);
  crimsonRimLight.position.set(10, 6, -6);
  arenaGroup.add(crimsonRimLight);

  const playerPointLight = new THREE.PointLight(0x38bdf8, 0.72, 8.8, 2);
  playerPointLight.position.set(-2.5, 2.2, 1.2);
  arenaGroup.add(playerPointLight);

  const opponentPointLight = new THREE.PointLight(0xef4444, 0.72, 8.8, 2);
  opponentPointLight.position.set(2.5, 2.2, 1.2);
  arenaGroup.add(opponentPointLight);

  // =========================================================================
  // REALISTIC CANVAS BOXING/MMA MAT DECK, APRON SKIRT & RING STEPS
  // =========================================================================
  const deckGeo = trackGeo(new THREE.CylinderGeometry(9.6, 9.75, 0.42, 8));
  const deckMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.arenaFloor,
      roughnessMap: textures.arenaRoughness,
      metalness: 0.14,
      roughness: 0.74,
      clearcoat: 0.14,
      clearcoatRoughness: 0.48,
    }),
  );
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.y = -0.21;
  deck.receiveShadow = enableShadows;
  arenaGroup.add(deck);

  // Outer padded canvas apron skirt below the mat
  const apronGeo = trackGeo(new THREE.CylinderGeometry(9.82, 10.35, 1.05, 8, 1, true));
  const apronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.ringApron,
      roughness: 0.78,
      metalness: 0.2,
      side: THREE.DoubleSide,
    }),
  );
  const apron = new THREE.Mesh(apronGeo, apronMat);
  apron.position.y = -0.74;
  arenaGroup.add(apron);

  // Outer padded octagon safety rim
  const rimGeo = trackGeo(new THREE.TorusGeometry(9.72, 0.16, 10, 8));
  const rimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      metalness: 0.55,
      roughness: 0.42,
    }),
  );
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.rotation.z = Math.PI / 8;
  rimMesh.position.y = 0.01;
  arenaGroup.add(rimMesh);

  // Steel Corner Ring Stairs (left & right outer flanks)
  const stepMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.32 }),
  );
  const stepPlateGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.14, 0.65));
  [-1, 1].forEach((side) => {
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(stepPlateGeo, stepMat);
      step.position.set(side * (9.85 + s * 0.42), -0.18 - s * 0.28, 1.45);
      step.rotation.y = side * 0.22;
      arenaGroup.add(step);
    }
  });

  // =========================================================================
  // 8 CORNER STEEL POSTS, PADDED TURNBUCKLES, 4 REALISTIC ROPES & TRUSS RIG
  // =========================================================================
  const ringRadius = 9.55;
  const postMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2533,
      metalness: 0.86,
      roughness: 0.26,
    }),
  );
  const cyanPadMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.52, metalness: 0.15 }),
  );
  const crimsonPadMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.52, metalness: 0.15 }),
  );
  const neutralPadMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.2 }),
  );
  const cyanNeonMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 }),
  );
  const crimsonNeonMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.88 }),
  );
  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.72, roughness: 0.3 }),
  );
  const ropeWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.65, metalness: 0.18 }),
  );
  const ropeCyanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.45,
      metalness: 0.3,
    }),
  );
  const ropeCrimsonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.35,
      roughness: 0.45,
      metalness: 0.3,
    }),
  );
  const cableMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.3 }),
  );
  const cageMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.cageFence,
      transparent: true,
      opacity: 0.34,
      alphaTest: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  const postGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.145, 1.82, 10));
  const turnbuckleGeo = trackGeo(new THREE.CylinderGeometry(0.175, 0.175, 1.18, 10));
  const postCapGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10));
  const clampGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.08, 0.14));
  const postPoints: THREE.Vector3[] = [];

  for (let i = 0; i < 8; i++) {
    const ang = (Math.PI / 4) * i + Math.PI / 8;
    const px = Math.cos(ang) * ringRadius;
    const pz = Math.sin(ang) * ringRadius;
    postPoints.push(new THREE.Vector3(px, 0, pz));

    // Leave front camera corridor unobstructed
    if (pz > 6.5) continue;

    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(px, 0.91, pz);
    arenaGroup.add(post);

    const padMat = px < -2.2 ? cyanPadMat : px > 2.2 ? crimsonPadMat : neutralPadMat;
    const pad = new THREE.Mesh(turnbuckleGeo, padMat);
    pad.position.set(px, 0.96, pz);
    arenaGroup.add(pad);

    const isLeft = px < 0;
    const cap = new THREE.Mesh(postCapGeo, isLeft ? cyanNeonMat : crimsonNeonMat);
    cap.position.set(px, 1.84, pz);
    arenaGroup.add(cap);
  }

  const ropeHeights = [0.42, 0.78, 1.14, 1.52];
  for (let i = 0; i < 8; i++) {
    const a = postPoints[i];
    const b = postPoints[(i + 1) % 8];
    if (a.z > 6.5 && b.z > 6.5) continue;

    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const isLeftSide = mid.x < -1.5;
    const isRightSide = mid.x > 1.5;
    const normDir = dir.clone().normalize();
    const angleY = Math.atan2(dir.x, dir.z);

    const fenceHeight = 1.48;
    const fenceGeo = trackGeo(new THREE.PlaneGeometry(len, fenceHeight));
    const fenceMesh = new THREE.Mesh(fenceGeo, cageMat);
    fenceMesh.position.set(mid.x * 1.015, fenceHeight * 0.5 + 0.08, mid.z * 1.015);
    fenceMesh.rotation.y = angleY + Math.PI / 2;
    arenaGroup.add(fenceMesh);

    const quat = new THREE.Quaternion().setFromUnitVectors(_axisY, normDir);

    ropeHeights.forEach((ry, rIdx) => {
      const rRadius = rIdx === 3 ? 0.036 : 0.028;
      const rGeo = trackGeo(new THREE.CylinderGeometry(rRadius, rRadius, len, 8));
      const rMat =
        rIdx === 3
          ? isLeftSide
            ? ropeCyanMat
            : isRightSide
              ? ropeCrimsonMat
              : ropeWhiteMat
          : rIdx === 0
            ? cableMat
            : ropeWhiteMat;
      const rope = new THREE.Mesh(rGeo, rMat);
      rope.position.set(mid.x, ry, mid.z);
      rope.quaternion.copy(quat);
      arenaGroup.add(rope);
    });

    [0.06, 0.94].forEach((t) => {
      const cx = THREE.MathUtils.lerp(a.x, b.x, t);
      const cz = THREE.MathUtils.lerp(a.z, b.z, t);
      [0.78, 1.14, 1.52].forEach((ry) => {
        const clamp = new THREE.Mesh(clampGeo, cableMat);
        clamp.position.set(cx, ry, cz);
        clamp.rotation.y = angleY;
        arenaGroup.add(clamp);
      });
    });
  }

  // Overhead Arena Lighting Truss Ring (full 360° stadium canopy)
  const trussGeo = trackGeo(new THREE.TorusGeometry(8.8, 0.12, 8, 8));
  const trussMesh = new THREE.Mesh(trussGeo, postMat);
  trussMesh.rotation.x = Math.PI / 2;
  trussMesh.rotation.z = Math.PI / 8;
  trussMesh.position.y = 8.4;
  arenaGroup.add(trussMesh);

  const spotFixtureGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.35, 8));
  const spotEmissiveMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.9 }),
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const fx = Math.cos(a) * 8.6;
    const fz = Math.sin(a) * 8.6;
    const fix = new THREE.Mesh(spotFixtureGeo, spotEmissiveMat);
    fix.position.set(fx, 8.18, fz);
    fix.lookAt(0, 0, 0);
    fix.rotateX(Math.PI / 2);
    arenaGroup.add(fix);
  }

  // =========================================================================
  // HERO-QUALITY SCULPTED CYBER-CAT REFEREE (ARTICULATED ELBOWS, KNEES & MUZZLE)
  // =========================================================================
  const refShirtMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.refereeTorso,
      roughness: 0.56,
      metalness: 0.12,
      clearcoat: 0.18,
    }),
  );
  const refDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.52, metalness: 0.32 }),
  );
  const refGloveMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42, metalness: 0.15 }),
  );
  const refFurMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbac6d6,
      map: textures.citizenFur,
      roughness: 0.72,
      metalness: 0.08,
    }),
  );
  const refEarInnerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4a8b8, roughness: 0.78 }),
  );
  const refNoseMat = trackMat(
    new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.35, clearcoat: 0.5 }),
  );
  const refVisorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.85,
      roughness: 0.18,
      metalness: 0.3,
    }),
  );
  const refSocketMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x050811, roughness: 0.7 }),
  );
  const refSilverMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.22 }),
  );

  function buildReferee(): RefereeRig {
    const root = new THREE.Group();
    root.position.set(0, 0, -3.4);

    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 1.04, 0);
    root.add(torsoGroup);

    // Sculpted athletic referee V-torso with naturally sloped trapezius/collarbone shoulders
    const refTorsoGeo = trackGeo(makeSculptedTorso(0.165, 0.185, 0.242, 0.58, 0.66));
    const torso = new THREE.Mesh(refTorsoGeo, refShirtMat);
    torso.castShadow = enableShadows;
    torsoGroup.add(torso);

    // Belt + Official Gold Buckle + Hanging Cyber Whistle
    const beltGeo = trackGeo(new THREE.TorusGeometry(0.175, 0.026, 10, 20));
    const belt = new THREE.Mesh(beltGeo, refDarkMat);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.0, 0.72, 1);
    belt.position.y = -0.25;
    torsoGroup.add(belt);

    const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.068, 0.04)), goldTrimMat);
    buckle.position.set(0, -0.25, 0.13);
    torsoGroup.add(buckle);

    const lanyard = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.008, 6, 16)), refDarkMat);
    lanyard.position.set(0, 0.19, 0.08);
    lanyard.rotation.x = 0.72;
    torsoGroup.add(lanyard);

    const whistle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.065, 10)), refSilverMat);
    whistle.position.set(0, 0.05, 0.178);
    whistle.rotation.z = 0.45;
    torsoGroup.add(whistle);

    // Sculpted Bull-Neck
    const neckMesh = new THREE.Mesh(trackGeo(makeLatheLimb(0.092, 0.105, 0.115, 0.18, 14)), refFurMat);
    neckMesh.position.set(0, 0.31, 0.015);
    torsoGroup.add(neckMesh);

    // Sculpted Feline Head (Cranium + Cheek Ruffs + Muzzle + Nose + Glowing Almond Visor + Ears)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.48, 0.035);
    torsoGroup.add(headGroup);

    const cranium = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.17, 20, 16)), refFurMat);
    cranium.scale.set(1.02, 0.94, 1.1);
    cranium.castShadow = enableShadows;
    headGroup.add(cranium);

    const earOuterGeo = trackGeo(makeFelineEar(0.08, 0.15, 0.028));
    const earInnerGeo = trackGeo(makeFelineEar(0.046, 0.098, 0.012));
    const browGeo = trackGeo(new THREE.CapsuleGeometry(0.018, 0.066, 4, 8));
    const cheekRuffGeo = trackGeo(new THREE.SphereGeometry(0.068, 12, 10));
    const whiskerPadGeo = trackGeo(new THREE.SphereGeometry(0.045, 12, 10));

    ([-1, 1] as const).forEach((s) => {
      const ear = new THREE.Mesh(earOuterGeo, refDarkMat);
      ear.position.set(s * 0.102, 0.185, -0.01);
      ear.rotation.z = -s * 0.2;
      ear.rotation.y = s * 0.18;
      headGroup.add(ear);

      const innerEar = new THREE.Mesh(earInnerGeo, refEarInnerMat);
      innerEar.position.set(s * 0.102, 0.175, 0.014);
      innerEar.rotation.z = -s * 0.2;
      innerEar.rotation.y = s * 0.18;
      headGroup.add(innerEar);

      const cheekRuff = new THREE.Mesh(cheekRuffGeo, refFurMat);
      cheekRuff.position.set(s * 0.135, -0.03, 0.035);
      cheekRuff.scale.set(0.95, 0.72, 0.85);
      headGroup.add(cheekRuff);

      const whiskerPad = new THREE.Mesh(whiskerPadGeo, refFurMat);
      whiskerPad.position.set(s * 0.042, -0.042, 0.165);
      whiskerPad.scale.set(1.12, 0.78, 0.9);
      headGroup.add(whiskerPad);

      const brow = new THREE.Mesh(browGeo, refDarkMat);
      brow.position.set(s * 0.065, 0.065, 0.156);
      brow.rotation.z = s * 1.24;
      brow.rotation.y = s * 0.3;
      headGroup.add(brow);
    });

    const muzzleBridge = new THREE.Mesh(trackGeo(makeLatheLimb(0.032, 0.038, 0.03, 0.11, 12)), refFurMat);
    muzzleBridge.position.set(0, 0.008, 0.176);
    muzzleBridge.rotation.x = 0.58;
    headGroup.add(muzzleBridge);

    const noseMesh = new THREE.Mesh(trackGeo(makeFelineNose(1.25)), refNoseMat);
    noseMesh.position.set(0, -0.02, 0.215);
    noseMesh.rotation.x = 0.18;
    headGroup.add(noseMesh);

    const chinMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 12, 10)), refFurMat);
    chinMesh.position.set(0, -0.088, 0.145);
    chinMesh.scale.set(1.15, 0.65, 0.92);
    headGroup.add(chinMesh);

    // Glowing Referee Tactical Cyber-Visor + Dark Eye Frame
    const visorFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.064, 0.036)), refSocketMat);
    visorFrame.position.set(0, 0.032, 0.168);
    headGroup.add(visorFrame);

    const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.215, 0.042, 0.042)), refVisorMat);
    visor.position.set(0, 0.032, 0.173);
    headGroup.add(visor);

    // Natural anatomical trapezius-to-deltoid slope & relaxed elbow/forearm geometry
    const trapSlopeGeo = trackGeo(makeLatheLimb(0.042, 0.062, 0.064, 0.14, 12));
    const deltoidSlopeGeo = trackGeo(makeLatheLimb(0.056, 0.068, 0.054, 0.15, 14));
    const upperArmGeo = trackGeo(makeLatheLimb(0.058, 0.056, 0.048, 0.23, 14));
    const forearmGeo = trackGeo(makeLatheLimb(0.05, 0.055, 0.042, 0.23, 14));
    const cuffGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.044, 0.055, 12));
    const gloveGeo = trackGeo(new THREE.SphereGeometry(0.068, 14, 12));

    const makeArm = (side: number) => {
      // Smooth collarbone/trapezius bridge on torso
      const trap = new THREE.Mesh(trapSlopeGeo, refShirtMat);
      trap.position.set(side * 0.145, 0.228, -0.008);
      trap.rotation.z = side * 0.98;
      torsoGroup.add(trap);

      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.218, 0.194, -0.008);

      // Sloped deltoid cap blending naturally down into sleeve (no boxy sphere bulge)
      const shoulder = new THREE.Mesh(deltoidSlopeGeo, refShirtMat);
      shoulder.position.set(-side * 0.012, -0.035, 0);
      shoulder.rotation.z = side * 0.24;
      shoulder.scale.set(0.95, 1.0, 0.92);
      armPivot.add(shoulder);

      const upperArm = new THREE.Mesh(upperArmGeo, refShirtMat);
      upperArm.position.y = -0.115;
      upperArm.castShadow = enableShadows;
      armPivot.add(upperArm);

      const elbowPivot = new THREE.Group();
      elbowPivot.position.set(0, -0.23, 0);
      armPivot.add(elbowPivot);

      const elbowCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 10, 8)), refFurMat);
      elbowPivot.add(elbowCap);

      const forearm = new THREE.Mesh(forearmGeo, refFurMat);
      forearm.position.y = -0.115;
      forearm.castShadow = enableShadows;
      elbowPivot.add(forearm);

      const cuff = new THREE.Mesh(cuffGeo, refDarkMat);
      cuff.position.y = -0.21;
      elbowPivot.add(cuff);

      const glove = new THREE.Mesh(gloveGeo, refGloveMat);
      glove.position.y = -0.27;
      glove.scale.set(0.92, 1.12, 1.04);
      elbowPivot.add(glove);

      torsoGroup.add(armPivot);
      return { armPivot, elbowPivot };
    };
    const leftArmData = makeArm(-1);
    const rightArmData = makeArm(1);

    // Articulated Legs (Hip -> Sculpted Thigh -> Knee -> Shin -> Boxing Ring Boot)
    const thighGeo = trackGeo(makeLatheLimb(0.095, 0.09, 0.072, 0.34, 14));
    const shinGeo = trackGeo(makeLatheLimb(0.072, 0.078, 0.054, 0.34, 14));
    const bootGeo = trackGeo(new THREE.CapsuleGeometry(0.058, 0.11, 6, 12));

    const makeLeg = (side: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.125, 0.72, 0);

      const thigh = new THREE.Mesh(thighGeo, refDarkMat);
      thigh.position.y = -0.17;
      thigh.castShadow = enableShadows;
      legPivot.add(thigh);

      const kneePivot = new THREE.Group();
      kneePivot.position.set(0, -0.34, 0);
      legPivot.add(kneePivot);

      const shin = new THREE.Mesh(shinGeo, refDarkMat);
      shin.position.y = -0.17;
      shin.castShadow = enableShadows;
      kneePivot.add(shin);

      const boot = new THREE.Mesh(bootGeo, refDarkMat);
      boot.position.set(0, -0.35, 0.045);
      boot.rotation.x = Math.PI / 2;
      boot.scale.set(1.05, 1.0, 0.85);
      kneePivot.add(boot);

      root.add(legPivot);
      return { legPivot, kneePivot };
    };
    const leftLegData = makeLeg(-1);
    const rightLegData = makeLeg(1);

    // 3-Segment Articulated Feline Referee Tail
    const tailBase = new THREE.Group();
    tailBase.position.set(0, -0.22, -0.16);
    tailBase.rotation.x = -0.65;
    torsoGroup.add(tailBase);

    const tSeg1Geo = trackGeo(makeLatheLimb(0.036, 0.034, 0.028, 0.24, 10));
    const tSeg1 = new THREE.Mesh(tSeg1Geo, refFurMat);
    tSeg1.position.y = -0.11;
    tailBase.add(tSeg1);

    const tailMid = new THREE.Group();
    tailMid.position.y = -0.22;
    tailMid.rotation.x = 0.42;
    tailBase.add(tailMid);

    const tSeg2Geo = trackGeo(makeLatheLimb(0.028, 0.026, 0.021, 0.22, 10));
    const tSeg2 = new THREE.Mesh(tSeg2Geo, refShirtMat);
    tSeg2.position.y = -0.1;
    tailMid.add(tSeg2);

    const tailTip = new THREE.Group();
    tailTip.position.y = -0.2;
    tailTip.rotation.x = 0.35;
    tailMid.add(tailTip);

    const tSeg3Geo = trackGeo(makeLatheLimb(0.021, 0.018, 0.008, 0.2, 10));
    const tSeg3 = new THREE.Mesh(tSeg3Geo, refDarkMat);
    tSeg3.position.y = -0.09;
    tailTip.add(tSeg3);

    arenaGroup.add(root);
    return {
      root,
      torsoGroup,
      headGroup,
      leftArm: leftArmData.armPivot,
      rightArm: rightArmData.armPivot,
      leftElbow: leftArmData.elbowPivot,
      rightElbow: rightArmData.elbowPivot,
      leftLeg: leftLegData.legPivot,
      rightLeg: rightLegData.legPivot,
      leftKnee: leftLegData.kneePivot,
      rightKnee: rightLegData.kneePivot,
      tailBase,
      tailMid,
      tailTip,
      curX: 0,
      curZ: -3.4,
      curYaw: 0,
    };
  }

  const referee = buildReferee();

  // =========================================================================
  // GLAMOROUS CYBER-CAT RING GIRL WITH NEON ROUND PLACARD & SPOTLIGHT
  // =========================================================================
  const rgFurMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      map: textures.citizenFur,
      roughness: 0.62,
      metalness: 0.05,
    }),
  );
  const rgSuitMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xbe185d,
      emissive: 0x4c0519,
      emissiveIntensity: 0.35,
      metalness: 0.38,
      roughness: 0.3,
      clearcoat: 0.65,
    }),
  );
  const rgGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0x92400e,
      emissiveIntensity: 0.25,
      metalness: 0.85,
      roughness: 0.22,
    }),
  );
  const rgBootMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e1b4b,
      metalness: 0.55,
      roughness: 0.24,
      clearcoat: 0.75,
    }),
  );
  const rgHairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x581c87,
      emissiveIntensity: 0.22,
      roughness: 0.48,
      metalness: 0.18,
    }),
  );
  const rgEyeMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x34d399 }),
  );
  const rgPupilMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x020617 }),
  );
  const rgPinkNoseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.38 }),
  );
  const rgWhiskerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }),
  );
  const rgPlacardMat = trackMat(
    new THREE.MeshBasicMaterial({ map: textures.roundPlacard }),
  );
  const rgPlacardFrameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.5,
      metalness: 0.82,
      roughness: 0.2,
    }),
  );

  let lastPlacardRound = 1;
  const setPlacardRound = (roundNumber: number) => {
    const cleanRound = Math.max(1, Math.round(roundNumber));
    if (cleanRound !== lastPlacardRound) {
      lastPlacardRound = cleanRound;
      updateRoundPlacardTexture(textures.roundPlacard, cleanRound);
    }
  };

  function buildRingGirl(): RingGirlRig {
    const root = new THREE.Group();
    root.position.set(8.9, -0.35, -6.0);

    const hipsGroup = new THREE.Group();
    hipsGroup.position.set(0, 0.84, 0);
    root.add(hipsGroup);

    const pelvis = new THREE.Mesh(
      trackGeo(makeSculptedTorso(0.145, 0.125, 0.155, 0.2, 0.72)),
      rgSuitMat,
    );
    hipsGroup.add(pelvis);

    const skirt = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.215, 0.17, 18, 1, true)),
      rgSuitMat,
    );
    skirt.position.y = -0.05;
    hipsGroup.add(skirt);

    const belt = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.14, 0.018, 8, 20)),
      rgGoldMat,
    );
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1, 0.72, 1);
    belt.position.y = 0.05;
    hipsGroup.add(belt);

    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.12, 0);
    hipsGroup.add(torsoGroup);

    // Graceful athletic hourglass bodice
    const bodice = new THREE.Mesh(
      trackGeo(makeSculptedTorso(0.12, 0.1, 0.168, 0.44, 0.65)),
      rgSuitMat,
    );
    bodice.position.y = 0.19;
    bodice.castShadow = enableShadows;
    torsoGroup.add(bodice);

    // Gold collarbone choker & fur upper chest
    const neck = new THREE.Mesh(
      trackGeo(makeLatheLimb(0.052, 0.058, 0.068, 0.16, 12)),
      rgFurMat,
    );
    neck.position.set(0, 0.43, 0.01);
    torsoGroup.add(neck);

    const choker = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.065, 0.011, 8, 16)),
      rgGoldMat,
    );
    choker.rotation.x = Math.PI / 2;
    choker.position.set(0, 0.39, 0.01);
    torsoGroup.add(choker);

    // Expressive Sculpted Feline Head (almond emerald eyes, lashes, slit pupils, whiskers, cat ears + tiara)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.56, 0.025);
    torsoGroup.add(headGroup);

    const cranium = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.145, 20, 16)), rgFurMat);
    cranium.scale.set(1.0, 0.96, 1.08);
    headGroup.add(cranium);

    // Sweeping cyber-cat lavender ponytail silhouette
    const hairCrown = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.148, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      rgHairMat,
    );
    hairCrown.position.set(0, 0.018, -0.018);
    hairCrown.rotation.x = -0.32;
    headGroup.add(hairCrown);

    const ponytail = new THREE.Mesh(
      trackGeo(makeLatheLimb(0.048, 0.066, 0.018, 0.38, 12)),
      rgHairMat,
    );
    ponytail.position.set(0, -0.06, -0.17);
    ponytail.rotation.x = 0.46;
    headGroup.add(ponytail);

    const rgEarOutGeo = trackGeo(makeFelineEar(0.064, 0.132, 0.02));
    const rgEarInGeo = trackGeo(makeFelineEar(0.036, 0.084, 0.01));
    const rgEyeGeo = trackGeo(makeAlmondEye(0.95));
    const rgPupilGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.032, 0.014));
    const rgCatchGeo = trackGeo(new THREE.SphereGeometry(0.007, 6, 6));
    const rgWhiskerGeo = trackGeo(new THREE.CylinderGeometry(0.0028, 0.0012, 0.09, 6));
    const rgMuzzleGeo = trackGeo(new THREE.SphereGeometry(0.038, 10, 8));

    ([-1, 1] as const).forEach((s) => {
      const ear = new THREE.Mesh(rgEarOutGeo, rgFurMat);
      ear.position.set(s * 0.09, 0.158, -0.005);
      ear.rotation.z = -s * 0.24;
      ear.rotation.y = s * 0.2;
      headGroup.add(ear);

      const earIn = new THREE.Mesh(rgEarInGeo, rgPinkNoseMat);
      earIn.position.set(s * 0.09, 0.15, 0.014);
      earIn.rotation.z = -s * 0.24;
      earIn.rotation.y = s * 0.2;
      headGroup.add(earIn);

      const eye = new THREE.Mesh(rgEyeGeo, rgEyeMat);
      eye.position.set(s * 0.058, 0.025, 0.138);
      eye.rotation.y = s * 0.3;
      eye.rotation.z = s * 0.22;
      eye.scale.set(s, 1, 1);
      headGroup.add(eye);

      const pupil = new THREE.Mesh(rgPupilGeo, rgPupilMat);
      pupil.position.set(s * 0.059, 0.025, 0.145);
      pupil.rotation.y = s * 0.3;
      headGroup.add(pupil);

      const catchlight = new THREE.Mesh(rgCatchGeo, rgWhiskerMat);
      catchlight.position.set(s * 0.068, 0.034, 0.151);
      headGroup.add(catchlight);

      const pad = new THREE.Mesh(rgMuzzleGeo, rgFurMat);
      pad.position.set(s * 0.032, -0.035, 0.138);
      pad.scale.set(1.05, 0.72, 0.85);
      headGroup.add(pad);

      for (let w = 0; w < 3; w++) {
        const whisker = new THREE.Mesh(rgWhiskerGeo, rgWhiskerMat);
        whisker.position.set(s * 0.088, -0.028 - w * 0.014, 0.142 - w * 0.008);
        whisker.rotation.z = s * (Math.PI * 0.5 + (w - 1) * 0.18);
        whisker.rotation.y = -s * 0.22;
        headGroup.add(whisker);
      }
    });

    const rgNose = new THREE.Mesh(trackGeo(makeFelineNose(0.95)), rgPinkNoseMat);
    rgNose.position.set(0, -0.018, 0.168);
    rgNose.rotation.x = 0.18;
    headGroup.add(rgNose);

    // Graceful Raised Arms Holding Neon Double-Sided Round Placard
    const rgUpperArmGeo = trackGeo(makeLatheLimb(0.044, 0.04, 0.034, 0.24, 10));
    const rgForearmGeo = trackGeo(makeLatheLimb(0.035, 0.036, 0.028, 0.23, 10));
    const rgGloveGeo = trackGeo(new THREE.SphereGeometry(0.042, 10, 8));

    const makeRgArm = (side: number) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.185, 0.34, 0);

      const upper = new THREE.Mesh(rgUpperArmGeo, rgFurMat);
      upper.position.y = -0.11;
      armPivot.add(upper);

      const forearm = new THREE.Mesh(rgForearmGeo, rgSuitMat);
      forearm.position.set(0, -0.32, 0.04);
      forearm.rotation.x = -0.4;
      armPivot.add(forearm);

      const glove = new THREE.Mesh(rgGloveGeo, rgGoldMat);
      glove.position.set(0, -0.43, 0.09);
      armPivot.add(glove);

      torsoGroup.add(armPivot);
      return armPivot;
    };
    const leftArm = makeRgArm(-1);
    const rightArm = makeRgArm(1);

    // Overhead Neon Double-Sided Round Placard
    const placardGroup = new THREE.Group();
    placardGroup.position.set(0, 0.96, 0.14);
    torsoGroup.add(placardGroup);

    const frame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.18, 0.62, 0.032)),
      rgPlacardFrameMat,
    );
    placardGroup.add(frame);

    const placardFaceGeo = trackGeo(new THREE.PlaneGeometry(1.12, 0.56));
    const frontCard = new THREE.Mesh(placardFaceGeo, rgPlacardMat);
    frontCard.position.z = 0.019;
    placardGroup.add(frontCard);

    const backCard = new THREE.Mesh(placardFaceGeo, rgPlacardMat);
    backCard.position.z = -0.019;
    backCard.rotation.y = Math.PI;
    placardGroup.add(backCard);

    // Long Athletic Legs + High Thigh Boots & Heels
    const rgThighGeo = trackGeo(makeLatheLimb(0.072, 0.064, 0.048, 0.4, 12));
    const rgShinGeo = trackGeo(makeLatheLimb(0.048, 0.05, 0.032, 0.4, 12));
    const rgHeelBootGeo = trackGeo(new THREE.CapsuleGeometry(0.036, 0.09, 6, 10));

    const makeRgLeg = (side: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.092, 0.78, 0);

      const thigh = new THREE.Mesh(rgThighGeo, rgFurMat);
      thigh.position.y = -0.2;
      thigh.castShadow = enableShadows;
      legPivot.add(thigh);

      const kneePivot = new THREE.Group();
      kneePivot.position.set(0, -0.4, 0);
      legPivot.add(kneePivot);

      const shin = new THREE.Mesh(rgShinGeo, rgBootMat);
      shin.position.y = -0.2;
      shin.castShadow = enableShadows;
      kneePivot.add(shin);

      const boot = new THREE.Mesh(rgHeelBootGeo, rgBootMat);
      boot.position.set(0, -0.39, 0.035);
      boot.rotation.x = Math.PI / 2;
      kneePivot.add(boot);

      root.add(legPivot);
      return { legPivot, kneePivot };
    };
    const leftLegData = makeRgLeg(-1);
    const rightLegData = makeRgLeg(1);

    // Graceful 3-Segment Tail
    const tailBase = new THREE.Group();
    tailBase.position.set(0, 0.02, -0.14);
    tailBase.rotation.x = -0.58;
    hipsGroup.add(tailBase);

    const t1 = new THREE.Mesh(trackGeo(makeLatheLimb(0.024, 0.022, 0.018, 0.24, 8)), rgFurMat);
    t1.position.y = -0.11;
    tailBase.add(t1);

    const tailMid = new THREE.Group();
    tailMid.position.y = -0.22;
    tailMid.rotation.x = 0.48;
    tailBase.add(tailMid);

    const t2 = new THREE.Mesh(trackGeo(makeLatheLimb(0.018, 0.016, 0.012, 0.24, 8)), rgFurMat);
    t2.position.y = -0.11;
    tailMid.add(t2);

    const tailTip = new THREE.Group();
    tailTip.position.y = -0.22;
    tailTip.rotation.x = 0.42;
    tailMid.add(tailTip);

    const t3 = new THREE.Mesh(trackGeo(makeLatheLimb(0.013, 0.012, 0.006, 0.2, 8)), rgHairMat);
    t3.position.y = -0.09;
    tailTip.add(t3);

    arenaGroup.add(root);
    return {
      root,
      hipsGroup,
      torsoGroup,
      headGroup,
      leftArm,
      rightArm,
      leftLeg: leftLegData.legPivot,
      rightLeg: rightLegData.legPivot,
      leftKnee: leftLegData.kneePivot,
      rightKnee: rightLegData.kneePivot,
      placardGroup,
      tailBase,
      tailMid,
      tailTip,
      curX: 8.9,
      curY: -0.35,
      curZ: -6.0,
      curYaw: -0.45,
    };
  }

  const ringGirl = buildRingGirl();

  // Dedicated non-shadow-casting tracking Spotlight + subtle volumetric beam cone
  const ringGirlSpotTarget = new THREE.Object3D();
  ringGirlSpotTarget.position.set(0, 0.8, 2.0);
  arenaGroup.add(ringGirlSpotTarget);

  const ringGirlSpot = new THREE.SpotLight(0xfff0d4, 0, 18, 0.36, 0.65, 1.3);
  ringGirlSpot.position.set(0, 8.2, 1.8);
  ringGirlSpot.target = ringGirlSpotTarget;
  arenaGroup.add(ringGirlSpot);

  const spotBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const spotBeamMesh = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.55, 8.4, 20, 1, true)),
    spotBeamMat,
  );
  spotBeamMesh.position.set(0, 4.2, 2.0);
  arenaGroup.add(spotBeamMesh);

  // =========================================================================
  // 360° STADIUM STANDS, CONTRASTING WALLS, ARMCHAIRS & WHISKERED CATS
  // =========================================================================
  const standMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x26324d,
      metalness: 0.25,
      roughness: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  // Full 360° stepped stadium bowl; smoothly dip front camera corridor vertices
  const standTierGeo = trackGeo(new THREE.CylinderGeometry(18.8, 11.4, 3.6, 36, 4, true));
  const standPos = standTierGeo.attributes.position;
  for (let i = 0; i < standPos.count; i++) {
    const vx = standPos.getX(i);
    const vy = standPos.getY(i);
    const vz = standPos.getZ(i);
    const rad = Math.hypot(vx, vz);
    const frontFactor = rad > 0.01 ? THREE.MathUtils.clamp((vz / rad - 0.18) / 0.82, 0, 1) : 0;
    standPos.setY(i, vy - frontFactor * 0.96);
  }
  standTierGeo.computeVertexNormals();
  const standTier = new THREE.Mesh(standTierGeo, standMat);
  standTier.position.y = 0.55;
  arenaGroup.add(standTier);

  // Architectural Acoustic Concrete Wall Enclosure (no striped pseudo-windows)
  const stadiumWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.stadiumWall,
      roughness: 0.85,
      metalness: 0.14,
      side: THREE.DoubleSide,
    }),
  );
  const stadiumWallGeo = trackGeo(new THREE.CylinderGeometry(23.2, 22.6, 11.0, 48, 2, true));
  const wallPos = stadiumWallGeo.attributes.position;
  for (let i = 0; i < wallPos.count; i++) {
    const vx = wallPos.getX(i);
    const vy = wallPos.getY(i);
    const vz = wallPos.getZ(i);
    const rad = Math.hypot(vx, vz);
    const frontFactor = rad > 0.01 ? THREE.MathUtils.clamp((vz / rad - 0.15) / 0.85, 0, 1) : 0;
    wallPos.setY(i, vy - frontFactor * 6.4);
  }
  stadiumWallGeo.computeVertexNormals();
  const stadiumWall = new THREE.Mesh(stadiumWallGeo, stadiumWallMat);
  stadiumWall.position.y = 4.6;
  arenaGroup.add(stadiumWall);

  // =========================================================================
  // REALISTIC INDOOR ARENA ARCHITECTURE: COLUMNS, VOMITORIES, VIP SKYBOXES,
  // COMMENTATOR BOOTHS, STEEL ROOF TRUSSES & HANGING SPOTLIGHTS
  // =========================================================================
  const concreteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1c2538, roughness: 0.88, metalness: 0.12 }),
  );
  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.36, metalness: 0.82 }),
  );
  const brushedBrassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x92713a, roughness: 0.34, metalness: 0.78 }),
  );
  const tunnelVoidMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x04070d, roughness: 0.95, metalness: 0.05 }),
  );
  const tunnelLampMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.8 }),
  );
  const vipGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.vipGlass,
      roughness: 0.18,
      metalness: 0.35,
      clearcoat: 0.8,
      emissive: 0x3b2a1a,
      emissiveIntensity: 0.55,
    }),
  );
  const pennantMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.bannerPennant,
      roughness: 0.7,
      metalness: 0.1,
      side: THREE.DoubleSide,
    }),
  );

  // 16 Reinforced Concrete + Steel Columns around upper stadium bowl
  const colGeo = trackGeo(new THREE.BoxGeometry(0.95, 10.6, 1.1));
  const colPlinthGeo = trackGeo(new THREE.BoxGeometry(1.3, 1.1, 1.45));
  const colCapGeo = trackGeo(new THREE.BoxGeometry(1.4, 0.55, 1.55));
  const colCount = 16;
  for (let i = 0; i < colCount; i++) {
    const ang = -Math.PI + (i / colCount) * Math.PI * 2;
    const sinA = Math.sin(ang);
    if (sinA > 0.34) continue; // preserve front camera view corridor

    const rx = Math.cos(ang) * 21.4;
    const rz = sinA * 21.4;
    const yaw = Math.atan2(-rx, -rz);

    const col = new THREE.Mesh(colGeo, concreteMat);
    col.position.set(rx, 4.5, rz);
    col.rotation.y = yaw;
    arenaGroup.add(col);

    const plinth = new THREE.Mesh(colPlinthGeo, darkSteelMat);
    plinth.position.set(rx, 0.1, rz);
    plinth.rotation.y = yaw;
    arenaGroup.add(plinth);

    const cap = new THREE.Mesh(colCapGeo, darkSteelMat);
    cap.position.set(rx, 9.6, rz);
    cap.rotation.y = yaw;
    arenaGroup.add(cap);
  }

  // 6 Recessed Concrete Vomitory Entry Tunnels (Prokhody vykhoda) in upper stands
  const vomPortalGeo = trackGeo(new THREE.BoxGeometry(2.35, 2.35, 1.9));
  const vomFrameGeo = trackGeo(new THREE.BoxGeometry(2.75, 0.28, 2.15));
  const vomWallGeo = trackGeo(new THREE.BoxGeometry(0.28, 2.35, 2.0));
  const vomLampGeo = trackGeo(new THREE.BoxGeometry(1.6, 0.12, 0.16));
  const vomAngles = [-2.65, -2.05, -1.08, -0.46, 0.16, 2.98];
  vomAngles.forEach((ang) => {
    const vx = Math.cos(ang) * 18.6;
    const vz = Math.sin(ang) * 18.6;
    const yaw = Math.atan2(-vx, -vz);

    const portal = new THREE.Mesh(vomPortalGeo, tunnelVoidMat);
    portal.position.set(vx, 2.65, vz);
    portal.rotation.y = yaw;
    arenaGroup.add(portal);

    const lintel = new THREE.Mesh(vomFrameGeo, concreteMat);
    lintel.position.set(vx, 3.88, vz);
    lintel.rotation.y = yaw;
    arenaGroup.add(lintel);

    [-1, 1].forEach((side) => {
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const wMesh = new THREE.Mesh(vomWallGeo, concreteMat);
      wMesh.position.set(vx + cosY * side * 1.25, 2.65, vz - sinY * side * 1.25);
      wMesh.rotation.y = yaw;
      arenaGroup.add(wMesh);
    });

    const lamp = new THREE.Mesh(vomLampGeo, tunnelLampMat);
    lamp.position.set(vx * 0.955, 3.65, vz * 0.955);
    lamp.rotation.y = yaw;
    arenaGroup.add(lamp);
  });

  // VIP Skyboxes, Glass-Fronted Balconies & Centered Commentator Broadcast Booths
  const balconySlabGeo = trackGeo(new THREE.BoxGeometry(4.9, 0.34, 2.2));
  const balconyGlassGeo = trackGeo(new THREE.PlaneGeometry(4.6, 2.15));
  const balconyRailGeo = trackGeo(new THREE.BoxGeometry(4.85, 0.08, 0.09));
  const skyboxCount = 9;
  for (let i = 0; i < skyboxCount; i++) {
    const ang = -Math.PI * 0.92 + (i / (skyboxCount - 1)) * Math.PI * 0.84;
    const bx = Math.cos(ang) * 19.8;
    const bz = Math.sin(ang) * 19.8;
    const yaw = Math.atan2(-bx, -bz);

    // Lower balcony deck overhanging the upper seating bowl
    const deckSlab = new THREE.Mesh(balconySlabGeo, concreteMat);
    deckSlab.position.set(bx, 4.45, bz);
    deckSlab.rotation.y = yaw;
    arenaGroup.add(deckSlab);

    const roofSlab = new THREE.Mesh(balconySlabGeo, darkSteelMat);
    roofSlab.position.set(bx, 6.85, bz);
    roofSlab.rotation.y = yaw;
    arenaGroup.add(roofSlab);

    // Brass-top glass balcony railing
    const rail = new THREE.Mesh(balconyRailGeo, brushedBrassMat);
    rail.position.set(bx * 0.945, 5.05, bz * 0.945);
    rail.rotation.y = yaw;
    arenaGroup.add(rail);

    // Interior VIP / Commentator Booth Glass Window
    const glass = new THREE.Mesh(balconyGlassGeo, vipGlassMat);
    glass.position.set(bx * 0.98, 5.65, bz * 0.98);
    glass.rotation.y = yaw;
    arenaGroup.add(glass);
  }

  // Upper Arena Steel Truss Roof Canopy, Radial Rafters, Pennants & Overhead Spotlights
  const outerTrussGeo = trackGeo(new THREE.TorusGeometry(20.6, 0.24, 8, 28));
  const outerTruss = new THREE.Mesh(outerTrussGeo, darkSteelMat);
  outerTruss.rotation.x = Math.PI / 2;
  outerTruss.position.y = 9.75;
  arenaGroup.add(outerTruss);

  const midTrussGeo = trackGeo(new THREE.TorusGeometry(14.5, 0.16, 6, 24));
  const midTruss = new THREE.Mesh(midTrussGeo, darkSteelMat);
  midTruss.rotation.x = Math.PI / 2;
  midTruss.position.y = 9.15;
  arenaGroup.add(midTruss);

  const rafterGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.34, 12.2));
  const pennantGeo = trackGeo(new THREE.PlaneGeometry(1.45, 2.9));
  const rafterCount = 10;
  for (let i = 0; i < rafterCount; i++) {
    const ang = (i / rafterCount) * Math.PI * 2;
    const rx = Math.cos(ang) * 14.7;
    const rz = Math.sin(ang) * 14.7;
    const rafter = new THREE.Mesh(rafterGeo, darkSteelMat);
    rafter.position.set(rx, 9.25, rz);
    rafter.rotation.y = Math.atan2(-rx, -rz);
    rafter.rotation.x = 0.08;
    arenaGroup.add(rafter);

    // Championship ceiling banners along background & flanks
    if (Math.sin(ang) < 0.25) {
      const px = Math.cos(ang) * 15.8;
      const pz = Math.sin(ang) * 15.8;
      const pennant = new THREE.Mesh(pennantGeo, pennantMat);
      pennant.position.set(px, 7.6, pz);
      pennant.rotation.y = Math.atan2(-px, -pz);
      arenaGroup.add(pennant);
    }
  }

  // Full 360° ringside gold/slate balustrade & tier LED trim
  const benchGeo = trackGeo(new THREE.TorusGeometry(11.35, 0.16, 8, 36));
  const benchMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b486b, roughness: 0.55, metalness: 0.5 }),
  );
  const benchMesh = new THREE.Mesh(benchGeo, benchMat);
  benchMesh.rotation.x = Math.PI / 2;
  benchMesh.position.y = -0.35;
  arenaGroup.add(benchMesh);

  const tierLedMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.45 }),
  );
  const tierLedMesh = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(13.2, 0.05, 6, 40)), tierLedMat);
  tierLedMesh.rotation.x = Math.PI / 2;
  tierLedMesh.position.y = 0.28;
  arenaGroup.add(tierLedMesh);

  // Shared sculpted citizen & armchair geometries
  const cCraniumGeo = trackGeo(new THREE.SphereGeometry(0.132, 16, 12));
  const cEarOuterGeo = trackGeo(makeFelineEar(0.06, 0.115, 0.02));
  const cEarInnerGeo = trackGeo(makeFelineEar(0.036, 0.072, 0.01));
  const cNoseGeo = trackGeo(makeFelineNose(0.95));
  const cEyeGeo = trackGeo(makeAlmondEye(0.92));
  const cEyeLinerGeo = trackGeo(makeAlmondEye(1.12));
  const cPupilGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.032, 0.014));
  const cCatchlightGeo = trackGeo(new THREE.SphereGeometry(0.007, 6, 6));
  const cWhiskerGeo = trackGeo(new THREE.CylinderGeometry(0.0032, 0.0014, 0.09, 6));
  const cMuzzlePadGeo = trackGeo(new THREE.SphereGeometry(0.04, 10, 8));
  const cNeckGeo = trackGeo(makeLatheLimb(0.068, 0.076, 0.084, 0.12, 10));
  const cArmGeo = trackGeo(makeLatheLimb(0.056, 0.052, 0.04, 0.31, 12));
  const cPawGeo = trackGeo(new THREE.SphereGeometry(0.048, 10, 8));
  const cTailSeg1Geo = trackGeo(makeLatheLimb(0.026, 0.024, 0.02, 0.24, 8));
  const cTailSeg2Geo = trackGeo(makeLatheLimb(0.02, 0.018, 0.008, 0.22, 8));
  const popcornBucketGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.076, 0.2, 12));
  const popcornPuffGeo = trackGeo(new THREE.DodecahedronGeometry(0.064, 0));
  const glowBatonGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.3, 8));
  const glassesGeo = trackGeo(new THREE.TorusGeometry(0.038, 0.007, 6, 12));
  const collarScarfGeo = trackGeo(new THREE.TorusGeometry(0.128, 0.032, 8, 16));
  const scarfDrapeGeo = trackGeo(new THREE.BoxGeometry(0.072, 0.24, 0.032));
  const heroPlacardGeo = trackGeo(new THREE.PlaneGeometry(0.46, 0.23));
  const stickGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.28, 6));
  const visorBandGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.045, 0.06));
  const bowtieGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.045, 0.035));
  const capCrownGeo = trackGeo(new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const capBrimGeo = trackGeo(new THREE.BoxGeometry(0.17, 0.018, 0.13));
  const headphonesBandGeo = trackGeo(new THREE.TorusGeometry(0.142, 0.014, 6, 14, Math.PI));
  const earcupGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.036, 10));
  const beanieGeo = trackGeo(new THREE.SphereGeometry(0.134, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const bowGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.042, 0.036));
  const phoneBodyGeo = trackGeo(new THREE.BoxGeometry(0.088, 0.15, 0.016));
  const phoneScreenGeo = trackGeo(new THREE.PlaneGeometry(0.072, 0.13));

  // Plush Bucket Armchair Geometries (Seat Cushion, Tall Winged Backrest, Padded Armrests)
  const seatCushionGeo = trackGeo(new THREE.BoxGeometry(0.5, 0.14, 0.44));
  const seatBackGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.56, 0.11));
  const seatArmGeo = trackGeo(new THREE.BoxGeometry(0.075, 0.18, 0.4));

  const torsoByArchetype: Record<CitizenArchetype, THREE.BufferGeometry> = {
    hoodie_cyan: trackGeo(makeSculptedTorso(0.145, 0.15, 0.205, 0.48, 0.68)),
    bomber_crimson: trackGeo(makeSculptedTorso(0.16, 0.175, 0.23, 0.5, 0.72)),
    vip_promoter: trackGeo(makeSculptedTorso(0.15, 0.145, 0.215, 0.51, 0.68)),
    tuxedo_cat: trackGeo(makeSculptedTorso(0.135, 0.125, 0.19, 0.48, 0.65)),
    street_kitten: trackGeo(makeSculptedTorso(0.12, 0.125, 0.155, 0.41, 0.72)),
    siamese_stylist: trackGeo(makeSculptedTorso(0.13, 0.11, 0.172, 0.46, 0.64)),
    elder_veteran: trackGeo(makeSculptedTorso(0.155, 0.165, 0.195, 0.46, 0.72)),
    cyber_punk: trackGeo(makeSculptedTorso(0.14, 0.138, 0.2, 0.47, 0.66)),
  };

  const popcornBucketMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.popcornBucket,
      roughness: 0.55,
      metalness: 0.05,
    }),
  );
  const popcornCreamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85, metalness: 0.02 }),
  );
  // 10 textured coat/jacket materials (hoodie, varsity bomber, tailored suit, striped jersey)
  const civilianCoatMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, map: textures.crowdHoodie, roughness: 0.72, metalness: 0.08 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, map: textures.crowdBomber, roughness: 0.58, metalness: 0.18 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, map: textures.crowdSuit, roughness: 0.46, metalness: 0.28 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, map: textures.crowdJersey, roughness: 0.66, metalness: 0.1 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0d9488, map: textures.crowdHoodie, roughness: 0.72, metalness: 0.08 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x7e22ce, map: textures.crowdBomber, roughness: 0.58, metalness: 0.18 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, map: textures.crowdSuit, roughness: 0.46, metalness: 0.28 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, map: textures.crowdJersey, roughness: 0.66, metalness: 0.1 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, map: textures.crowdHoodie, roughness: 0.72, metalness: 0.08 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x312e81, map: textures.crowdBomber, roughness: 0.58, metalness: 0.18 })),
  ];
  // 10 distinct cat fur coats across 4 fur patterns (tabby, tuxedo, spotted, siamese)
  const civilianFurMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe6edf5, map: textures.citizenFur, roughness: 0.72 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe69a4e, map: textures.citizenFur, roughness: 0.74 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.citizenFurTuxedo, roughness: 0.72 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.citizenFurSpotted, roughness: 0.72 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.citizenFurSiamese, roughness: 0.7 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, map: textures.citizenFur, roughness: 0.72 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf1d2b6, map: textures.citizenFurSpotted, roughness: 0.74 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, map: textures.citizenFurTuxedo, roughness: 0.72 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd9b180, map: textures.citizenFur, roughness: 0.72 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, map: textures.citizenFurSiamese, roughness: 0.7 })),
  ];
  const creamMuzzleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 }));
  const cNoseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.36 }));
  const cInnerEarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf498ad, roughness: 0.75 }));
  const cEyeLinerMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x090d1a }));
  const cEyeCyanMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  const cEyeAmberMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
  const cEyeEmeraldMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x34d399 }));
  const cCatchlightMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const batonCyanMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  const batonRedMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf87171 }));
  const glassesMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.22 }),
  );
  const phoneChassisMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.32, metalness: 0.78 }),
  );
  const hatPaletteMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.65 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.62 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.65 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 })),
  ];
  const scarfCyanMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.fanScarfCyan, roughness: 0.82 }),
  );
  const scarfRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.fanScarfRed, roughness: 0.82 }),
  );
  const fanPlacardMats = textures.fanPlacards.map((tex) =>
    trackMat(new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })),
  );
  const vipChairVelvetMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.62, metalness: 0.12 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.56, metalness: 0.18 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.62, metalness: 0.12 })),
  ];
  const chairArmMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.28 }),
  );

  // 40 Detailed Front-Row Hero Citizen Cyber-Cats (Varied Cuts, Hats/Headphones, Fur Patterns & Smartphones)
  const heroCitizens: HeroCitizenRig[] = [];
  const heroCount = 40;
  const archetypes: CitizenArchetype[] = [
    'hoodie_cyan',
    'bomber_crimson',
    'vip_promoter',
    'tuxedo_cat',
    'street_kitten',
    'siamese_stylist',
    'elder_veteran',
    'cyber_punk',
  ];

  for (let i = 0; i < heroCount; i++) {
    const ang = -Math.PI + (i / heroCount) * Math.PI * 2;
    const sinA = Math.sin(ang);
    const frontDip = THREE.MathUtils.clamp((sinA - 0.18) / 0.82, 0, 1);
    const rad = 11.7 + (i % 2) * 0.48 + frontDip * 1.15;
    const arch = archetypes[i % archetypes.length];
    const scale =
      arch === 'street_kitten'
        ? 0.82
        : arch === 'elder_veteran'
          ? 0.94
          : arch === 'siamese_stylist'
            ? 0.96
            : arch === 'bomber_crimson' || arch === 'vip_promoter'
              ? 1.06
              : 1.0;

    const baseY = 0.04 + (i % 2) * 0.2 - frontDip * 0.82;
    const cx = Math.cos(ang) * rad;
    const cz = sinA * rad;
    const baseYaw = Math.atan2(-cx, -cz);

    // Anchored Plush VIP Ringside Armchair
    const chairGroup = new THREE.Group();
    chairGroup.position.set(cx, baseY, cz);
    chairGroup.rotation.y = baseYaw;
    const chairVelvetMat = vipChairVelvetMats[i % vipChairVelvetMats.length];

    const cushion = new THREE.Mesh(seatCushionGeo, chairVelvetMat);
    cushion.position.set(0, 0.09, -0.02);
    chairGroup.add(cushion);

    const backrest = new THREE.Mesh(seatBackGeo, chairVelvetMat);
    backrest.position.set(0, 0.39, -0.22);
    chairGroup.add(backrest);

    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(seatArmGeo, chairArmMetalMat);
      arm.position.set(side * 0.25, 0.22, -0.02);
      chairGroup.add(arm);
    });
    arenaGroup.add(chairGroup);

    const root = new THREE.Group();
    root.position.set(cx, baseY, cz);
    root.rotation.y = baseYaw;
    root.scale.setScalar(scale);

    const coatMat = civilianCoatMats[(i * 3 + 1) % civilianCoatMats.length];
    const furMat = civilianFurMats[(i * 5 + 2) % civilianFurMats.length];
    const isLeftSide = cx < 0;
    const teamScarfMat = isLeftSide || (i % 4 === 0 && cx <= 2) ? scarfCyanMat : scarfRedMat;

    const body = new THREE.Mesh(torsoByArchetype[arch], coatMat);
    body.position.y = 0.36;
    root.add(body);

    // Team Fan Scarf on ~48% of ringside spectators, or formal bowtie/collar
    const wearsScarf =
      arch === 'hoodie_cyan' ||
      arch === 'bomber_crimson' ||
      (arch === 'elder_veteran' && i % 2 === 0);
    if (wearsScarf) {
      const scarfCollar = new THREE.Mesh(collarScarfGeo, teamScarfMat);
      scarfCollar.rotation.x = Math.PI / 2;
      scarfCollar.position.set(0, 0.56, 0.01);
      scarfCollar.scale.set(1.06, 0.85, 1.15);
      root.add(scarfCollar);

      [-1, 1].forEach((side, idx) => {
        const drape = new THREE.Mesh(scarfDrapeGeo, teamScarfMat);
        drape.position.set(side * 0.065, 0.42 - idx * 0.02, 0.155);
        drape.rotation.z = side * 0.14;
        drape.rotation.x = -0.15;
        root.add(drape);
      });
    } else if (arch === 'tuxedo_cat' || arch === 'vip_promoter') {
      const tie = new THREE.Mesh(bowtieGeo, arch === 'vip_promoter' ? glassesMat : batonRedMat);
      tie.position.set(0, 0.54, 0.15);
      root.add(tie);
    }

    const neck = new THREE.Mesh(cNeckGeo, furMat);
    neck.position.set(0, 0.62, 0.01);
    root.add(neck);

    const head = new THREE.Group();
    head.position.set(0, 0.76, 0.02);

    const hCranium = new THREE.Mesh(cCraniumGeo, furMat);
    hCranium.scale.set(1.04, 0.94, 1.08);
    head.add(hCranium);

    const nose = new THREE.Mesh(cNoseGeo, cNoseMat);
    nose.position.set(0, -0.016, 0.149);
    nose.rotation.x = 0.15;
    head.add(nose);

    const eyeMat = isLeftSide ? cEyeCyanMat : i % 3 === 0 ? cEyeEmeraldMat : cEyeAmberMat;
    ([-1, 1] as const).forEach((side) => {
      const ear = new THREE.Mesh(cEarOuterGeo, furMat);
      ear.position.set(side * 0.082, 0.142, -0.01);
      ear.rotation.z = -side * 0.22;
      ear.rotation.y = side * 0.18;
      head.add(ear);

      const earIn = new THREE.Mesh(cEarInnerGeo, cInnerEarMat);
      earIn.position.set(side * 0.082, 0.134, 0.008);
      earIn.rotation.z = -side * 0.22;
      earIn.rotation.y = side * 0.18;
      head.add(earIn);

      const pad = new THREE.Mesh(cMuzzlePadGeo, creamMuzzleMat);
      pad.position.set(side * 0.032, -0.036, 0.12);
      pad.scale.set(1.12, 0.76, 0.92);
      head.add(pad);

      const liner = new THREE.Mesh(cEyeLinerGeo, cEyeLinerMat);
      liner.position.set(side * 0.056, 0.026, 0.121);
      liner.rotation.y = side * 0.34;
      liner.rotation.z = side * 0.18;
      liner.scale.set(side, 1, 1);
      head.add(liner);

      const eye = new THREE.Mesh(cEyeGeo, eyeMat);
      eye.position.set(side * 0.056, 0.026, 0.126);
      eye.rotation.y = side * 0.34;
      eye.rotation.z = side * 0.18;
      eye.scale.set(side, 1, 1);
      head.add(eye);

      const pupil = new THREE.Mesh(cPupilGeo, cEyeLinerMat);
      pupil.position.set(side * 0.058, 0.026, 0.132);
      pupil.rotation.y = side * 0.34;
      head.add(pupil);

      const glint = new THREE.Mesh(cCatchlightGeo, cCatchlightMat);
      glint.position.set(side * 0.065, 0.034, 0.138);
      head.add(glint);

      for (let w = 0; w < 3; w++) {
        const whisker = new THREE.Mesh(cWhiskerGeo, rgWhiskerMat);
        whisker.position.set(side * 0.086, -0.032 - w * 0.013, 0.128 - w * 0.008);
        whisker.rotation.z = side * (Math.PI * 0.5 + (w - 1) * 0.18);
        whisker.rotation.y = -side * 0.24;
        head.add(whisker);
      }
    });

    // Varied Headwear & Accessories (Glasses, Baseball Cap + Brim, Over-ear Headphones, Cyber Visor, Stylist Bow)
    const hatMat = hatPaletteMats[i % hatPaletteMats.length];
    if (arch === 'elder_veteran' || arch === 'vip_promoter') {
      [-1, 1].forEach((side) => {
        const lensRim = new THREE.Mesh(glassesGeo, glassesMat);
        lensRim.position.set(side * 0.055, 0.024, 0.138);
        lensRim.rotation.y = side * 0.26;
        head.add(lensRim);
      });
    } else if (arch === 'street_kitten' || i % 5 === 0) {
      const capDome = new THREE.Mesh(capCrownGeo, hatMat);
      capDome.position.set(0, 0.048, -0.01);
      const capBrim = new THREE.Mesh(capBrimGeo, hatMat);
      capBrim.position.set(0, 0.055, 0.118);
      capBrim.rotation.x = 0.08;
      head.add(capDome, capBrim);
    } else if (arch === 'hoodie_cyan' || i % 5 === 2) {
      const hpBand = new THREE.Mesh(headphonesBandGeo, hatMat);
      hpBand.position.set(0, 0.025, 0);
      head.add(hpBand);
      [-1, 1].forEach((side) => {
        const cup = new THREE.Mesh(earcupGeo, glassesMat);
        cup.rotation.z = Math.PI / 2;
        cup.position.set(side * 0.145, 0.01, 0);
        head.add(cup);
      });
    } else if (arch === 'cyber_punk' || arch === 'bomber_crimson') {
      const visorBand = new THREE.Mesh(visorBandGeo, isLeftSide ? batonCyanMat : batonRedMat);
      visorBand.position.set(0, 0.028, 0.124);
      head.add(visorBand);
    } else if (arch === 'siamese_stylist') {
      const bow = new THREE.Mesh(bowGeo, batonRedMat);
      bow.position.set(0.068, 0.12, 0.05);
      bow.rotation.z = 0.35;
      head.add(bow);
    }
    root.add(head);

    const shoulderOffset =
      arch === 'bomber_crimson' || arch === 'vip_promoter'
        ? 0.23
        : arch === 'siamese_stylist'
          ? 0.185
          : 0.2;
    const leftArm = new THREE.Group();
    leftArm.position.set(-shoulderOffset, 0.54, 0.02);
    const lArmMesh = new THREE.Mesh(cArmGeo, coatMat);
    lArmMesh.position.y = -0.14;
    const lPawMesh = new THREE.Mesh(cPawGeo, furMat);
    lPawMesh.position.y = -0.295;
    leftArm.add(lArmMesh, lPawMesh);

    const rightArm = new THREE.Group();
    rightArm.position.set(shoulderOffset, 0.54, 0.02);
    const rArmMesh = new THREE.Mesh(cArmGeo, coatMat);
    rArmMesh.position.y = -0.14;
    const rPawMesh = new THREE.Mesh(cPawGeo, furMat);
    rPawMesh.position.y = -0.295;
    rightArm.add(rArmMesh, rPawMesh);

    const hasPlacard = i % 4 === 1;
    const hasPhone = !hasPlacard && i % 4 === 2;
    const hasPopcorn = !hasPlacard && !hasPhone && i % 3 !== 2;
    let placardGroup: THREE.Group | null = null;
    let phoneScreenMat: THREE.MeshBasicMaterial | null = null;

    if (hasPlacard) {
      placardGroup = new THREE.Group();
      placardGroup.position.set(0, -0.34, 0.08);
      const stick = new THREE.Mesh(stickGeo, chairArmMetalMat);
      stick.position.y = 0.08;
      placardGroup.add(stick);
      const cardIdx = isLeftSide
        ? Math.floor(i / 4) % 2 === 0
          ? 0
          : 2
        : Math.floor(i / 4) % 2 === 0
          ? 1
          : 3;
      const card = new THREE.Mesh(heroPlacardGeo, fanPlacardMats[cardIdx]);
      card.position.y = 0.25;
      placardGroup.add(card);
      rightArm.add(placardGroup);
    } else if (hasPhone) {
      const phoneGroup = new THREE.Group();
      phoneGroup.position.set(0, -0.31, 0.09);
      const pBody = new THREE.Mesh(phoneBodyGeo, phoneChassisMat);
      phoneScreenMat = trackMat(
        new THREE.MeshBasicMaterial({ color: isLeftSide ? 0xbae6fd : 0xfef3c7 }),
      );
      const pScreen = new THREE.Mesh(phoneScreenGeo, phoneScreenMat);
      pScreen.position.z = -0.009;
      pScreen.rotation.y = Math.PI;
      const pBackScreen = new THREE.Mesh(phoneScreenGeo, phoneScreenMat);
      pBackScreen.position.z = 0.009;
      phoneGroup.add(pBody, pScreen, pBackScreen);
      rightArm.add(phoneGroup);
    } else if (hasPopcorn) {
      const bucket = new THREE.Mesh(popcornBucketGeo, popcornBucketMat);
      bucket.position.set(0.06, -0.26, 0.14);
      leftArm.add(bucket);

      [
        [0.03, -0.15, 0.13],
        [0.09, -0.15, 0.15],
        [0.06, -0.13, 0.11],
      ].forEach(([px, py, pz]) => {
        const puff = new THREE.Mesh(popcornPuffGeo, popcornCreamMat);
        puff.position.set(px, py, pz);
        leftArm.add(puff);
      });
    } else {
      const baton = new THREE.Mesh(glowBatonGeo, isLeftSide ? batonCyanMat : batonRedMat);
      baton.position.set(0, -0.34, 0.1);
      baton.rotation.x = 0.5;
      rightArm.add(baton);
    }

    root.add(leftArm, rightArm);

    const tail = new THREE.Group();
    tail.position.set(0, 0.2, -0.14);
    tail.rotation.x = -0.78;
    const t1 = new THREE.Mesh(cTailSeg1Geo, furMat);
    t1.position.y = -0.11;
    const t2 = new THREE.Mesh(cTailSeg2Geo, furMat);
    t2.position.set(0, -0.28, 0.07);
    t2.rotation.x = 0.55;
    tail.add(t1, t2);
    root.add(tail);

    arenaGroup.add(root);
    heroCitizens.push({
      root,
      body,
      head,
      leftArm,
      rightArm,
      tail,
      placard: placardGroup,
      phoneScreenMat,
      baseY,
      baseYaw,
      phaseOffset: i * 0.61,
      hasPopcorn,
      hasPlacard,
      hasPhone,
      archetype: arch,
    });
  }

  // =========================================================================
  // 280 FULL-360° UPPER-TIER CITIZENS: 4 CLOTHING SILHOUETTES, 4 FUR PATTERNS,
  // HEADWEAR BUCKETS (CAPS/HEADPHONES/VISORS/BEANIES) & FILMING SMARTPHONES
  // =========================================================================
  const tierCount = 280;
  const tierSeats: TierSeatData[] = [];

  const instSeatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0.15 }));
  const instSeatBaseMesh = new THREE.InstancedMesh(seatCushionGeo, instSeatMat, tierCount);
  const instSeatBackMesh = new THREE.InstancedMesh(seatBackGeo, instSeatMat, tierCount);
  const instSeatArmLMesh = new THREE.InstancedMesh(seatArmGeo, chairArmMetalMat, tierCount);
  const instSeatArmRMesh = new THREE.InstancedMesh(seatArmGeo, chairArmMetalMat, tierCount);
  instSeatBaseMesh.frustumCulled = false;
  instSeatBackMesh.frustumCulled = false;
  instSeatArmLMesh.frustumCulled = false;
  instSeatArmRMesh.frustumCulled = false;

  const instMuzzleGeo = trackGeo(new THREE.BoxGeometry(0.105, 0.048, 0.06));
  const instMuzzleMesh = new THREE.InstancedMesh(instMuzzleGeo, creamMuzzleMat, tierCount);
  instMuzzleMesh.frustumCulled = false;

  const instTierNoseGeo = trackGeo(makeFelineNose(0.88));
  const instTierNoseMesh = new THREE.InstancedMesh(instTierNoseGeo, cNoseMat, tierCount);
  instTierNoseMesh.frustumCulled = false;

  const instTierEyeGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.02, 0.018));
  const instTierEyeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const instTierLeftEyeMesh = new THREE.InstancedMesh(instTierEyeGeo, instTierEyeMat, tierCount);
  const instTierRightEyeMesh = new THREE.InstancedMesh(instTierEyeGeo, instTierEyeMat, tierCount);
  instTierLeftEyeMesh.frustumCulled = false;
  instTierRightEyeMesh.frustumCulled = false;

  const instPawGeo = trackGeo(makeLatheLimb(0.05, 0.048, 0.036, 0.25, 10));
  const instPawMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }));
  const instLeftPawMesh = new THREE.InstancedMesh(instPawGeo, instPawMat, tierCount);
  const instRightPawMesh = new THREE.InstancedMesh(instPawGeo, instPawMat, tierCount);
  instLeftPawMesh.frustumCulled = false;
  instRightPawMesh.frustumCulled = false;

  const popcornSeatIndices: number[] = [];
  const phoneSeatIndices: number[] = [];
  const scarfSeatIndices: number[] = [];
  const placardSeatGroups: number[][] = [[], [], [], []];
  const garmentSeatBuckets: number[][] = [[], [], [], []];
  const furSeatBuckets: number[][] = [[], [], [], []];
  const hatSeatBuckets: number[][] = [[], [], [], []];

  // Expanded vibrant & realistic crowd palette (jackets & cat fur base tints)
  const vibrantPalette = [
    0x38bdf8, 0xdc2626, 0x4338ca, 0x1e293b, 0x0d9488, 0x9333ea, 0xb45309, 0x475569, 0xf59e0b, 0xe11d48,
  ];
  const seatColorPalette = [0xb91c1c, 0x0f766e, 0x1d4ed8, 0xb45309];
  const furPalette = [
    0xe6edf5, 0xe69a4e, 0xf1f5f9, 0xfff7ed, 0x94a3b8, 0xf1d2b6, 0x8fa3bd, 0xebd0a8,
  ];

  for (let i = 0; i < tierCount; i++) {
    const row = i % 3;
    const seatInRow = Math.floor(i / 3);
    const seatsPerRow = Math.ceil(tierCount / 3);
    const ang = -Math.PI + (seatInRow / seatsPerRow) * Math.PI * 2 + (row % 2) * 0.032;
    const sinA = Math.sin(ang);
    const frontDip = THREE.MathUtils.clamp((sinA - 0.18) / 0.82, 0, 1);

    const rad = 13.55 + row * 1.45 + frontDip * 1.3;
    const sx = Math.cos(ang) * rad;
    const sz = sinA * rad;
    const sy = 0.68 + row * 0.64 - frontDip * 0.98;
    const yaw = Math.atan2(-sx, -sz);
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const s = 0.8 + ((i * 7) % 5) * 0.068;

    const garmentType = ((i * 3 + row) % 4) as 0 | 1 | 2 | 3;
    const furType = ((i * 5 + row) % 4) as 0 | 1 | 2 | 3;
    const hatRoll = (i * 7 + row * 2) % 10;
    const hatType: -1 | 0 | 1 | 2 | 3 =
      hatRoll < 3 ? -1 : hatRoll < 5 ? 0 : hatRoll < 7 ? 1 : hatRoll < 9 ? 2 : 3;

    const placardType =
      i % 9 === 1 && sinA < 0.25
        ? sx < 0
          ? Math.floor(i / 9) % 2 === 0
            ? 0
            : 2
          : Math.floor(i / 9) % 2 === 0
            ? 1
            : 3
        : -1;
    const hasPhone = placardType === -1 && i % 5 === 2;
    const hasPopcorn = placardType === -1 && !hasPhone && i % 3 === 0;
    const hasScarf = i % 3 !== 2;
    const scarfTeam: 'cyan' | 'red' = sx < 0 ? 'cyan' : 'red';

    garmentSeatBuckets[garmentType].push(i);
    furSeatBuckets[furType].push(i);
    if (hatType >= 0) hatSeatBuckets[hatType].push(i);
    if (hasPhone) phoneSeatIndices.push(i);
    if (hasPopcorn) popcornSeatIndices.push(i);
    if (hasScarf) scarfSeatIndices.push(i);
    if (placardType >= 0) placardSeatGroups[placardType].push(i);

    _dummy.position.set(sx - sinY * 0.03, sy + 0.05, sz - cosY * 0.03);
    _dummy.rotation.set(0, yaw, 0);
    _dummy.scale.setScalar(s * 0.92);
    _dummy.updateMatrix();
    instSeatBaseMesh.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(sx - sinY * 0.22 * s, sy + 0.34 * s, sz - cosY * 0.22 * s);
    _dummy.rotation.set(0, yaw, 0);
    _dummy.scale.setScalar(s * 0.92);
    _dummy.updateMatrix();
    instSeatBackMesh.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(sx - cosY * 0.23 * s, sy + 0.18 * s, sz + sinY * 0.23 * s);
    _dummy.rotation.set(0, yaw, 0);
    _dummy.scale.setScalar(s * 0.92);
    _dummy.updateMatrix();
    instSeatArmLMesh.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(sx + cosY * 0.23 * s, sy + 0.18 * s, sz - sinY * 0.23 * s);
    _dummy.rotation.set(0, yaw, 0);
    _dummy.scale.setScalar(s * 0.92);
    _dummy.updateMatrix();
    instSeatArmRMesh.setMatrixAt(i, _dummy.matrix);

    const seatColorHex = seatColorPalette[(row + i) % seatColorPalette.length];
    instSeatBaseMesh.setColorAt(i, _tmpColor.setHex(seatColorHex));
    instSeatBackMesh.setColorAt(i, _tmpColor.setHex(seatColorHex));

    const furHex = furType === 0 ? furPalette[(i * 3 + row) % furPalette.length] : 0xffffff;
    tierSeats.push({
      x: sx,
      y: sy,
      z: sz,
      yaw,
      scale: s,
      phase: i * 0.53,
      hasPopcorn,
      hasPhone,
      hasScarf,
      scarfTeam,
      placardType,
      garmentType,
      furType,
      hatType,
      furHex,
    });

    instLeftPawMesh.setColorAt(i, _tmpColor.setHex(furHex));
    instRightPawMesh.setColorAt(i, _tmpColor.setHex(furHex));
    _tmpColor.setHex(sx < 0 ? 0x38bdf8 : i % 3 === 0 ? 0x34d399 : 0xfbbf24);
    instTierLeftEyeMesh.setColorAt(i, _tmpColor);
    instTierRightEyeMesh.setColorAt(i, _tmpColor);
  }
  if (instSeatBaseMesh.instanceColor) instSeatBaseMesh.instanceColor.needsUpdate = true;
  if (instSeatBackMesh.instanceColor) instSeatBackMesh.instanceColor.needsUpdate = true;
  if (instLeftPawMesh.instanceColor) instLeftPawMesh.instanceColor.needsUpdate = true;
  if (instRightPawMesh.instanceColor) instRightPawMesh.instanceColor.needsUpdate = true;
  if (instTierLeftEyeMesh.instanceColor) instTierLeftEyeMesh.instanceColor.needsUpdate = true;
  if (instTierRightEyeMesh.instanceColor) instTierRightEyeMesh.instanceColor.needsUpdate = true;
  instSeatBaseMesh.instanceMatrix.needsUpdate = true;
  instSeatBackMesh.instanceMatrix.needsUpdate = true;
  instSeatArmLMesh.instanceMatrix.needsUpdate = true;
  instSeatArmRMesh.instanceMatrix.needsUpdate = true;

  // 4 Distinct Clothing Cut & Texture Instanced Buckets (Hoodie / Bomber / Suit / Jersey)
  const tierGarmentGeos = [
    trackGeo(makeSculptedTorso(0.145, 0.15, 0.20, 0.46, 0.7)),
    trackGeo(makeSculptedTorso(0.155, 0.165, 0.225, 0.47, 0.74)),
    trackGeo(makeSculptedTorso(0.135, 0.125, 0.195, 0.47, 0.65)),
    trackGeo(makeSculptedTorso(0.135, 0.14, 0.185, 0.45, 0.66)),
  ];
  const tierGarmentMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.crowdHoodie, roughness: 0.74 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.crowdBomber, roughness: 0.58, metalness: 0.16 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.crowdSuit, roughness: 0.46, metalness: 0.24 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.crowdJersey, roughness: 0.68 })),
  ];
  const instGarmentMeshes = garmentSeatBuckets.map((bucket, gType) => {
    if (bucket.length === 0) return null;
    const mesh = new THREE.InstancedMesh(tierGarmentGeos[gType], tierGarmentMats[gType], bucket.length);
    mesh.frustumCulled = false;
    for (let idx = 0; idx < bucket.length; idx++) {
      const seat = tierSeats[bucket[idx]];
      const jacketHex =
        seat.x < -4 && bucket[idx] % 5 === 0
          ? 0x38bdf8
          : seat.x > 4 && bucket[idx] % 5 === 0
            ? 0xef4444
            : vibrantPalette[(bucket[idx] * 3 + gType) % vibrantPalette.length];
      mesh.setColorAt(idx, _tmpColor.setHex(jacketHex));
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  });

  // 4 Distinct Feline Fur Pattern Buckets (Tabby / Tuxedo / Spotted / Siamese)
  const instHeadGeo = trackGeo(new THREE.SphereGeometry(0.135, 12, 10));
  instHeadGeo.scale(1.06, 0.94, 1.08);
  const instEarGeo = trackGeo(makeFelineEar(0.056, 0.108, 0.018));
  const tierFurTextures = [
    textures.citizenFur,
    textures.citizenFurTuxedo,
    textures.citizenFurSpotted,
    textures.citizenFurSiamese,
  ];
  const instFurGroupMeshes = furSeatBuckets.map((bucket, fType) => {
    if (bucket.length === 0) return null;
    const mat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: tierFurTextures[fType], roughness: 0.74 }),
    );
    const headMesh = new THREE.InstancedMesh(instHeadGeo, mat, bucket.length);
    const lEarMesh = new THREE.InstancedMesh(instEarGeo, mat, bucket.length);
    const rEarMesh = new THREE.InstancedMesh(instEarGeo, mat, bucket.length);
    headMesh.frustumCulled = false;
    lEarMesh.frustumCulled = false;
    rEarMesh.frustumCulled = false;
    for (let idx = 0; idx < bucket.length; idx++) {
      const seat = tierSeats[bucket[idx]];
      _tmpColor.setHex(seat.furHex);
      headMesh.setColorAt(idx, _tmpColor);
      lEarMesh.setColorAt(idx, _tmpColor);
      rEarMesh.setColorAt(idx, _tmpColor);
    }
    if (headMesh.instanceColor) headMesh.instanceColor.needsUpdate = true;
    if (lEarMesh.instanceColor) lEarMesh.instanceColor.needsUpdate = true;
    if (rEarMesh.instanceColor) rEarMesh.instanceColor.needsUpdate = true;
    return { headMesh, lEarMesh, rEarMesh };
  });

  // 4 Distinct Headwear Buckets (Caps, Over-ear Headphones, Cyber Visors, Beanies)
  const hatColorsHex = [0x0284c7, 0xdc2626, 0xf59e0b, 0x8b5cf6, 0x10b981, 0x334155];
  const tierHatGeos = [
    capCrownGeo,
    headphonesBandGeo,
    visorBandGeo,
    beanieGeo,
  ];
  const instHatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.2 }));
  const instVisorHatMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const instHatMeshes = hatSeatBuckets.map((bucket, hType) => {
    if (bucket.length === 0) return null;
    const mesh = new THREE.InstancedMesh(
      tierHatGeos[hType],
      hType === 2 ? instVisorHatMat : instHatMat,
      bucket.length,
    );
    mesh.frustumCulled = false;
    for (let idx = 0; idx < bucket.length; idx++) {
      const seatIdx = bucket[idx];
      const hex =
        hType === 2
          ? tierSeats[seatIdx].x < 0
            ? 0x38bdf8
            : 0xf43f5e
          : hatColorsHex[(seatIdx + hType) % hatColorsHex.length];
      mesh.setColorAt(idx, _tmpColor.setHex(hex));
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  });

  // Instanced Cap Brims paired with Caps bucket (hatType === 0)
  const instCapBrimMesh =
    hatSeatBuckets[0].length > 0
      ? new THREE.InstancedMesh(capBrimGeo, instHatMat, hatSeatBuckets[0].length)
      : null;
  if (instCapBrimMesh) {
    instCapBrimMesh.frustumCulled = false;
    for (let idx = 0; idx < hatSeatBuckets[0].length; idx++) {
      instCapBrimMesh.setColorAt(
        idx,
        _tmpColor.setHex(hatColorsHex[hatSeatBuckets[0][idx] % hatColorsHex.length]),
      );
    }
    if (instCapBrimMesh.instanceColor) instCapBrimMesh.instanceColor.needsUpdate = true;
  }

  // Instanced Filming Smartphones held aloft by spectators
  const instPhoneScreenMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
  const instPhoneMesh =
    phoneSeatIndices.length > 0
      ? new THREE.InstancedMesh(phoneBodyGeo, instPhoneScreenMat, phoneSeatIndices.length)
      : null;
  if (instPhoneMesh) {
    instPhoneMesh.frustumCulled = false;
  }

  const instPopcornMesh =
    popcornSeatIndices.length > 0
      ? new THREE.InstancedMesh(popcornBucketGeo, popcornBucketMat, popcornSeatIndices.length)
      : null;
  if (instPopcornMesh) instPopcornMesh.frustumCulled = false;

  // Instanced Team Fan Scarves across the stands
  const instScarfMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }));
  const instScarfMesh =
    scarfSeatIndices.length > 0
      ? new THREE.InstancedMesh(collarScarfGeo, instScarfMat, scarfSeatIndices.length)
      : null;
  if (instScarfMesh) {
    instScarfMesh.frustumCulled = false;
    for (let idx = 0; idx < scarfSeatIndices.length; idx++) {
      const seat = tierSeats[scarfSeatIndices[idx]];
      _tmpColor.setHex(seat.scarfTeam === 'cyan' ? 0x38bdf8 : 0xef4444);
      instScarfMesh.setColorAt(idx, _tmpColor);
    }
    if (instScarfMesh.instanceColor) instScarfMesh.instanceColor.needsUpdate = true;
  }

  // Instanced Fan Placards across the stands (4 textured types)
  const tierPlacardGeo = trackGeo(new THREE.PlaneGeometry(0.56, 0.28));
  const instPlacardMeshes = placardSeatGroups.map((group, typeIdx) => {
    if (group.length === 0) return null;
    const mesh = new THREE.InstancedMesh(
      tierPlacardGeo,
      fanPlacardMats[typeIdx],
      group.length,
    );
    mesh.frustumCulled = false;
    return mesh;
  });

  arenaGroup.add(
    instSeatBaseMesh,
    instSeatBackMesh,
    instSeatArmLMesh,
    instSeatArmRMesh,
    instMuzzleMesh,
    instTierNoseMesh,
    instTierLeftEyeMesh,
    instTierRightEyeMesh,
    instLeftPawMesh,
    instRightPawMesh,
  );
  instGarmentMeshes.forEach((m) => {
    if (m) arenaGroup.add(m);
  });
  instFurGroupMeshes.forEach((g) => {
    if (g) arenaGroup.add(g.headMesh, g.lEarMesh, g.rEarMesh);
  });
  instHatMeshes.forEach((m) => {
    if (m) arenaGroup.add(m);
  });
  if (instCapBrimMesh) arenaGroup.add(instCapBrimMesh);
  if (instPhoneMesh) arenaGroup.add(instPhoneMesh);
  if (instPopcornMesh) arenaGroup.add(instPopcornMesh);
  if (instScarfMesh) arenaGroup.add(instScarfMesh);
  instPlacardMeshes.forEach((m) => {
    if (m) arenaGroup.add(m);
  });

  // =========================================================================
  // REALISTIC ARENA JUMBOTRON SCOREBOARD + SCROLLING MARQUEE & LED BOARDS
  // =========================================================================
  const scoreboardMat = trackMat(new THREE.MeshBasicMaterial({ map: textures.scoreboard }));
  const billboardCyanMat = trackMat(new THREE.MeshBasicMaterial({ map: textures.billboardCyan }));
  const billboardCrimsonMat = trackMat(
    new THREE.MeshBasicMaterial({ map: textures.billboardCrimson }),
  );

  // Main Center Arena Jumbotron Scoreboard (suspended above rear ring / VIP booths)
  const jumbotronGroup = new THREE.Group();
  jumbotronGroup.position.set(0, 7.35, -16.8);
  const jumbotronCabinet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.4, 4.75, 0.48)),
    darkSteelMat,
  );
  jumbotronGroup.add(jumbotronCabinet);
  const jumbotronScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(8.9, 4.45)),
    scoreboardMat,
  );
  jumbotronScreen.position.z = 0.255;
  jumbotronGroup.add(jumbotronScreen);

  // Vertical Steel Hanger Struts connecting Jumbotron to Roof Truss
  [-3.4, 3.4].forEach((hx) => {
    const hanger = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 8)), darkSteelMat);
    hanger.position.set(hx, 3.2, 0);
    jumbotronGroup.add(hanger);
  });
  arenaGroup.add(jumbotronGroup);

  // Angled Left & Right Secondary LED Arena Scoreboards
  const sideScreenGeo = trackGeo(new THREE.PlaneGeometry(6.8, 3.4));
  const sideFrameGeo = trackGeo(new THREE.BoxGeometry(7.2, 3.7, 0.35));

  const leftJumbotron = new THREE.Group();
  leftJumbotron.position.set(-14.8, 6.7, -11.4);
  leftJumbotron.rotation.y = 0.72;
  leftJumbotron.add(new THREE.Mesh(sideFrameGeo, darkSteelMat));
  const leftScreen = new THREE.Mesh(sideScreenGeo, scoreboardMat);
  leftScreen.position.z = 0.19;
  leftJumbotron.add(leftScreen);
  arenaGroup.add(leftJumbotron);

  const rightJumbotron = new THREE.Group();
  rightJumbotron.position.set(14.8, 6.7, -11.4);
  rightJumbotron.rotation.y = -0.72;
  rightJumbotron.add(new THREE.Mesh(sideFrameGeo, darkSteelMat));
  const rightScreen = new THREE.Mesh(sideScreenGeo, scoreboardMat);
  rightScreen.position.z = 0.19;
  rightJumbotron.add(rightScreen);
  arenaGroup.add(rightJumbotron);

  // Flanking Lower Brand Ribbon Boards
  const ribbonGeo = trackGeo(new THREE.PlaneGeometry(6.2, 2.6));
  const sideBoardL = new THREE.Mesh(ribbonGeo, billboardCyanMat);
  sideBoardL.position.set(-18.6, 5.4, 4.8);
  sideBoardL.rotation.y = 1.84;
  arenaGroup.add(sideBoardL);

  const sideBoardR = new THREE.Mesh(ribbonGeo, billboardCrimsonMat);
  sideBoardR.position.set(18.6, 5.4, 4.8);
  sideBoardR.rotation.y = -1.84;
  arenaGroup.add(sideBoardR);

  // =========================================================================
  // DISTANT ARENA ROOF DRONE CAMERAS & SUBTLE AMBIENT PARTICLES
  // =========================================================================
  const hoverCount = 8;
  const hoverGeo = trackGeo(new THREE.BoxGeometry(0.9, 0.22, 0.42));
  const hoverMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const hoverMesh = new THREE.InstancedMesh(hoverGeo, hoverMat, hoverCount);
  hoverMesh.frustumCulled = false;
  arenaGroup.add(hoverMesh);

  const hoverStates: HoverCraftState[] = [];
  for (let i = 0; i < hoverCount; i++) {
    const isLeft = i % 2 === 0;
    hoverStates.push({
      radius: 16.5 + (i % 3) * 2.4,
      speed: (isLeft ? 1 : -1) * (0.2 + (i % 3) * 0.06),
      angle: (i / hoverCount) * Math.PI * 2,
      y: 7.4 + (i % 3) * 0.85,
      bobPhase: i * 1.1,
      scale: 0.65 + (i % 2) * 0.25,
    });
    _tmpColor.setHex(isLeft ? 0x38bdf8 : 0xef4444);
    hoverMesh.setColorAt(i, _tmpColor);
  }
  if (hoverMesh.instanceColor) hoverMesh.instanceColor.needsUpdate = true;

  const starCount = 40;
  const starGeo = trackGeo(new THREE.OctahedronGeometry(0.055, 0));
  const starMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.35 }),
  );
  const starField = new THREE.InstancedMesh(starGeo, starMat, starCount);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = 0.22 + Math.random() * Math.PI * 0.28;
    const r = 24 + Math.random() * 14;
    _dummy.position.set(
      r * Math.cos(theta) * Math.cos(phi),
      r * Math.sin(phi) + 4.5,
      r * Math.sin(theta) * Math.cos(phi) - 6,
    );
    const s = 0.4 + Math.random() * 0.5;
    _dummy.scale.set(s, s, s);
    _dummy.updateMatrix();
    starField.setMatrixAt(i, _dummy.matrix);
  }
  starField.instanceMatrix.needsUpdate = true;
  starField.frustumCulled = false;
  arenaGroup.add(starField);

  // Smooth stand-up <-> sit-down ovation scalar & throttled scoreboard state
  let crowdStandFactor = 0;
  let scoreboardRefreshAccum = 0;
  let lastScoreSig = '';

  // =========================================================================
  // PER-FRAME UPDATE (ZERO GC ALLOCATION)
  // =========================================================================
  const update = (
    dt: number,
    elapsed: number,
    crowdMood: ArenaCrowdMood = 'idle',
    refState: ArenaRefereeState = DEFAULT_REF_STATE,
  ) => {
    starField.rotation.y += dt * 0.004;
    exterior.update(dt, elapsed);

    // 0) Throttled Scoreboard & Scrolling Marquee Canvas Update (~15 FPS)
    _scoreboardDrawState.tickerOffset = (elapsed * 145) % 4096;
    scoreboardRefreshAccum += dt;
    const curSig = `${refState.roundNumber}|${Math.ceil(refState.timerSec)}|${refState.lumenRounds}|${refState.umbraRounds}|${refState.lumenStreak}|${refState.umbraStreak}|${refState.phase}|${refState.winnerId ?? ''}|${refState.isKO ? 1 : 0}`;
    if (scoreboardRefreshAccum >= 0.066 || curSig !== lastScoreSig) {
      scoreboardRefreshAccum = 0;
      lastScoreSig = curSig;
      _scoreboardDrawState.roundNumber = refState.roundNumber;
      _scoreboardDrawState.timerSec = refState.timerSec;
      _scoreboardDrawState.lumenRounds = refState.lumenRounds;
      _scoreboardDrawState.umbraRounds = refState.umbraRounds;
      _scoreboardDrawState.lumenStreak = refState.lumenStreak;
      _scoreboardDrawState.umbraStreak = refState.umbraStreak;
      _scoreboardDrawState.phase = refState.phase;
      _scoreboardDrawState.winnerId = refState.winnerId;
      _scoreboardDrawState.isKO = refState.isKO;
      updateScoreboardTexture(textures.scoreboard, _scoreboardDrawState);
    }

    // 1) Arena Broadcast Camera Drones
    for (let i = 0; i < hoverCount; i++) {
      const h = hoverStates[i];
      h.angle += h.speed * dt;
      const hx = Math.cos(h.angle) * h.radius;
      const hz = Math.sin(h.angle) * h.radius - 3;
      const hy = h.y + Math.sin(elapsed * 1.8 + h.bobPhase) * 0.25;
      _dummy.position.set(hx, hy, hz);
      _dummy.rotation.set(0, -h.angle + (h.speed > 0 ? 0 : Math.PI), 0);
      _dummy.scale.setScalar(h.scale);
      _dummy.updateMatrix();
      hoverMesh.setMatrixAt(i, _dummy.matrix);
    }
    hoverMesh.instanceMatrix.needsUpdate = true;

    // 2) Hero-Sculpted Cyber-Cat Referee Patrol (Natural Relaxed Arms, KO Count & Winner Raise)
    const midX = (refState.playerX + refState.opponentX) * 0.5;
    const midZ = (refState.playerZ + refState.opponentZ) * 0.5;
    let targetX = 0;
    let targetZ = -3.4;
    let targetYaw = 0;

    if (refState.phase === 'MENU') {
      targetX = 0;
      targetZ = -3.2;
      targetYaw = 0;
    } else if (refState.phase === 'ROUND_INTRO') {
      targetX = midX * 0.5;
      targetZ = -2.3;
      targetYaw = Math.atan2(midX - targetX, midZ - targetZ);
    } else if (refState.phase === 'FIGHTING') {
      targetX = THREE.MathUtils.clamp(midX * 0.72, -5.2, 5.2);
      targetZ = THREE.MathUtils.clamp(midZ - 2.65, -4.1, -1.65);
      targetYaw = Math.atan2(midX - targetX, midZ - targetZ);
    } else {
      if (refState.isKO && refState.roundOverProgress < 0.62) {
        targetX = THREE.MathUtils.clamp(refState.loserX - 1.05, -5.8, 5.8);
        targetZ = THREE.MathUtils.clamp(refState.loserZ - 1.15, -4.2, 3.2);
        targetYaw = Math.atan2(refState.loserX - targetX, refState.loserZ - targetZ);
      } else {
        targetX = THREE.MathUtils.clamp(refState.winnerX + (refState.winnerX > 0 ? -1.1 : 1.1), -5.8, 5.8);
        targetZ = THREE.MathUtils.clamp(refState.winnerZ - 0.85, -4.2, 3.2);
        targetYaw = Math.atan2(refState.winnerX - targetX, refState.winnerZ - targetZ);
      }
    }

    const prevX = referee.curX;
    const prevZ = referee.curZ;
    referee.curX = THREE.MathUtils.damp(referee.curX, targetX, 4.8, dt);
    referee.curZ = THREE.MathUtils.damp(referee.curZ, targetZ, 4.8, dt);
    referee.curYaw = dampAngle(referee.curYaw, targetYaw, 8.0, dt);

    const refSpeed = Math.hypot(referee.curX - prevX, referee.curZ - prevZ) / Math.max(dt, 0.001);
    const walkSwing = refSpeed > 0.16 ? Math.sin(elapsed * 9.5) * Math.min(0.42, refSpeed * 0.15) : 0;

    referee.root.position.set(referee.curX, Math.abs(walkSwing) * 0.06, referee.curZ);
    referee.root.rotation.y = referee.curYaw;
    referee.leftLeg.rotation.x = walkSwing - 0.08;
    referee.rightLeg.rotation.x = -walkSwing - 0.08;
    referee.leftKnee.rotation.x = 0.16 + Math.max(0, -walkSwing) * 0.5;
    referee.rightKnee.rotation.x = 0.16 + Math.max(0, walkSwing) * 0.5;

    const tailSway = Math.sin(elapsed * 4.2) * 0.22;
    referee.tailBase.rotation.z = tailSway;
    referee.tailMid.rotation.z = tailSway * 0.7;
    referee.tailTip.rotation.z = Math.sin(elapsed * 4.2 - 0.8) * 0.26;
    referee.headGroup.rotation.y = Math.sin(elapsed * 1.9) * 0.08;

    if (refState.phase === 'ROUND_INTRO') {
      referee.torsoGroup.rotation.x = 0.06;
      referee.rightArm.rotation.set(-2.25, 0, -0.14);
      referee.rightElbow.rotation.x = -0.3;
      referee.leftArm.rotation.set(-0.14, 0.06, 0.16);
      referee.leftElbow.rotation.x = -0.45;
    } else if (
      (refState.phase === 'ROUND_OVER' || refState.phase === 'MATCH_OVER') &&
      refState.isKO &&
      refState.roundOverProgress < 0.62
    ) {
      referee.torsoGroup.rotation.x = 0.44;
      referee.leftKnee.rotation.x = 0.62;
      referee.rightKnee.rotation.x = 0.62;
      referee.rightArm.rotation.set(-1.1 + Math.sin(elapsed * 9) * 0.72, 0, -0.18);
      referee.rightElbow.rotation.x = -0.38;
      referee.leftArm.rotation.set(0.18, 0.08, 0.18);
      referee.leftElbow.rotation.x = -0.48;
    } else if (refState.phase === 'ROUND_OVER' || refState.phase === 'MATCH_OVER') {
      referee.torsoGroup.rotation.x = -0.03;
      referee.rightArm.rotation.set(-2.55, 0, -0.2);
      referee.rightElbow.rotation.x = -0.2;
      referee.leftArm.rotation.set(-0.18, 0.08, 0.18);
      referee.leftElbow.rotation.x = -0.52;
    } else {
      // Natural relaxed referee posture: arms hang comfortably by sides with soft elbow bend
      const breath = Math.sin(elapsed * 2.2) * 0.025;
      referee.torsoGroup.rotation.x = 0.05 + Math.sin(elapsed * 2.0) * 0.015;
      referee.leftArm.rotation.set(-0.06 + walkSwing * 0.28 + breath, 0.08, 0.15);
      referee.rightArm.rotation.set(-0.06 - walkSwing * 0.28 + breath, -0.08, -0.15);
      referee.leftElbow.rotation.x = -0.36 - Math.abs(walkSwing) * 0.25;
      referee.rightElbow.rotation.x = -0.36 - Math.abs(walkSwing) * 0.25;
    }

    // 2.5) Anatomical Cyber-Cat Ring Girl Runway Promenade (Path-Tangent Heading, Zero Sideways Drift)
    setPlacardRound(refState.roundNumber);
    const isIntro = refState.phase === 'ROUND_INTRO';
    let rgTargetX = 9.1;
    let rgTargetY = -0.35;
    let rgTargetZ = -6.0;
    let isCenterShowcase = false;

    if (isIntro) {
      const p = THREE.MathUtils.clamp(refState.introProgress, 0, 1);
      // Smooth S-curve along front ropes with brief center-stage runway pause around p ≈ 0.44..0.56
      let walkParam = p;
      if (p >= 0.42 && p <= 0.58) {
        isCenterShowcase = true;
        walkParam = 0.42 + (p - 0.42) * 0.25;
      } else if (p > 0.58) {
        walkParam = 0.46 + ((p - 0.58) / 0.42) * 0.54;
      } else {
        walkParam = (p / 0.42) * 0.42;
      }
      rgTargetX = THREE.MathUtils.lerp(-4.8, 4.8, walkParam);
      rgTargetZ = 1.95 + Math.sin(walkParam * Math.PI) * 0.62;
      rgTargetY = 0;
    }

    const prevRgX = ringGirl.curX;
    const prevRgZ = ringGirl.curZ;
    const dampSpeed = isIntro ? 6.2 : 5.4;
    ringGirl.curX = THREE.MathUtils.damp(ringGirl.curX, rgTargetX, dampSpeed, dt);
    ringGirl.curY = THREE.MathUtils.damp(ringGirl.curY, rgTargetY, dampSpeed, dt);
    ringGirl.curZ = THREE.MathUtils.damp(ringGirl.curZ, rgTargetZ, dampSpeed, dt);

    const vx = (ringGirl.curX - prevRgX) / Math.max(dt, 0.001);
    const vz = (ringGirl.curZ - prevRgZ) / Math.max(dt, 0.001);
    const rgSpeed = Math.hypot(vx, vz);

    // Orient root strictly toward horizontal movement tangent when walking, so legs NEVER slide sideways
    let desiredYaw = Math.atan2(-ringGirl.curX, -ringGirl.curZ);
    if (isIntro && isCenterShowcase) {
      desiredYaw = 0.08;
    } else if (rgSpeed > 0.35) {
      desiredYaw = Math.atan2(vx, vz);
    }
    ringGirl.curYaw = dampAngle(ringGirl.curYaw, desiredYaw, isIntro ? 9.0 : 7.0, dt);

    const strideAmount = rgSpeed > 0.22 ? Math.min(1, rgSpeed / 2.2) : isIntro && !isCenterShowcase ? 0.35 : 0;
    const stridePhase = elapsed * (5.2 + Math.min(3.5, rgSpeed * 0.9));
    const hipSwing = Math.sin(stridePhase) * 0.38 * strideAmount;

    ringGirl.root.position.set(
      ringGirl.curX,
      ringGirl.curY + Math.abs(Math.cos(stridePhase)) * 0.032 * strideAmount,
      ringGirl.curZ,
    );
    ringGirl.root.rotation.y = ringGirl.curYaw;

    // Anatomical pelvic sway & upper-torso counter-turn toward crowd camera
    ringGirl.hipsGroup.rotation.z = Math.sin(stridePhase) * 0.095 * strideAmount;
    ringGirl.hipsGroup.rotation.y = Math.sin(stridePhase) * 0.13 * strideAmount;

    const desiredUpperTwist = isIntro
      ? isCenterShowcase
        ? 0
        : THREE.MathUtils.clamp(-Math.sin(ringGirl.curYaw) * 0.42, -0.55, 0.55)
      : 0;
    ringGirl.torsoGroup.rotation.y = THREE.MathUtils.damp(
      ringGirl.torsoGroup.rotation.y,
      desiredUpperTwist - ringGirl.hipsGroup.rotation.y * 0.45,
      8.0,
      dt,
    );
    ringGirl.torsoGroup.rotation.z = -ringGirl.hipsGroup.rotation.z * 0.58;
    ringGirl.headGroup.rotation.y = desiredUpperTwist * 0.35 + (isIntro ? Math.sin(elapsed * 2.1) * 0.08 : 0);

    // Narrow inline runway foot placement & realistic swing-phase knee flexion
    ringGirl.leftLeg.rotation.z = -0.045 * strideAmount;
    ringGirl.rightLeg.rotation.z = 0.045 * strideAmount;
    ringGirl.leftLeg.rotation.x = hipSwing;
    ringGirl.rightLeg.rotation.x = -hipSwing;
    ringGirl.leftKnee.rotation.x = 0.06 + Math.max(0, Math.sin(stridePhase - 0.55)) * 0.68 * strideAmount;
    ringGirl.rightKnee.rotation.x = 0.06 + Math.max(0, -Math.sin(stridePhase - 0.55)) * 0.68 * strideAmount;

    const rgTailSway = Math.sin(elapsed * 4.4) * 0.24;
    ringGirl.tailBase.rotation.z = rgTailSway;
    ringGirl.tailMid.rotation.z = rgTailSway * 0.7;
    ringGirl.tailTip.rotation.z = Math.sin(elapsed * 4.4 - 0.8) * 0.28;

    if (isIntro) {
      ringGirl.leftArm.rotation.set(-2.52, 0, -0.2);
      ringGirl.rightArm.rotation.set(-2.52, 0, 0.2);
      ringGirl.placardGroup.visible = true;
      ringGirl.placardGroup.rotation.y = Math.sin(elapsed * 2.0) * 0.1;
      ringGirlSpot.intensity = THREE.MathUtils.damp(ringGirlSpot.intensity, 3.8, 7, dt);
      spotBeamMat.opacity = THREE.MathUtils.damp(spotBeamMat.opacity, 0.11, 7, dt);
    } else {
      const cheer = crowdMood === 'cheering' || crowdMood === 'applause';
      ringGirl.leftArm.rotation.set(cheer ? -2.0 + Math.sin(elapsed * 9) * 0.25 : -0.18, 0.08, 0.16);
      ringGirl.rightArm.rotation.set(cheer ? -2.0 - Math.sin(elapsed * 9) * 0.25 : -0.18, -0.08, -0.16);
      ringGirl.placardGroup.visible = rgSpeed > 0.45 && ringGirl.curZ > -1.0;
      ringGirlSpot.intensity = THREE.MathUtils.damp(ringGirlSpot.intensity, 0, 8, dt);
      spotBeamMat.opacity = THREE.MathUtils.damp(spotBeamMat.opacity, 0, 8, dt);
    }

    ringGirlSpotTarget.position.set(ringGirl.curX, ringGirl.curY + 0.9, ringGirl.curZ);
    ringGirlSpot.position.set(ringGirl.curX * 0.85, 8.2, ringGirl.curZ + 0.6);
    spotBeamMesh.position.set(ringGirl.curX, 4.2, ringGirl.curZ);

    // 3) Smooth Stand-Up -> Calm-Down -> Sit-Back-Down Ovation Transition
    const targetStand =
      crowdMood === 'applause' ? 1.0 : crowdMood === 'cheering' ? 0.45 : 0.0;
    const standLambda = targetStand > crowdStandFactor ? 5.2 : 2.3;
    crowdStandFactor = THREE.MathUtils.damp(crowdStandFactor, targetStand, standLambda, dt);

    const isApplause = crowdMood === 'applause';
    const isCheering = crowdMood === 'cheering';
    for (let i = 0; i < heroCitizens.length; i++) {
      const c = heroCitizens[i];
      const p = c.phaseOffset;
      const idleBob = Math.sin(elapsed * 2.1 + p) * 0.02;
      const exciteBounce =
        crowdStandFactor *
        (0.32 + Math.abs(Math.sin(elapsed * (isApplause ? 7.6 : 8.8) + p)) * (isApplause ? 0.1 : 0.14));
      c.root.position.y = c.baseY + idleBob + exciteBounce;
      c.head.rotation.y = Math.sin(elapsed * 1.4 + p) * 0.16;
      c.tail.rotation.z = Math.sin(elapsed * 4.0 + p) * 0.26;

      if (c.hasPhone && c.phoneScreenMat) {
        const flashPulse = Math.sin(elapsed * 7.5 + p * 3.1) > 0.92;
        c.phoneScreenMat.color.setHex(
          flashPulse ? 0xffffff : isCheering || isApplause ? 0x7dd3fc : 0xe0f2fe,
        );
      }

      if (crowdStandFactor > 0.55) {
        if (c.hasPlacard) {
          const pump = Math.sin(elapsed * 10.5 + p) * 0.22;
          c.leftArm.rotation.set(-1.35, 0.36 + pump, -0.22);
          c.rightArm.rotation.set(-2.55 + pump, -0.1, 0.12);
        } else if (c.hasPhone) {
          c.leftArm.rotation.set(-1.4 + Math.sin(elapsed * 11 + p) * 0.2, 0.18, -0.15);
          c.rightArm.rotation.set(-2.05 + Math.sin(elapsed * 6 + p) * 0.1, -0.05, 0.08);
        } else {
          const clap = Math.sin(elapsed * 17.5 + p);
          c.leftArm.rotation.set(-1.35, 0.36 + clap * 0.28, -0.22);
          c.rightArm.rotation.set(-1.35, -0.36 - clap * 0.28, 0.22);
        }
      } else if (isCheering || crowdStandFactor > 0.18) {
        if (c.hasPhone) {
          c.leftArm.rotation.set(-1.45, 0, 0.22);
          c.rightArm.rotation.set(-2.0 + Math.sin(elapsed * 5 + p) * 0.08, 0, -0.08);
        } else {
          const wave = Math.sin(elapsed * 10.5 + p) * 0.32;
          c.leftArm.rotation.set(-1.55 + wave, 0, 0.22);
          c.rightArm.rotation.set(-2.15 - wave, 0, -0.22);
        }
      } else if (c.hasPlacard) {
        // Seated calmly with fan placard lowered near lap
        const sway = Math.sin(elapsed * 2.2 + p) * 0.1;
        c.leftArm.rotation.set(-0.35 + sway, 0, 0.12);
        c.rightArm.rotation.set(-0.75 + sway, 0, -0.12);
      } else if (c.hasPhone) {
        // Filming the ring calmly from seat
        c.leftArm.rotation.set(-0.4, 0, 0.1);
        c.rightArm.rotation.set(-1.72 + Math.sin(elapsed * 2.1 + p) * 0.06, 0.05, -0.08);
      } else if (c.hasPopcorn) {
        const snack = Math.max(0, Math.sin(elapsed * 1.9 + p * 1.3));
        c.leftArm.rotation.set(-0.85, 0.25, -0.1);
        c.rightArm.rotation.set(-0.6 - snack * 0.95, -snack * 0.45, 0.1);
      } else {
        const sway = Math.sin(elapsed * 2.6 + p) * 0.18;
        c.leftArm.rotation.set(-0.35 + sway, 0, 0.1);
        c.rightArm.rotation.set(-0.82 - sway, 0, -0.12);
      }
    }

    // 4) 280 Upper-Tier 360° Citizens: Distinct Garment Buckets, Fur Patterns, Headwear & Smartphones
    let popIdx = 0;
    let phoneIdx = 0;
    let scarfIdx = 0;
    const placardCursors = [0, 0, 0, 0];
    const garmentCursors = [0, 0, 0, 0];
    const furCursors = [0, 0, 0, 0];
    const hatCursors = [0, 0, 0, 0];

    for (let i = 0; i < tierCount; i++) {
      const s = tierSeats[i];
      const idleBob = Math.sin(elapsed * 2.0 + s.phase) * 0.025;
      const standLift =
        crowdStandFactor *
        (0.32 + Math.abs(Math.sin(elapsed * (isApplause ? 7.2 : 8.4) + s.phase)) * 0.12);
      const seatY = s.y + idleBob + standLift;

      const headYaw = s.yaw + Math.sin(elapsed * 1.5 + s.phase) * 0.12;
      const cosH = Math.cos(headYaw);
      const sinH = Math.sin(headYaw);
      const cosY = Math.cos(s.yaw);
      const sinY = Math.sin(s.yaw);

      _dummy.position.set(s.x, seatY + 0.22 * s.scale, s.z);
      _dummy.rotation.set(0, s.yaw, 0);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      const gCursor = garmentCursors[s.garmentType]++;
      const gMesh = instGarmentMeshes[s.garmentType];
      if (gMesh) gMesh.setMatrixAt(gCursor, _dummy.matrix);

      if (s.hasScarf && instScarfMesh) {
        _dummy.position.set(s.x, seatY + 0.43 * s.scale, s.z);
        _dummy.rotation.set(Math.PI / 2, 0, -s.yaw);
        _dummy.scale.setScalar(s.scale * 0.95);
        _dummy.updateMatrix();
        instScarfMesh.setMatrixAt(scarfIdx++, _dummy.matrix);
      }

      const headY = seatY + 0.56 * s.scale;
      const fCursor = furCursors[s.furType]++;
      const furBucket = instFurGroupMeshes[s.furType];
      _dummy.position.set(s.x, headY, s.z);
      _dummy.rotation.set(0, headYaw, 0);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      if (furBucket) furBucket.headMesh.setMatrixAt(fCursor, _dummy.matrix);

      if (s.hatType >= 0) {
        const hCursor = hatCursors[s.hatType]++;
        const hatMesh = instHatMeshes[s.hatType];
        if (hatMesh) {
          if (s.hatType === 2) {
            // Neon visor sits across bridge of nose
            _dummy.position.set(s.x + sinH * 0.12 * s.scale, headY + 0.028 * s.scale, s.z + cosH * 0.12 * s.scale);
          } else if (s.hatType === 1) {
            _dummy.position.set(s.x, headY + 0.03 * s.scale, s.z);
          } else {
            _dummy.position.set(s.x, headY + 0.045 * s.scale, s.z);
          }
          _dummy.rotation.set(0, headYaw, 0);
          _dummy.scale.setScalar(s.scale);
          _dummy.updateMatrix();
          hatMesh.setMatrixAt(hCursor, _dummy.matrix);

          if (s.hatType === 0 && instCapBrimMesh) {
            _dummy.position.set(s.x + sinH * 0.115 * s.scale, headY + 0.052 * s.scale, s.z + cosH * 0.115 * s.scale);
            _dummy.rotation.set(0.08, headYaw, 0);
            _dummy.scale.setScalar(s.scale);
            _dummy.updateMatrix();
            instCapBrimMesh.setMatrixAt(hCursor, _dummy.matrix);
          }
        }
      }

      const fwdDist = 0.126 * s.scale;
      _dummy.position.set(s.x + sinH * fwdDist, headY - 0.032 * s.scale, s.z + cosH * fwdDist);
      _dummy.rotation.set(0, headYaw, 0);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      instMuzzleMesh.setMatrixAt(i, _dummy.matrix);

      const noseDist = 0.146 * s.scale;
      _dummy.position.set(s.x + sinH * noseDist, headY - 0.015 * s.scale, s.z + cosH * noseDist);
      _dummy.rotation.set(0.15, headYaw, 0);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      instTierNoseMesh.setMatrixAt(i, _dummy.matrix);

      const eyeSide = 0.052 * s.scale;
      const eyeFwd = 0.132 * s.scale;
      const eyeY = headY + 0.025 * s.scale;
      _dummy.position.set(
        s.x + sinH * eyeFwd - cosH * eyeSide,
        eyeY,
        s.z + cosH * eyeFwd + sinH * eyeSide,
      );
      _dummy.rotation.set(0, headYaw, 0.16);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      instTierLeftEyeMesh.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(
        s.x + sinH * eyeFwd + cosH * eyeSide,
        eyeY,
        s.z + cosH * eyeFwd - sinH * eyeSide,
      );
      _dummy.rotation.set(0, headYaw, -0.16);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      instTierRightEyeMesh.setMatrixAt(i, _dummy.matrix);

      const earSideOff = 0.084 * s.scale;
      const earY = headY + 0.14 * s.scale;
      _dummy.position.set(s.x - cosH * earSideOff, earY, s.z + sinH * earSideOff);
      _dummy.rotation.set(0, headYaw, 0.22);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      if (furBucket) furBucket.lEarMesh.setMatrixAt(fCursor, _dummy.matrix);

      _dummy.position.set(s.x + cosH * earSideOff, earY, s.z - sinH * earSideOff);
      _dummy.rotation.set(0, headYaw, -0.22);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      if (furBucket) furBucket.rEarMesh.setMatrixAt(fCursor, _dummy.matrix);

      const activeStanding = crowdStandFactor > 0.45;
      const clapWave = activeStanding
        ? Math.sin(elapsed * 17.5 + s.phase) * 0.08 * crowdStandFactor
        : isCheering
          ? Math.sin(elapsed * 10 + s.phase) * 0.12
          : 0;

      const pawHeight = THREE.MathUtils.lerp(0.24, 0.46, crowdStandFactor) + Math.abs(clapWave) * 0.4;
      const inward = THREE.MathUtils.lerp(0.2, 0.12, crowdStandFactor) - Math.abs(clapWave) * 0.5;

      _dummy.position.set(
        s.x - cosY * inward + sinY * 0.15,
        seatY + pawHeight * s.scale,
        s.z + sinY * inward + cosY * 0.15,
      );
      _dummy.rotation.set(activeStanding ? -1.1 : -0.5, s.yaw, 0);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      instLeftPawMesh.setMatrixAt(i, _dummy.matrix);

      const rightPawRaisedForPhone = s.hasPhone;
      _dummy.position.set(
        s.x + cosY * inward + sinY * (rightPawRaisedForPhone ? 0.22 : 0.15),
        seatY + (rightPawRaisedForPhone ? 0.58 + crowdStandFactor * 0.18 : pawHeight) * s.scale,
        s.z - sinY * inward + cosY * (rightPawRaisedForPhone ? 0.22 : 0.15),
      );
      _dummy.rotation.set(rightPawRaisedForPhone ? -1.75 : activeStanding ? -1.1 : isCheering ? -2.0 : -0.5, s.yaw, 0);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      instRightPawMesh.setMatrixAt(i, _dummy.matrix);

      if (s.hasPhone && instPhoneMesh) {
        _dummy.position.set(
          s.x + cosY * 0.16 * s.scale + sinY * 0.28 * s.scale,
          seatY + (0.68 + crowdStandFactor * 0.2) * s.scale,
          s.z - sinY * 0.16 * s.scale + cosY * 0.28 * s.scale,
        );
        _dummy.rotation.set(-0.12, s.yaw, Math.sin(elapsed * 2.4 + s.phase) * 0.05);
        _dummy.scale.setScalar(s.scale);
        _dummy.updateMatrix();
        instPhoneMesh.setMatrixAt(phoneIdx++, _dummy.matrix);
      }

      if (s.hasPopcorn && instPopcornMesh) {
        _dummy.position.set(
          s.x - cosY * 0.12 + sinY * 0.22,
          seatY + 0.26 * s.scale,
          s.z + sinY * 0.12 + cosY * 0.22,
        );
        _dummy.rotation.set(0, s.yaw, 0);
        _dummy.scale.setScalar(s.scale * 0.9);
        _dummy.updateMatrix();
        instPopcornMesh.setMatrixAt(popIdx++, _dummy.matrix);
      }

      if (s.placardType >= 0) {
        const lift = THREE.MathUtils.lerp(0.42, 0.92, crowdStandFactor) + Math.sin(elapsed * 9 + s.phase) * 0.08 * crowdStandFactor;
        _dummy.position.set(
          s.x + sinY * 0.24,
          seatY + lift * s.scale,
          s.z + cosY * 0.24,
        );
        _dummy.rotation.set(0, s.yaw, Math.sin(elapsed * 4.5 + s.phase) * 0.12 * crowdStandFactor);
        _dummy.scale.setScalar(s.scale);
        _dummy.updateMatrix();
        const pCursor = placardCursors[s.placardType]++;
        const placardMesh = instPlacardMeshes[s.placardType];
        if (placardMesh) placardMesh.setMatrixAt(pCursor, _dummy.matrix);
      }
    }

    instGarmentMeshes.forEach((m) => {
      if (m) m.instanceMatrix.needsUpdate = true;
    });
    instFurGroupMeshes.forEach((g) => {
      if (g) {
        g.headMesh.instanceMatrix.needsUpdate = true;
        g.lEarMesh.instanceMatrix.needsUpdate = true;
        g.rEarMesh.instanceMatrix.needsUpdate = true;
      }
    });
    instHatMeshes.forEach((m) => {
      if (m) m.instanceMatrix.needsUpdate = true;
    });
    if (instCapBrimMesh) instCapBrimMesh.instanceMatrix.needsUpdate = true;
    if (instPhoneMesh) {
      instPhoneMesh.instanceMatrix.needsUpdate = true;
      const flicker = Math.sin(elapsed * 12) > 0.88;
      instPhoneScreenMat.color.setHex(flicker ? 0xffffff : isCheering || isApplause ? 0x7dd3fc : 0xe0f2fe);
    }
    instMuzzleMesh.instanceMatrix.needsUpdate = true;
    instTierNoseMesh.instanceMatrix.needsUpdate = true;
    instTierLeftEyeMesh.instanceMatrix.needsUpdate = true;
    instTierRightEyeMesh.instanceMatrix.needsUpdate = true;
    instLeftPawMesh.instanceMatrix.needsUpdate = true;
    instRightPawMesh.instanceMatrix.needsUpdate = true;
    if (instPopcornMesh) instPopcornMesh.instanceMatrix.needsUpdate = true;
    if (instScarfMesh) instScarfMesh.instanceMatrix.needsUpdate = true;
    instPlacardMeshes.forEach((m) => {
      if (m) m.instanceMatrix.needsUpdate = true;
    });
  };

  return {
    arenaGroup,
    starField,
    playerPointLight,
    opponentPointLight,
    setPlacardRound,
    setExteriorVisible: (visible: boolean) => {
      exterior.setVisible(visible);
    },
    update,
    dispose: () => {
      exterior.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      scene.remove(arenaGroup);
    },
  };
}
