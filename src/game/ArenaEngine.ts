import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import { TRANSLATIONS } from '../i18n/translations';
import {
  COMBO_BASE_TRIPLES,
  COMBO_CATALOG,
  COMBO_RANK_UPGRADES,
  DEFAULT_ATTACK_EVOLUTIONS,
  ENEMY_ARCHETYPES,
  EVADE_REGEN_ACTIVE_BONUS_SEC,
  EVADE_REGEN_HP_PER_SEC,
  EVADE_REGEN_THRESHOLD_SEC,
  FIGHTER_PROFILES,
  STARTER_COMBOS,
  STORY_CHAPTERS,
  STRIKE_MOVES,
  generateMixedStrikeSequence,
  getAiEscalationPercent,
  getAiTierForWins,
  getPlayerDamageMultiplier,
  getPlayerMaxHp,
  getRingOpponentMaxHp,
  getRoundRewards,
  getVisualTierForLevel,
  type AiMood,
  type AiTierLevel,
  type ComboDefinition,
  type ComboId,
  type ComboRank,
  type ComboStyleChoice,
  type DifficultyMode,
  type EnemyArchetypeId,
  type FighterAction,
  type FighterForm,
  type FighterHudState,
  type FighterId,
  type GamePhase,
  type HitZone,
  type HudSnapshot,
  type InputCommand,
  type LanguageCode,
  type MatchStats,
  type PlayMode,
  type SkillId,
  type StrikeMoveId,
  type StrikeSoundKind,
  type TripleSequence,
  type VisualEvolutionTier,
} from '../types/game';
import {
  createFelisPrimeArena,
  type ArenaCrowdMood,
  type ArenaEnvironment,
  type ArenaRefereeState,
} from './arenaScene';
import { createFighterRig, updateFighterRigPose, type FighterRig } from './fighterRig';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';

interface FighterRuntime {
  id: FighterId;
  isPlayer: boolean;
  level: number;
  visualTier: VisualEvolutionTier;
  bossPhase: 1 | 2 | 3;
  hp: number;
  maxHp: number;
  coreCharge: number;
  form: FighterForm;
  formTimer: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facing: number;
  aimAngle: number;
  action: FighterAction;
  comboId: ComboId;
  activeStrikes: StrikeMoveId[];
  strikeWindows: number[];
  stageCueIdx: number;
  lastMixedSequence?: TripleSequence;
  actionTimer: number;
  actionDuration: number;
  hitRegistered: boolean;
  comboHitStage: number;
  cooldownMelee: number;
  cooldownPlasma: number;
  cooldownWhip: number;
  cooldownDash: number;
  cooldownJump: number;
  comboCount: number;
  comboDecayTimer: number;
  roundsWon: number;
  isBlocking: boolean;
  isCrouching: boolean;
  posture: number;
  legStaggerTimer: number;
  guardBrokenTimer: number;
  evadeStreak: number;
  evadeBonusCooldown: number;
  regenFraction: number;
  isRegenerating: boolean;
  regenPulseTimer: number;
  clinchAttemptsThisRound: number;
  clinchSucceeded: boolean;
  clinchKneeApplied: boolean;
  clinchCooldown: number;
  lastRandomCombo?: ComboId;
  aiThinkTimer: number;
  aiBlockTimer: number;
  aiCrouchTimer: number;
  aiFearTimer: number;
  aiBurstCount: number;
  aiStrafeDir: number;
  aiMood: AiMood;
  recentHitsTaken: number;
  hitFlashTimer: number;
  rig: FighterRig;
}

interface PlasmaProjectile {
  active: boolean;
  ownerIsPlayer: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  life: number;
  evadedAwarded: boolean;
  color: number;
  mesh: THREE.Mesh;
}

interface ParticleItem {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

interface ShockwaveRing {
  active: boolean;
  life: number;
  maxLife: number;
  maxRadius: number;
  mesh: THREE.Mesh;
}

interface DifficultyTuning {
  thinkMin: number;
  thinkMax: number;
  missBiasRad: number;
  whiffChance: number;
  evadeChance: number;
  blockChance: number;
  crouchChance: number;
  jumpChance: number;
  plasmaBias: number;
  lowBias: number;
  fearThreshold: number;
  speedFactor: number;
  dmgFactor: number;
  aggression: number;
  allowCoreTransform: boolean;
  postAttackBreather: number;
  combos: ComboId[];
}

const PROGRESSIVE_AI_TABLE: Record<DifficultyMode, Record<AiTierLevel, DifficultyTuning>> = {
  easy: {
    1: {
      thinkMin: 0.72,
      thinkMax: 1.08,
      missBiasRad: 0.44,
      whiffChance: 0.44,
      evadeChance: 0.03,
      blockChance: 0.06,
      crouchChance: 0.04,
      jumpChance: 0.02,
      plasmaBias: 0.16,
      lowBias: 0.1,
      fearThreshold: 0.65,
      speedFactor: 0.68,
      dmgFactor: 0.52,
      aggression: 0.25,
      allowCoreTransform: false,
      postAttackBreather: 0.85,
      combos: ['one_two'],
    },
    2: {
      thinkMin: 0.56,
      thinkMax: 0.88,
      missBiasRad: 0.36,
      whiffChance: 0.36,
      evadeChance: 0.07,
      blockChance: 0.12,
      crouchChance: 0.08,
      jumpChance: 0.04,
      plasmaBias: 0.18,
      lowBias: 0.14,
      fearThreshold: 0.58,
      speedFactor: 0.73,
      dmgFactor: 0.6,
      aggression: 0.33,
      allowCoreTransform: false,
      postAttackBreather: 0.68,
      combos: ['one_two', 'jab_cross_hook', 'switch_kick_cross'],
    },
    3: {
      thinkMin: 0.44,
      thinkMax: 0.72,
      missBiasRad: 0.3,
      whiffChance: 0.3,
      evadeChance: 0.11,
      blockChance: 0.17,
      crouchChance: 0.12,
      jumpChance: 0.06,
      plasmaBias: 0.22,
      lowBias: 0.2,
      fearThreshold: 0.52,
      speedFactor: 0.77,
      dmgFactor: 0.68,
      aggression: 0.4,
      allowCoreTransform: true,
      postAttackBreather: 0.52,
      combos: ['one_two', 'jab_cross_hook', 'low_kick_combo', 'switch_kick_cross'],
    },
    4: {
      thinkMin: 0.36,
      thinkMax: 0.6,
      missBiasRad: 0.24,
      whiffChance: 0.25,
      evadeChance: 0.15,
      blockChance: 0.22,
      crouchChance: 0.14,
      jumpChance: 0.08,
      plasmaBias: 0.24,
      lowBias: 0.22,
      fearThreshold: 0.48,
      speedFactor: 0.81,
      dmgFactor: 0.74,
      aggression: 0.45,
      allowCoreTransform: true,
      postAttackBreather: 0.42,
      combos: ['one_two', 'jab_cross_hook', 'low_kick_combo', 'switch_kick_cross', 'teep_cross_hook', 'uppercut_hook'],
    },
  },
  normal: {
    1: {
      thinkMin: 0.5,
      thinkMax: 0.82,
      missBiasRad: 0.3,
      whiffChance: 0.32,
      evadeChance: 0.08,
      blockChance: 0.13,
      crouchChance: 0.08,
      jumpChance: 0.04,
      plasmaBias: 0.2,
      lowBias: 0.14,
      fearThreshold: 0.54,
      speedFactor: 0.76,
      dmgFactor: 0.65,
      aggression: 0.38,
      allowCoreTransform: false,
      postAttackBreather: 0.65,
      combos: ['one_two', 'switch_kick_cross'],
    },
    2: {
      thinkMin: 0.38,
      thinkMax: 0.6,
      missBiasRad: 0.23,
      whiffChance: 0.22,
      evadeChance: 0.15,
      blockChance: 0.21,
      crouchChance: 0.14,
      jumpChance: 0.08,
      plasmaBias: 0.24,
      lowBias: 0.2,
      fearThreshold: 0.44,
      speedFactor: 0.83,
      dmgFactor: 0.77,
      aggression: 0.5,
      allowCoreTransform: true,
      postAttackBreather: 0.46,
      combos: ['one_two', 'jab_cross_hook', 'low_kick_combo', 'switch_kick_cross'],
    },
    3: {
      thinkMin: 0.28,
      thinkMax: 0.46,
      missBiasRad: 0.17,
      whiffChance: 0.16,
      evadeChance: 0.23,
      blockChance: 0.29,
      crouchChance: 0.2,
      jumpChance: 0.14,
      plasmaBias: 0.26,
      lowBias: 0.26,
      fearThreshold: 0.38,
      speedFactor: 0.88,
      dmgFactor: 0.86,
      aggression: 0.59,
      allowCoreTransform: true,
      postAttackBreather: 0.34,
      combos: ['one_two', 'jab_cross_hook', 'low_kick_combo', 'switch_kick_cross', 'spin_back_kick_combo', 'uppercut_hook', 'slip_counter'],
    },
    4: {
      thinkMin: 0.22,
      thinkMax: 0.38,
      missBiasRad: 0.13,
      whiffChance: 0.12,
      evadeChance: 0.29,
      blockChance: 0.34,
      crouchChance: 0.24,
      jumpChance: 0.18,
      plasmaBias: 0.28,
      lowBias: 0.3,
      fearThreshold: 0.34,
      speedFactor: 0.92,
      dmgFactor: 0.92,
      aggression: 0.66,
      allowCoreTransform: true,
      postAttackBreather: 0.26,
      combos: [
        'one_two',
        'jab_cross_hook',
        'low_kick_combo',
        'teep_cross_hook',
        'muay_thai_elbows',
        'uppercut_hook',
        'muay_thai_knee',
        'slip_counter',
        'double_roundhouse',
        'high_kick_combo',
        'switch_kick_cross',
        'spin_back_kick_combo',
        'question_mark_combo',
      ],
    },
  },
  hard: {
    1: {
      thinkMin: 0.34,
      thinkMax: 0.54,
      missBiasRad: 0.2,
      whiffChance: 0.2,
      evadeChance: 0.18,
      blockChance: 0.24,
      crouchChance: 0.16,
      jumpChance: 0.1,
      plasmaBias: 0.25,
      lowBias: 0.2,
      fearThreshold: 0.42,
      speedFactor: 0.85,
      dmgFactor: 0.78,
      aggression: 0.55,
      allowCoreTransform: true,
      postAttackBreather: 0.42,
      combos: ['one_two', 'jab_cross_hook', 'switch_kick_cross'],
    },
    2: {
      thinkMin: 0.26,
      thinkMax: 0.42,
      missBiasRad: 0.15,
      whiffChance: 0.14,
      evadeChance: 0.25,
      blockChance: 0.31,
      crouchChance: 0.22,
      jumpChance: 0.16,
      plasmaBias: 0.28,
      lowBias: 0.26,
      fearThreshold: 0.34,
      speedFactor: 0.9,
      dmgFactor: 0.87,
      aggression: 0.66,
      allowCoreTransform: true,
      postAttackBreather: 0.32,
      combos: ['one_two', 'jab_cross_hook', 'low_kick_combo', 'switch_kick_cross', 'uppercut_hook'],
    },
    3: {
      thinkMin: 0.19,
      thinkMax: 0.31,
      missBiasRad: 0.11,
      whiffChance: 0.1,
      evadeChance: 0.34,
      blockChance: 0.39,
      crouchChance: 0.28,
      jumpChance: 0.22,
      plasmaBias: 0.32,
      lowBias: 0.32,
      fearThreshold: 0.28,
      speedFactor: 0.95,
      dmgFactor: 0.95,
      aggression: 0.74,
      allowCoreTransform: true,
      postAttackBreather: 0.22,
      combos: ['one_two', 'jab_cross_hook', 'low_kick_combo', 'switch_kick_cross', 'spin_back_kick_combo', 'uppercut_hook', 'slip_counter'],
    },
    4: {
      thinkMin: 0.14,
      thinkMax: 0.24,
      missBiasRad: 0.08,
      whiffChance: 0.07,
      evadeChance: 0.42,
      blockChance: 0.45,
      crouchChance: 0.34,
      jumpChance: 0.28,
      plasmaBias: 0.35,
      lowBias: 0.35,
      fearThreshold: 0.24,
      speedFactor: 1.0,
      dmgFactor: 1.0,
      aggression: 0.8,
      allowCoreTransform: true,
      postAttackBreather: 0.16,
      combos: [
        'one_two',
        'jab_cross_hook',
        'low_kick_combo',
        'teep_cross_hook',
        'muay_thai_elbows',
        'uppercut_hook',
        'muay_thai_knee',
        'slip_counter',
        'double_roundhouse',
        'high_kick_combo',
        'switch_kick_cross',
        'spin_back_kick_combo',
        'question_mark_combo',
      ],
    },
  },
};

const COMBO_BY_ID: Record<ComboId, ComboDefinition> = COMBO_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ComboId, ComboDefinition>,
);

const ARENA_X_LIMIT = 7.4;
const ARENA_Z_LIMIT = 3.2;
const ROUND_TIME_SEC = 60;
const JUMP_IMPULSE = 8.9;
const GRAVITY = -24.5;

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class ArenaEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onContextIssue: (lost: boolean) => void;
  private onRoundOver?: (
    roundNumber: number,
    playerWonRound: boolean,
    xpEarned: number,
    dollarsEarned: number,
  ) => void;
  private onMatchOver?: (
    playerWon: boolean,
    difficulty: DifficultyMode,
    playMode: PlayMode,
    storyChapter: number,
    xpBonus: number,
  ) => void;
  private onToggleMoveGuide?: () => void;
  private onLockedComboAttempt?: (comboId: ComboId) => void;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget;
  private textures: ProceduralTextureSet;
  private arena: ArenaEnvironment;

  private lumenRig: FighterRig;
  private umbraRig: FighterRig;

  private player!: FighterRuntime;
  private opponent!: FighterRuntime;

  private projectiles: PlasmaProjectile[] = [];
  private particles: ParticleItem[] = [];
  private particleMesh: THREE.InstancedMesh;
  private shockwaves: ShockwaveRing[] = [];
  private slashArcMesh: THREE.Mesh;
  private slashArcLife = 0;

  private keys = new Set<string>();
  private virtualInput: Record<InputCommand, boolean> = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    crouch: false,
    dash: false,
    slip: false,
    melee: false,
    low_kick: false,
    muay_thai: false,
    random_chain: false,
    plasma: false,
    whip: false,
    block: false,
    transform: false,
  };
  private analogMoveX = 0;
  private analogMoveZ = 0;
  private playerSlipDir = 1;
  private playerMeleeBuffer = false;
  private playerBufferedCombo: ComboId | undefined = undefined;
  private playerBufferedSeq: TripleSequence | undefined = undefined;
  private playerStaggerCooldown = 0;

  private selectedSide: FighterId = 'lumen';
  private difficulty: DifficultyMode = 'normal';
  private playMode: PlayMode = 'story';
  private storyChapter = 1;
  private playerWins = 0;
  private playerLevel = 1;
  private language: LanguageCode = 'ru';
  private unlockedCombos: ComboId[] = [...STARTER_COMBOS];
  private attackEvolutions: Record<ComboId, ComboRank> = { ...DEFAULT_ATTACK_EVOLUTIONS };
  private unlockedSkills: SkillId[] = [];
  private selectedComboStyle: ComboStyleChoice = 'auto';
  private comboCycleIdx = 0;
  private activeComboId: ComboId = 'one_two';
  private activeStrikes: StrikeMoveId[] = ['jab', 'cross'];
  private moveGuideOpen = false;

  private phase: GamePhase = 'MENU';
  private readonly trailerDuration = 28;
  private trailerTimer = 0;
  private trailerAct: 1 | 2 | 3 | 4 = 1;
  private trailerReturnToMenu = false;
  private lastTrailerCueAct = 0;
  private roundNumber = 1;
  private roundTimer = ROUND_TIME_SEC;
  private bannerText: string | null = null;
  private bannerSubtext: string | null = null;
  private bannerAccent: 'light' | 'dark' | 'gold' = 'gold';
  private bannerTimer = 0;
  private phaseTimer = 0;
  private winnerId: FighterId | null = null;
  private matchWinnerId: FighterId | null = null;
  private koShockwaveFired = false;
  private roundDamageDealt = 0;
  private crowdMood: ArenaCrowdMood = 'idle';
  private crowdMoodTimer = 0;
  private roundIntroDuration = 2.4;
  private roundOverDuration = 2.8;
  private roundEndedByKO = false;
  private roundWinStreak: Record<FighterId, number> = { lumen: 0, umbra: 0 };
  private refState: ArenaRefereeState = {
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

  private stats: MatchStats = {
    damageDealt: 0,
    maxCombo: 0,
    transformsUsed: 0,
    blocksLanded: 0,
    xpEarned: 0,
  };

  private slowMoTimer = 0;
  private slowMoScale = 1;
  private shakeIntensity = 0;
  private camPos = new THREE.Vector3(0, 2.1, 5.6);
  private camLook = new THREE.Vector3(0, 1.32, 0);

  private clock = new THREE.Clock();
  private elapsed = 0;
  private hudSyncTimer = 0;
  private frameId = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  private disposableGeos: THREE.BufferGeometry[] = [];
  private disposableMats: THREE.Material[] = [];

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onContextIssue: (lost: boolean) => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onContextIssue = onContextIssue;

    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 140);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    this.textures = createProceduralTextures(this.renderer);
    this.arena = createFelisPrimeArena(this.scene, this.textures, !this.isSoftwareGl);

    this.lumenRig = createFighterRig('lumen', this.textures, !this.isSoftwareGl);
    this.umbraRig = createFighterRig('umbra', this.textures, !this.isSoftwareGl);
    this.scene.add(this.lumenRig.root);
    this.scene.add(this.umbraRig.root);

    // Pooled Plasma Projectiles (14)
    const boltGeo = new THREE.SphereGeometry(0.2, 10, 10);
    boltGeo.scale(0.85, 0.85, 1.8);
    this.disposableGeos.push(boltGeo);
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      this.disposableMats.push(mat);
      const mesh = new THREE.Mesh(boltGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        active: false,
        ownerIsPlayer: true,
        x: 0,
        y: 1.25,
        z: 0,
        vx: 0,
        vz: 0,
        damage: 10,
        life: 0,
        evadedAwarded: false,
        color: 0x38bdf8,
        mesh,
      });
    }

    // Pooled Instanced Sparks (120)
    const sparkGeo = new THREE.OctahedronGeometry(0.11, 0);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.disposableGeos.push(sparkGeo);
    this.disposableMats.push(sparkMat);
    this.particleMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, 120);
    this.particleMesh.frustumCulled = false;
    this.scene.add(this.particleMesh);
    for (let i = 0; i < 120; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0,
        color: new THREE.Color(0xffffff),
      });
      _dummy.position.set(0, -10, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, _tmpColor.setHex(0xffffff));
    }

    // Pooled Shockwave Rings (10)
    const ringGeo = new THREE.RingGeometry(0.45, 0.65, 32);
    this.disposableGeos.push(ringGeo);
    for (let i = 0; i < 10; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      this.disposableMats.push(rMat);
      const mesh = new THREE.Mesh(ringGeo, rMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.shockwaves.push({
        active: false,
        life: 0,
        maxLife: 0.45,
        maxRadius: 3.5,
        mesh,
      });
    }

    // Melee / Kick Slash Arc
    const arcGeo = new THREE.RingGeometry(0.95, 1.55, 24, 1, -Math.PI * 0.38, Math.PI * 0.76);
    const arcMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.disposableGeos.push(arcGeo);
    this.disposableMats.push(arcMat);
    this.slashArcMesh = new THREE.Mesh(arcGeo, arcMat);
    this.slashArcMesh.visible = false;
    this.scene.add(this.slashArcMesh);

    this.initFighters('lumen');
    this.setupListeners();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.emitHud();
    this.startLoop();
  }

  public setOnRoundOver(
    cb: (
      roundNumber: number,
      playerWonRound: boolean,
      xpEarned: number,
      dollarsEarned: number,
    ) => void,
  ): void {
    this.onRoundOver = cb;
  }

  public setOnMatchOver(
    cb: (
      playerWon: boolean,
      difficulty: DifficultyMode,
      playMode: PlayMode,
      storyChapter: number,
      xpBonus: number,
    ) => void,
  ): void {
    this.onMatchOver = cb;
  }

  public setOnToggleMoveGuide(cb: () => void): void {
    this.onToggleMoveGuide = cb;
  }

  public setOnLockedComboAttempt(cb: (comboId: ComboId) => void): void {
    this.onLockedComboAttempt = cb;
  }

  public setMoveGuideOpen(open: boolean): void {
    this.moveGuideOpen = open;
  }

  public setDifficulty(diff: DifficultyMode): void {
    this.difficulty = diff;
    this.emitHud();
  }

  public setPlayModeConfig(playMode: PlayMode, storyChapter: number): void {
    this.playMode = playMode;
    this.storyChapter = Math.max(1, Math.min(10, Math.round(storyChapter)));
    this.emitHud();
  }

  public setPlayerProgression(
    level: number,
    wins: number,
    unlockedCombos: ComboId[],
    selectedStyle: ComboStyleChoice,
    attackEvolutions: Record<ComboId, ComboRank>,
    unlockedSkills: SkillId[],
  ): void {
    this.playerLevel = Math.max(1, Math.min(50, Math.round(level)));
    this.playerWins = Math.max(0, Math.round(wins));
    this.unlockedCombos =
      unlockedCombos.length > 0 ? [...unlockedCombos] : [...STARTER_COMBOS];
    this.selectedComboStyle = selectedStyle;
    this.attackEvolutions = { ...DEFAULT_ATTACK_EVOLUTIONS, ...attackEvolutions };
    this.unlockedSkills = [...unlockedSkills];
    this.comboCycleIdx = 0;
    this.activeComboId =
      selectedStyle !== 'auto' && this.unlockedCombos.includes(selectedStyle)
        ? selectedStyle
        : this.unlockedCombos[0];

    if (this.player) {
      this.player.level = this.playerLevel;
      this.player.visualTier = getVisualTierForLevel(this.playerLevel);
      const nextMax = getPlayerMaxHp(this.playerLevel, this.unlockedSkills);
      if (this.phase === 'MENU') {
        this.player.maxHp = nextMax;
        this.player.hp = nextMax;
      } else if (nextMax !== this.player.maxHp) {
        const delta = Math.max(0, nextMax - this.player.maxHp);
        this.player.maxHp = nextMax;
        this.player.hp = Math.min(nextMax, this.player.hp + delta);
      }
    }
    this.emitHud();
  }

  public setLanguage(lang: LanguageCode): void {
    this.language = lang;
    this.emitHud();
  }

  public setAnalogMove(x: number, z: number): void {
    const len = Math.hypot(x, z);
    if (len > 1) {
      this.analogMoveX = x / len;
      this.analogMoveZ = z / len;
    } else {
      this.analogMoveX = x;
      this.analogMoveZ = z;
    }
  }

  private getCurrentChapterConfig() {
    return STORY_CHAPTERS.find((c) => c.chapter === this.storyChapter) ?? STORY_CHAPTERS[0];
  }

  private getOverdriveDuration(f: FighterRuntime): number {
    if (f.isPlayer && this.unlockedSkills.includes('omega_plating')) {
      return 18;
    }
    return 14;
  }

  private getEffectiveAiTuning(): DifficultyTuning {
    if (this.playMode === 'story') {
      const chap = this.getCurrentChapterConfig();
      const arch = ENEMY_ARCHETYPES[chap.archetype];
      const phaseBoost =
        this.opponent?.bossPhase === 3
          ? 0.2
          : this.opponent?.bossPhase === 2
            ? 0.1
            : 0;
      return {
        thinkMin: Math.max(0.11, arch.thinkMin * (1 - phaseBoost)),
        thinkMax: Math.max(0.2, arch.thinkMax * (1 - phaseBoost)),
        missBiasRad: arch.missBiasRad * (1 - phaseBoost),
        whiffChance: arch.whiffChance,
        evadeChance: Math.min(0.65, arch.evadeChance + phaseBoost * 0.4),
        blockChance: arch.blockChance,
        crouchChance: arch.crouchChance,
        jumpChance: arch.jumpChance,
        plasmaBias: arch.plasmaBias,
        lowBias: arch.lowBias + (this.opponent?.bossPhase === 2 ? 0.12 : 0),
        fearThreshold: arch.fearThreshold,
        speedFactor: arch.speedFactor + phaseBoost * 0.35,
        dmgFactor: arch.dmgFactor + phaseBoost * 0.45,
        aggression: Math.min(0.92, arch.aggression + phaseBoost * 0.5),
        allowCoreTransform: arch.allowCoreTransform || (this.opponent?.bossPhase ?? 1) >= 3,
        postAttackBreather: Math.max(0.12, arch.postAttackBreather * (1 - phaseBoost)),
        combos: arch.combos,
      };
    }

    const tier = getAiTierForWins(this.playerWins);
    const base = PROGRESSIVE_AI_TABLE[this.difficulty][1];
    const tierSpec = PROGRESSIVE_AI_TABLE[this.difficulty][tier];
    const pct = getAiEscalationPercent(this.playerWins, this.roundNumber);
    const scale = pct / 100;

    return {
      thinkMin: Math.max(0.11, base.thinkMin / (1 + scale * 0.72)),
      thinkMax: Math.max(0.19, base.thinkMax / (1 + scale * 0.72)),
      missBiasRad: Math.max(0.05, base.missBiasRad / (1 + scale * 0.8)),
      whiffChance: Math.max(0.04, base.whiffChance / (1 + scale * 0.85)),
      evadeChance: Math.min(0.58, base.evadeChance + scale * 0.22),
      blockChance: Math.min(0.56, base.blockChance + scale * 0.2),
      crouchChance: Math.min(0.42, base.crouchChance + scale * 0.16),
      jumpChance: Math.min(0.36, base.jumpChance + scale * 0.14),
      plasmaBias: Math.min(0.4, base.plasmaBias + scale * 0.08),
      lowBias: Math.min(0.4, base.lowBias + scale * 0.12),
      fearThreshold: Math.max(0.14, base.fearThreshold - scale * 0.2),
      speedFactor: Math.min(1.38, base.speedFactor * (1 + scale * 0.26)),
      dmgFactor: Math.min(1.65, base.dmgFactor * (1 + scale * 0.34)),
      aggression: Math.min(0.92, base.aggression + scale * 0.32),
      allowCoreTransform: base.allowCoreTransform || this.playerWins >= 3 || this.roundNumber >= 3,
      postAttackBreather: Math.max(0.12, base.postAttackBreather / (1 + scale * 0.75)),
      combos: tierSpec.combos,
    };
  }

  private initFighters(side: FighterId): void {
    this.selectedSide = side;
    const oppId: FighterId = side === 'lumen' ? 'umbra' : 'lumen';
    const chap = this.getCurrentChapterConfig();

    const pMaxHp = getPlayerMaxHp(this.playerLevel, this.unlockedSkills);
    const oMaxHp =
      this.playMode === 'story'
        ? Math.round(100 * chap.hpMultiplier)
        : getRingOpponentMaxHp(this.difficulty, this.playerWins);
    const oLevel =
      this.playMode === 'story'
        ? chap.recommendedLevel
        : Math.min(50, Math.max(1, 1 + Math.round(this.playerWins * 1.1)));

    const makeRuntime = (
      id: FighterId,
      isPlayer: boolean,
      maxHp: number,
      level: number,
    ): FighterRuntime => ({
      id,
      isPlayer,
      level,
      visualTier: getVisualTierForLevel(level),
      bossPhase: 1,
      hp: maxHp,
      maxHp,
      coreCharge: 0,
      form: 'robot',
      formTimer: 0,
      x: isPlayer ? -3.2 : 3.2,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: isPlayer ? 1 : -1,
      aimAngle: isPlayer ? Math.PI / 2 : -Math.PI / 2,
      action: 'idle',
      comboId: 'one_two',
      activeStrikes: ['jab', 'cross'],
      strikeWindows: [0.16, 0.46],
      stageCueIdx: 0,
      actionTimer: 0,
      actionDuration: 0.3,
      hitRegistered: false,
      comboHitStage: 0,
      cooldownMelee: 0,
      cooldownPlasma: 0,
      cooldownWhip: 0,
      cooldownDash: 0,
      cooldownJump: 0,
      comboCount: 0,
      comboDecayTimer: 0,
      roundsWon: 0,
      isBlocking: false,
      isCrouching: false,
      posture: 100,
      legStaggerTimer: 0,
      guardBrokenTimer: 0,
      evadeStreak: 0,
      evadeBonusCooldown: 0,
      regenFraction: 0,
      isRegenerating: false,
      regenPulseTimer: 0,
      clinchAttemptsThisRound: 0,
      clinchSucceeded: false,
      clinchKneeApplied: false,
      clinchCooldown: 0,
      aiThinkTimer: 0.25,
      aiBlockTimer: 0,
      aiCrouchTimer: 0,
      aiFearTimer: 0,
      aiBurstCount: 0,
      aiStrafeDir: 1,
      aiMood: 'stalk',
      recentHitsTaken: 0,
      hitFlashTimer: 0,
      rig: id === 'lumen' ? this.lumenRig : this.umbraRig,
    });

    this.player = makeRuntime(side, true, pMaxHp, this.playerLevel);
    this.opponent = makeRuntime(oppId, false, oMaxHp, oLevel);
    this.syncRigTransforms();
  }

  private syncRigTransforms(): void {
    if (this.phase === 'MENU') {
      this.lumenRig.root.position.set(-1.65, 0, 0.55);
      this.lumenRig.root.rotation.y = Math.PI * 0.24;
      this.umbraRig.root.position.set(1.65, 0, 0.55);
      this.umbraRig.root.rotation.y = -Math.PI * 0.24;
      return;
    }
    [this.player, this.opponent].forEach((f) => {
      f.rig.root.position.set(f.x, 0, f.z);
      f.rig.root.rotation.y = f.aimAngle;
    });
  }

  private setupListeners(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.onContextIssue(true);
  };

  private handleContextRestored = (): void => {
    this.onContextIssue(false);
  };

  private isPlayerHoldingCrouch(): boolean {
    return (
      this.keys.has('ControlLeft') ||
      this.keys.has('ControlRight') ||
      this.keys.has('KeyC') ||
      this.virtualInput.crouch
    );
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
      return;
    }

    const code = e.code;
    if (
      ['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ControlLeft', 'ControlRight'].includes(
        code,
      )
    ) {
      e.preventDefault();
    }
    if (!this.keys.has(code)) {
      this.keys.add(code);
      this.handleDiscreteKey(code);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleDiscreteKey(code: string): void {
    if (this.phase === 'TRAILER') {
      if (code === 'Escape' || code === 'Space' || code === 'Enter') {
        this.skipEventTrailer();
      }
      return;
    }

    if (code === 'Tab') {
      this.onToggleMoveGuide?.();
      return;
    }

    if (code === 'Escape') {
      if (this.moveGuideOpen) {
        return;
      }
      if (this.phase === 'FIGHTING') {
        this.setPaused(true);
      } else if (
        this.phase === 'PAUSED' ||
        this.phase === 'ROUND_INTRO' ||
        this.phase === 'ROUND_OVER' ||
        this.phase === 'MATCH_OVER'
      ) {
        this.returnToMenu();
      }
      return;
    }

    if (this.phase === 'ROUND_INTRO') {
      if (code === 'Space' || code === 'Enter' || code === 'KeyE' || code === 'KeyJ') {
        this.skipRoundIntro();
      }
      return;
    }

    if (this.phase !== 'FIGHTING') return;

    if (code.startsWith('Digit')) {
      const digit = Number(code.slice(5));
      const idx = digit === 0 ? 9 : digit - 1;
      if (idx >= 0 && idx < COMBO_CATALOG.length) {
        this.triggerPlayerCombo(COMBO_CATALOG[idx].id);
        return;
      }
    }

    if (code === 'KeyZ') {
      this.triggerPlayerCombo('switch_kick_cross');
      return;
    } else if (code === 'KeyX') {
      this.triggerPlayerCombo('spin_back_kick_combo');
      return;
    } else if (code === 'KeyB') {
      this.triggerPlayerCombo('question_mark_combo');
      return;
    }

    if (code === 'Space') {
      this.triggerJump(this.player);
    } else if (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyC') {
      if (this.player.y > 0.35 && this.unlockedSkills.includes('meteor_slam')) {
        this.triggerMeteorSlam(this.player);
      }
    } else if (code === 'KeyE' || code === 'KeyJ') {
      this.triggerContextualStrike(this.player);
    } else if (code === 'KeyU') {
      this.triggerLowKickButton(this.player);
    } else if (code === 'KeyI') {
      this.triggerMuayThaiButton(this.player);
    } else if (code === 'KeyO') {
      this.triggerRandomChain(this.player);
    } else if (code === 'KeyV') {
      this.triggerPlayerSlip();
    } else if (code === 'KeyK') {
      this.triggerAttack(this.player, 'plasma');
    } else if (code === 'KeyL') {
      this.triggerContextualKick(this.player);
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      if (this.isPlayerHoldingCrouch()) {
        this.triggerPlayerSlip();
      } else {
        this.triggerDash(this.player);
      }
    } else if (code === 'KeyQ') {
      this.triggerTransform(this.player);
    }
  }

  public skipRoundIntro(): void {
    if (this.phase !== 'ROUND_INTRO') return;
    const elapsedIntro = this.roundIntroDuration - this.phaseTimer;
    if (elapsedIntro < 0.45) return;
    this.phase = 'FIGHTING';
    this.phaseTimer = 0;
    const t = TRANSLATIONS[this.language].banners;
    this.setBanner(t.fight, t.fightSub, 'gold', 0.9);
    soundEngine.playRoundBell();
    this.emitHud();
  }

  public triggerPlayerCombo(comboId: ComboId): void {
    if (this.phase !== 'FIGHTING') return;
    if (!this.unlockedCombos.includes(comboId)) {
      this.onLockedComboAttempt?.(comboId);
      return;
    }
    this.triggerAttack(this.player, 'melee', comboId);
  }

  public triggerPlayerSlip(): void {
    if (this.phase !== 'FIGHTING') return;
    const strafe =
      this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.virtualInput.left
        ? -1
        : this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.virtualInput.right
          ? 1
          : this.playerSlipDir;
    this.playerSlipDir *= -1;
    this.triggerSlip(this.player, strafe);
  }

  public setVirtualInput(cmd: InputCommand, pressed: boolean): void {
    this.virtualInput[cmd] = pressed;
    if (
      pressed &&
      this.phase === 'ROUND_INTRO' &&
      (cmd === 'melee' || cmd === 'low_kick' || cmd === 'muay_thai' || cmd === 'random_chain' || cmd === 'jump')
    ) {
      this.skipRoundIntro();
      return;
    }
    if (pressed && this.phase === 'FIGHTING') {
      if (cmd === 'jump') this.triggerJump(this.player);
      else if (cmd === 'crouch' && this.player.y > 0.35 && this.unlockedSkills.includes('meteor_slam')) {
        this.triggerMeteorSlam(this.player);
      } else if (cmd === 'melee') this.triggerContextualStrike(this.player);
      else if (cmd === 'low_kick') this.triggerLowKickButton(this.player);
      else if (cmd === 'muay_thai') this.triggerMuayThaiButton(this.player);
      else if (cmd === 'random_chain') this.triggerRandomChain(this.player);
      else if (cmd === 'slip') this.triggerPlayerSlip();
      else if (cmd === 'plasma') this.triggerAttack(this.player, 'plasma');
      else if (cmd === 'whip') this.triggerContextualKick(this.player);
      else if (cmd === 'dash') {
        if (this.isPlayerHoldingCrouch()) this.triggerPlayerSlip();
        else this.triggerDash(this.player);
      } else if (cmd === 'transform') this.triggerTransform(this.player);
    }
  }

  public selectSide(side: FighterId): void {
    this.selectedSide = side;
    if (this.phase === 'MENU') {
      this.initFighters(side);
      this.emitHud();
    }
  }

  public startEventTrailer(returnToMenu = false, side?: FighterId): void {
    const chosen = side ?? this.selectedSide;
    this.initFighters(chosen);
    this.player.x = -2.45;
    this.player.z = 0;
    this.player.facing = 1;
    this.player.aimAngle = Math.PI / 2;
    this.opponent.x = 2.45;
    this.opponent.z = 0;
    this.opponent.facing = -1;
    this.opponent.aimAngle = -Math.PI / 2;
    this.clearEntities();

    this.phase = 'TRAILER';
    this.trailerTimer = 0;
    this.trailerAct = 1;
    this.lastTrailerCueAct = 1;
    this.trailerReturnToMenu = returnToMenu;
    this.bannerText = null;
    this.bannerSubtext = null;
    this.crowdMood = 'idle';
    this.crowdMoodTimer = 0;
    this.syncRigTransforms();

    this.arena.setExteriorVisible(true);
    this.camera.far = 220;
    this.camera.fov = 52;
    this.camera.updateProjectionMatrix();
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = 0.0072;
    }

    this.camPos.set(-26, 17, 68);
    this.camLook.set(0, 6.2, 22);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    soundEngine.unlock();
    soundEngine.setMusicTrack(1);
    soundEngine.startMusic();
    soundEngine.playTrailerCue(1);
    this.emitHud();
  }

  public skipEventTrailer(): void {
    if (this.phase !== 'TRAILER') return;
    this.arena.setExteriorVisible(false);
    this.camera.fov = 46;
    this.camera.far = 140;
    this.camera.updateProjectionMatrix();
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = 0.0112;
    }
    this.crowdMood = 'idle';
    this.crowdMoodTimer = 0;

    if (this.trailerReturnToMenu) {
      this.returnToMenu();
    } else {
      this.startMatch(this.selectedSide);
    }
  }

  public startMatch(side?: FighterId): void {
    const chosen = side ?? this.selectedSide;
    this.arena.setExteriorVisible(false);
    this.camera.fov = 46;
    this.camera.far = 140;
    this.camera.updateProjectionMatrix();
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = 0.0112;
    }
    this.initFighters(chosen);
    this.roundNumber = 1;
    this.comboCycleIdx = 0;
    this.stats = {
      damageDealt: 0,
      maxCombo: 0,
      transformsUsed: 0,
      blocksLanded: 0,
      xpEarned: 0,
    };
    this.matchWinnerId = null;
    this.winnerId = null;
    soundEngine.unlock();
    soundEngine.setMusicTrack(1);
    soundEngine.startMusic();
    this.startRound();
  }

  private startRound(): void {
    const pWins = this.player.roundsWon;
    const oWins = this.opponent.roundsWon;
    this.resetFighterForRound(this.player, -2.5, 1, pWins);
    this.resetFighterForRound(this.opponent, 2.5, -1, oWins);
    this.clearEntities();

    this.roundTimer = ROUND_TIME_SEC;
    this.roundDamageDealt = 0;
    this.crowdMood = 'idle';
    this.crowdMoodTimer = 0;
    this.roundEndedByKO = false;
    this.playerMeleeBuffer = false;
    this.playerBufferedCombo = undefined;
    this.playerBufferedSeq = undefined;
    this.playerStaggerCooldown = 0;
    this.phase = 'ROUND_INTRO';
    this.roundIntroDuration = this.roundNumber === 1 ? 2.4 : 3.2;
    this.phaseTimer = this.roundIntroDuration;
    this.winnerId = null;
    this.arena.setPlacardRound(this.roundNumber);

    if (this.roundNumber === 1) soundEngine.setMusicTrack(1);
    else if (this.roundNumber === 2) soundEngine.setMusicTrack(2);
    else soundEngine.setMusicTrack(3);

    const t = TRANSLATIONS[this.language].banners;
    this.setBanner(`${t.roundPrefix} ${this.roundNumber}`, t.readySub, 'gold', this.roundIntroDuration - 0.1);
    soundEngine.playRoundBell();
    this.emitHud();
  }

  private resetFighterForRound(
    f: FighterRuntime,
    x: number,
    facing: number,
    roundsWon: number,
  ): void {
    f.hp = f.maxHp;
    f.bossPhase = 1;
    f.coreCharge = Math.min(f.coreCharge, 35);
    if (this.roundNumber === 1) f.coreCharge = 0;
    f.form = 'robot';
    f.formTimer = 0;
    f.x = x;
    f.y = 0;
    f.z = 0;
    f.vx = 0;
    f.vy = 0;
    f.vz = 0;
    f.facing = facing;
    f.aimAngle = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
    f.action = 'idle';
    f.comboId = 'one_two';
    f.activeStrikes = ['jab', 'cross'];
    f.strikeWindows = [0.16, 0.46];
    f.stageCueIdx = 0;
    f.actionTimer = 0;
    f.hitRegistered = false;
    f.comboHitStage = 0;
    f.cooldownMelee = 0;
    f.cooldownPlasma = 0;
    f.cooldownWhip = 0;
    f.cooldownDash = 0;
    f.cooldownJump = 0;
    f.comboCount = 0;
    f.comboDecayTimer = 0;
    f.roundsWon = roundsWon;
    f.isBlocking = false;
    f.isCrouching = false;
    f.posture = 100;
    f.legStaggerTimer = 0;
    f.guardBrokenTimer = 0;
    f.evadeStreak = 0;
    f.evadeBonusCooldown = 0;
    f.regenFraction = 0;
    f.isRegenerating = false;
    f.regenPulseTimer = 0;
    f.clinchAttemptsThisRound = 0;
    f.clinchSucceeded = false;
    f.clinchKneeApplied = false;
    f.clinchCooldown = 0;
    const tuning = this.getEffectiveAiTuning();
    f.aiThinkTimer = Math.max(0.35, tuning.thinkMin);
    f.aiBlockTimer = 0;
    f.aiCrouchTimer = 0;
    f.aiFearTimer = 0;
    f.aiBurstCount = 0;
    f.aiMood = 'stalk';
    f.recentHitsTaken = 0;
    f.hitFlashTimer = 0;
  }

  private clearEntities(): void {
    this.projectiles.forEach((p) => {
      p.active = false;
      p.mesh.visible = false;
    });
    this.shockwaves.forEach((s) => {
      s.active = false;
      s.mesh.visible = false;
    });
    this.slashArcMesh.visible = false;
  }

  public setPaused(paused: boolean): void {
    if (paused && this.phase === 'FIGHTING') {
      this.phase = 'PAUSED';
      this.emitHud();
    } else if (!paused && this.phase === 'PAUSED') {
      this.phase = 'FIGHTING';
      this.clock.getDelta();
      this.emitHud();
    }
  }

  public returnToMenu(): void {
    this.phase = 'MENU';
    this.arena.setExteriorVisible(false);
    this.camera.fov = 46;
    this.camera.far = 140;
    this.camera.updateProjectionMatrix();
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = 0.0112;
    }
    this.clearEntities();
    this.initFighters(this.selectedSide);
    this.bannerText = null;
    this.emitHud();
  }

  private setBanner(
    text: string,
    subtext: string | null,
    accent: 'light' | 'dark' | 'gold',
    duration: number,
  ): void {
    this.bannerText = text;
    this.bannerSubtext = subtext;
    this.bannerAccent = accent;
    this.bannerTimer = duration;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    const pr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(pr);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const rawDt = Math.min(this.clock.getDelta(), 0.05);
      this.step(rawDt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private step(rawDt: number): void {
    if (this.phase === 'PAUSED') return;

    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= rawDt;
      if (this.slowMoTimer <= 0) {
        this.slowMoScale = 1;
      }
    }
    const dt = rawDt * this.slowMoScale;
    this.elapsed += dt;

    if (this.crowdMoodTimer > 0) {
      this.crowdMoodTimer -= rawDt;
      if (this.crowdMoodTimer <= 0) {
        // Crowd always calms down and sits back down once the ovation/cheer window finishes
        this.crowdMood = 'idle';
      }
    }

    // Update zero-allocation Referee & Scoreboard state for arena scene
    const winnerRuntime = this.winnerId === this.player.id ? this.player : this.opponent;
    const loserRuntime = this.winnerId === this.player.id ? this.opponent : this.player;
    const lumenRt = this.player.id === 'lumen' ? this.player : this.opponent;
    const umbraRt = this.player.id === 'umbra' ? this.player : this.opponent;
    this.refState.phase = this.phase;
    this.refState.roundNumber = this.roundNumber;
    this.refState.introProgress =
      this.phase === 'ROUND_INTRO'
        ? THREE.MathUtils.clamp(1 - this.phaseTimer / Math.max(this.roundIntroDuration, 0.1), 0, 1)
        : 0;
    this.refState.winnerId = this.winnerId;
    this.refState.playerX = this.phase === 'MENU' ? -1.65 : this.player.x;
    this.refState.playerZ = this.phase === 'MENU' ? 0.55 : this.player.z;
    this.refState.opponentX = this.phase === 'MENU' ? 1.65 : this.opponent.x;
    this.refState.opponentZ = this.phase === 'MENU' ? 0.55 : this.opponent.z;
    this.refState.winnerX = winnerRuntime.x;
    this.refState.winnerZ = winnerRuntime.z;
    this.refState.loserX = loserRuntime.x;
    this.refState.loserZ = loserRuntime.z;
    this.refState.isKO = this.roundEndedByKO;
    this.refState.roundOverProgress =
      this.phase === 'ROUND_OVER'
        ? THREE.MathUtils.clamp(1 - this.phaseTimer / Math.max(this.roundOverDuration, 0.1), 0, 1)
        : this.phase === 'MATCH_OVER'
          ? 1
          : 0;
    this.refState.timerSec = this.roundTimer;
    this.refState.lumenRounds = lumenRt.roundsWon;
    this.refState.umbraRounds = umbraRt.roundsWon;
    this.refState.lumenStreak = this.roundWinStreak.lumen;
    this.refState.umbraStreak = this.roundWinStreak.umbra;

    this.arena.update(dt, this.elapsed, this.crowdMood, this.refState);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= rawDt;
      if (this.bannerTimer <= 0) {
        this.bannerText = null;
        this.bannerSubtext = null;
      }
    }

    if (this.phase === 'MENU') {
      this.updateMenuCamera(dt);
      this.updateRigs(dt);
      this.updateParticles(dt);
      return;
    }

    if (this.phase === 'TRAILER') {
      this.trailerTimer += rawDt;
      const act: 1 | 2 | 3 | 4 =
        this.trailerTimer < 7
          ? 1
          : this.trailerTimer < 14
            ? 2
            : this.trailerTimer < 21
              ? 3
              : 4;
      this.trailerAct = act;
      if (act !== this.lastTrailerCueAct) {
        this.lastTrailerCueAct = act;
        soundEngine.playTrailerCue(act);
        if (act === 4) {
          this.crowdMood = 'cheering';
          this.crowdMoodTimer = 7.2;
        }
      }
      if (this.trailerTimer >= this.trailerDuration) {
        this.skipEventTrailer();
        return;
      }
      this.updateTrailerCamera(dt);
      this.updateRigs(dt);
      this.updateParticles(dt);
      this.emitHudThrottled(rawDt);
      return;
    }

    if (this.phase === 'ROUND_INTRO') {
      this.phaseTimer -= rawDt;
      if (this.phaseTimer <= 0) {
        this.phase = 'FIGHTING';
        const t = TRANSLATIONS[this.language].banners;
        this.setBanner(t.fight, t.fightSub, 'gold', 0.9);
      }
      this.updateCombatCamera(dt);
      this.updateRigs(dt);
      this.updateParticles(dt);
      this.emitHudThrottled(rawDt);
      return;
    }

    if (this.phase === 'FIGHTING') {
      this.roundTimer = Math.max(0, this.roundTimer - dt);
      if (this.roundTimer <= 0) {
        this.resolveTimeOver();
      } else {
        this.updatePlayerInput(dt);
        this.updateAI(dt);
        this.updateFighterPhysics(this.player, this.opponent, dt);
        this.updateFighterPhysics(this.opponent, this.player, dt);
        this.updateProjectiles(dt);
      }
    } else if (this.phase === 'ROUND_OVER') {
      [this.player, this.opponent].forEach((f) => {
        if (f.hitFlashTimer > 0) f.hitFlashTimer = Math.max(0, f.hitFlashTimer - dt);
        if (f.action === 'ko') {
          f.actionTimer = Math.min(f.actionDuration, f.actionTimer + dt);
          f.x = THREE.MathUtils.clamp(f.x + f.vx * dt, -6.4, 6.4);
          f.z = THREE.MathUtils.clamp(f.z + f.vz * dt, -4.4, 4.4);
          const drag = Math.exp(-3.6 * dt);
          f.vx *= drag;
          f.vz *= drag;
          const koProg = f.actionTimer / Math.max(f.actionDuration, 0.01);
          if (koProg >= 0.64 && !this.koShockwaveFired) {
            this.koShockwaveFired = true;
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.34);
            this.spawnShockwave(f.x, f.z, 0x94a3b8, 3.8, 0.48);
          }
        }
      });

      this.phaseTimer -= rawDt;
      if (this.phaseTimer <= 0) {
        if (this.player.roundsWon >= 2 || this.opponent.roundsWon >= 2) {
          this.phase = 'MATCH_OVER';
          this.matchWinnerId = this.player.roundsWon >= 2 ? this.player.id : this.opponent.id;
          const won = this.matchWinnerId === this.player.id;
          const matchBonus = won
            ? this.difficulty === 'hard'
              ? 45
              : this.difficulty === 'normal'
                ? 30
                : 20
            : 12;
          this.stats.xpEarned += matchBonus;
          this.crowdMood = 'applause';
          this.crowdMoodTimer = 3.2;
          soundEngine.playVictory();
          soundEngine.playCrowdApplause(true);
          this.emitHud();
          this.onMatchOver?.(
            won,
            this.difficulty,
            this.playMode,
            this.storyChapter,
            matchBonus,
          );
        } else {
          this.roundNumber++;
          this.startRound();
        }
      }
    }

    this.updateCombatCamera(dt);
    this.updateRigs(dt);
    this.updateParticles(dt);
    this.updateShockwaves(dt);
    this.updateSlashArc(dt);
    this.emitHudThrottled(rawDt);
  }

  private updateMenuCamera(dt: number): void {
    const focusX = this.selectedSide === 'lumen' ? -0.95 : 0.95;
    const angle = this.elapsed * 0.32;
    const desiredX = focusX + Math.sin(angle) * 1.15;
    const desiredZ = 5.85 + Math.cos(angle) * 0.45;

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 4.5, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, 2.04, 4.5, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 4.5, dt);

    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, focusX * 0.85, 4.5, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, 1.36, 4.5, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, 0.35, 4.5, dt);

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  private updateTrailerCamera(dt: number): void {
    const t = this.trailerTimer;
    const smooth01 = (v: number): number => {
      const c = THREE.MathUtils.clamp(v, 0, 1);
      return c * c * (3 - 2 * c);
    };

    let desX = 0;
    let desY = 2.4;
    let desZ = 10;
    let lookX = 0;
    let lookY = 1.5;
    let lookZ = 0;
    let desFov = 46;
    let dampSpeed = 6.0;

    if (t < 7) {
      // Act 1 (0-7s): Aerial orbit & zoom onto illuminated Felis Prime Arena + skyline searchlights
      const u = smooth01(t / 7);
      desX = THREE.MathUtils.lerp(-26, 18, u);
      desY = THREE.MathUtils.lerp(17, 12, u);
      desZ = THREE.MathUtils.lerp(68, 54, u);
      lookX = 0;
      lookY = THREE.MathUtils.lerp(6.2, 7.6, u);
      lookZ = THREE.MathUtils.lerp(22, 24, u);
      desFov = THREE.MathUtils.lerp(52, 44, u);
      dampSpeed = 5.5;
    } else if (t < 14) {
      // Act 2 (7-14s): Boulevard & plaza promenade tracking shot past cyber-cars, ticket booths & queues
      const u = smooth01((t - 7) / 7);
      desX = THREE.MathUtils.lerp(-14, 5.5, u);
      desY = THREE.MathUtils.lerp(1.9, 2.35, u);
      desZ = THREE.MathUtils.lerp(49, 35.5, u);
      lookX = THREE.MathUtils.lerp(-2.2, 0.4, u);
      lookY = THREE.MathUtils.lerp(0.85, 1.55, u);
      lookZ = THREE.MathUtils.lerp(31, 25.5, u);
      desFov = THREE.MathUtils.lerp(44, 42, u);
      dampSpeed = 6.2;
    } else if (t < 21) {
      // Act 3 (14-21s): Telephoto zoom onto LUMEN vs UMBRA facade poster, then glide into open portal
      if (t < 18) {
        const u = smooth01((t - 14) / 4);
        desX = THREE.MathUtils.lerp(5.5, 0, u);
        desY = THREE.MathUtils.lerp(2.35, 8.1, u);
        desZ = THREE.MathUtils.lerp(35.5, 34.0, u);
        lookX = 0;
        lookY = THREE.MathUtils.lerp(2.0, 11.8, u);
        lookZ = 27.4;
        desFov = THREE.MathUtils.lerp(42, 32, u);
        dampSpeed = 7.0;
      } else {
        const u = smooth01((t - 18) / 3);
        desX = 0;
        desY = THREE.MathUtils.lerp(8.1, 2.72, u);
        desZ = THREE.MathUtils.lerp(34.0, 15.2, u);
        lookX = 0;
        lookY = THREE.MathUtils.lerp(11.8, 2.25, u);
        lookZ = THREE.MathUtils.lerp(24.0, 1.2, u);
        desFov = THREE.MathUtils.lerp(32, 54, u);
        dampSpeed = 9.5;
      }
    } else {
      // Act 4 (21-28s): Sweep across cheering diverse arena crowd & jumbotron down to ring face-off
      const u = smooth01((t - 21) / 7);
      desX = Math.sin(u * Math.PI) * 3.1;
      desY = THREE.MathUtils.lerp(5.2, 2.28, u);
      desZ = THREE.MathUtils.lerp(13.6, 7.65, u);
      lookX = 0;
      lookY = THREE.MathUtils.lerp(2.6, 1.32, u);
      lookZ = THREE.MathUtils.lerp(-2.4, 0.35, u);
      desFov = THREE.MathUtils.lerp(54, 46, u);
      dampSpeed = 6.5;
    }

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desX, dampSpeed, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desY, dampSpeed, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desZ, dampSpeed, dt);

    this.camLook.x = THREE.MathUtils.damp(this.camLook.x, lookX, dampSpeed + 1, dt);
    this.camLook.y = THREE.MathUtils.damp(this.camLook.y, lookY, dampSpeed + 1, dt);
    this.camLook.z = THREE.MathUtils.damp(this.camLook.z, lookZ, dampSpeed + 1, dt);

    if (Math.abs(this.camera.fov - desFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, desFov, 7.5, dt);
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  private updateCombatCamera(dt: number): void {
    if (this.phase === 'ROUND_INTRO') {
      // Showcase camera framing the cyber-cat Ring Girl strutting in front of cornered fighters
      const introSweep = THREE.MathUtils.clamp(
        1 - this.phaseTimer / Math.max(this.roundIntroDuration, 0.1),
        0,
        1,
      );
      const panX = THREE.MathUtils.lerp(-1.2, 1.2, introSweep);
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, panX * 0.45, 4.5, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, 2.28, 4.5, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, 7.65, 4.5, dt);
      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, panX * 0.55, 5.5, dt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, 1.38, 5.5, dt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, 0.85, 5.5, dt);
    } else if (this.phase === 'MATCH_OVER' || this.phase === 'ROUND_OVER') {
      const victor = this.winnerId === this.player.id ? this.player : this.opponent;
      const orbit = this.elapsed * 0.95;
      const desiredX = victor.x + Math.sin(orbit) * 3.05;
      const desiredZ = victor.z + Math.cos(orbit) * 3.05;
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 4.5, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, 1.95 + victor.y * 0.5, 4.5, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 4.5, dt);
      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, victor.x, 6, dt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, 1.3 + victor.y * 0.5, 6, dt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, victor.z, 6, dt);
    } else {
      const midX = (this.player.x + this.opponent.x) * 0.5;
      const midZ = (this.player.z + this.opponent.z) * 0.5;
      const midY = (this.player.y + this.opponent.y) * 0.35;
      const dist = Math.hypot(this.player.x - this.opponent.x, this.player.z - this.opponent.z);
      const zoomZ = THREE.MathUtils.clamp(5.2 + dist * 0.44, 5.4, 8.6);
      const zoomY = THREE.MathUtils.clamp(2.15 + dist * 0.12 + midY, 2.2, 3.45);

      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, midX * 0.82, 7.5, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, zoomY, 6.5, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, midZ + zoomZ, 6.5, dt);

      this.camLook.x = THREE.MathUtils.damp(this.camLook.x, midX, 8.5, dt);
      this.camLook.y = THREE.MathUtils.damp(this.camLook.y, 1.28 + midY * 0.45, 8.5, dt);
      this.camLook.z = THREE.MathUtils.damp(this.camLook.z, midZ * 0.4, 8.5, dt);
    }

    let sx = 0;
    let sy = 0;
    if (this.shakeIntensity > 0.005) {
      sx = (Math.random() - 0.5) * this.shakeIntensity;
      sy = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 12, dt);
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook);

    this.arena.playerPointLight.color.setHex(
      this.player.isRegenerating ? 0x10b981 : FIGHTER_PROFILES[this.player.id].glowHex,
    );
    this.arena.playerPointLight.position.set(this.player.x, 2.2 + this.player.y, this.player.z + 1.1);
    this.arena.opponentPointLight.color.setHex(
      this.opponent.isRegenerating ? 0x10b981 : FIGHTER_PROFILES[this.opponent.id].glowHex,
    );
    this.arena.opponentPointLight.position.set(this.opponent.x, 2.2 + this.opponent.y, this.opponent.z + 1.1);
  }

  private updatePlayerInput(dt: number): void {
    const f = this.player;
    const locked = [
      'melee',
      'air_strike',
      'crouch_sweep',
      'meteor_slam',
      'plasma',
      'whip',
      'clinch_knee',
      'clinched',
      'clinch_escape',
      'hit',
      'transform',
      'ko',
      'dash',
      'slip',
    ].includes(f.action);

    // Shield / Guard is now KeyF or touch button 'block' (disabled during Guard Break)
    const blocking = (this.keys.has('KeyF') || this.virtualInput.block) && f.guardBrokenTimer <= 0;
    const crouching = this.isPlayerHoldingCrouch() && f.y <= 0.08;

    f.isCrouching =
      crouching &&
      !['melee', 'dash', 'slip', 'whip', 'clinch_knee', 'clinched', 'clinch_escape', 'hit', 'ko', 'transform'].includes(
        f.action,
      );
    f.isBlocking = blocking && !locked && f.y <= 0.08;

    if (f.isBlocking) {
      f.action = 'block';
      f.vx = THREE.MathUtils.damp(f.vx, 0, 16, dt);
      f.vz = THREE.MathUtils.damp(f.vz, 0, 16, dt);
      return;
    }

    if (locked) return;

    if (f.isCrouching) {
      f.action = 'crouch';
      f.vx = THREE.MathUtils.damp(f.vx, 0, 16, dt);
      f.vz = THREE.MathUtils.damp(f.vz, 0, 16, dt);
      return;
    }

    let moveX = this.analogMoveX;
    let moveZ = this.analogMoveZ;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.virtualInput.left) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.virtualInput.right) moveX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.virtualInput.up) moveZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.virtualInput.down) moveZ += 1;

    const speedMult = f.form === 'beast' ? 1.35 : f.form === 'hybrid' ? 1.18 : 1.0;
    const staggerMult = f.legStaggerTimer > 0 ? 0.68 : 1.0;
    const airFactor = f.y > 0.1 ? 0.78 : 1.0;
    const speed = FIGHTER_PROFILES[f.id].speedBase * speedMult * staggerMult * airFactor;

    const len = Math.hypot(moveX, moveZ);
    if (len > 0.14) {
      const clampedMag = Math.min(1, len);
      f.vx = (moveX / len) * speed * clampedMag;
      f.vz = (moveZ / len) * speed * 0.82 * clampedMag;
      if (f.y <= 0.08) f.action = 'move';
    } else {
      f.vx = THREE.MathUtils.damp(f.vx, 0, f.y > 0.08 ? 4 : 15, dt);
      f.vz = THREE.MathUtils.damp(f.vz, 0, f.y > 0.08 ? 4 : 15, dt);
      if (f.y <= 0.08) f.action = 'idle';
    }
  }

  private updateAI(dt: number): void {
    const ai = this.opponent;
    const target = this.player;
    const tuning = this.getEffectiveAiTuning();
    const locked = [
      'melee',
      'air_strike',
      'crouch_sweep',
      'meteor_slam',
      'plasma',
      'whip',
      'clinch_knee',
      'clinched',
      'clinch_escape',
      'hit',
      'transform',
      'ko',
      'dash',
      'slip',
    ].includes(ai.action);

    if (ai.aiBlockTimer > 0) ai.aiBlockTimer = Math.max(0, ai.aiBlockTimer - dt);
    if (ai.aiCrouchTimer > 0) ai.aiCrouchTimer = Math.max(0, ai.aiCrouchTimer - dt);
    if (ai.aiFearTimer > 0) ai.aiFearTimer = Math.max(0, ai.aiFearTimer - dt);

    ai.isCrouching = ai.aiCrouchTimer > 0 && ai.y <= 0.08 && !locked;

    // 3-Phase Boss transitions (Story Chapters 5 & 10)
    const chap = this.getCurrentChapterConfig();
    if (this.playMode === 'story' && chap.isBoss && ai.hp > 0) {
      const hpRatio = ai.hp / ai.maxHp;
      if (hpRatio <= 0.3 && ai.bossPhase < 3) {
        ai.bossPhase = 3;
        ai.coreCharge = 100;
        ai.form = chap.archetype === 'boss_omega' ? 'hybrid' : 'beast';
        ai.formTimer = 28;
        this.spawnShockwave(ai.x, ai.z, 0xef4444, 5.2, 0.55);
        soundEngine.playTransform(ai.form);
        this.setBanner(TRANSLATIONS[this.language].banners.bossPhase3, null, 'dark', 1.3);
      } else if (hpRatio <= 0.65 && ai.bossPhase < 2) {
        ai.bossPhase = 2;
        this.spawnShockwave(ai.x, ai.z, 0xfbbf24, 4.2, 0.45);
        this.setBanner(TRANSLATIONS[this.language].banners.bossPhase2, null, 'gold', 1.2);
      }
    }

    if (tuning.allowCoreTransform && !locked && ai.coreCharge >= 100 && ai.form === 'robot') {
      ai.isBlocking = false;
      ai.isCrouching = false;
      this.triggerTransform(ai);
      return;
    }

    const dx = target.x - ai.x;
    const dz = target.z - ai.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const dirX = dx / dist;
    const dirZ = dz / dist;
    const perpX = -dirZ;
    const perpZ = dirX;

    const hpRatio = ai.hp / ai.maxHp;
    if (
      !locked &&
      ai.aiFearTimer <= 0 &&
      ((target.form !== 'robot' && dist < 4.5 && Math.random() < 0.03) ||
        (hpRatio < tuning.fearThreshold && target.action === 'melee' && dist < 3.2))
    ) {
      ai.aiFearTimer = 0.95 + Math.random() * 0.65;
    }

    ai.aiThinkTimer -= dt;
    if (ai.aiThinkTimer <= 0) {
      ai.aiThinkTimer =
        tuning.thinkMin + Math.random() * (tuning.thinkMax - tuning.thinkMin);

      if (ai.aiBlockTimer <= 0) ai.isBlocking = false;

      if (!locked && ai.y <= 0.08) {
        const playerAttacking =
          target.action === 'melee' ||
          target.action === 'whip' ||
          target.action === 'plasma' ||
          target.action === 'crouch_sweep';

        // Vertical AI reaction: Jump over low kicks / double roundhouse or Crouch under high plasma
        if (
          (target.comboId === 'low_kick_combo' ||
            target.comboId === 'double_roundhouse' ||
            target.action === 'crouch_sweep') &&
          target.action === 'melee' &&
          dist < 3.1 &&
          Math.random() < tuning.jumpChance &&
          ai.cooldownJump <= 0
        ) {
          ai.aiMood = 'evade';
          this.triggerJump(ai);
          if (Math.random() < 0.55) {
            setTimeout(() => {
              if (this.phase === 'FIGHTING' && ai.y > 0.25) {
                this.triggerContextualStrike(ai);
              }
            }, 220);
          }
          return;
        }

        const incomingPlasma = this.projectiles.some(
          (p) => p.active && p.ownerIsPlayer && Math.hypot(p.x - ai.x, p.z - ai.z) < 3.6,
        );
        if (incomingPlasma && Math.random() < tuning.crouchChance) {
          ai.aiMood = 'evade';
          ai.aiCrouchTimer = 0.48;
          ai.isCrouching = true;
          return;
        }

        if (ai.aiFearTimer > 0 && ai.guardBrokenTimer <= 0) {
          ai.aiMood = 'intimidated';
          if (playerAttacking && dist < 3.3) {
            if (Math.random() < tuning.evadeChance && ai.cooldownDash <= 0) {
              this.triggerSlip(ai, ai.aiStrafeDir);
              return;
            }
            if (Math.random() < tuning.blockChance + 0.14) {
              ai.isBlocking = true;
              ai.aiBlockTimer = 0.34;
              ai.action = 'block';
              return;
            }
          } else if (dist < 2.2 && ai.cooldownDash <= 0 && Math.random() < 0.38) {
            this.triggerDashToward(ai, -dirX, -dirZ);
            return;
          }
        } else if (playerAttacking && dist < 4.3 && ai.guardBrokenTimer <= 0) {
          const r = Math.random();
          if (r < tuning.evadeChance && ai.cooldownDash <= 0) {
            ai.aiMood = 'evade';
            this.triggerSlip(ai, ai.aiStrafeDir);
            return;
          }
          if (r < tuning.evadeChance + tuning.blockChance) {
            ai.aiMood = 'evade';
            ai.isBlocking = true;
            ai.aiBlockTimer = 0.32 + Math.random() * 0.2;
            ai.action = 'block';
            return;
          }
        }

        if (!ai.isBlocking && ai.aiFearTimer <= 0) {
          const attackRoll = Math.random();
          const idealRange = 2.48;

          if (dist <= idealRange + 0.45) {
            if (attackRoll < tuning.aggression && ai.cooldownMelee <= 0) {
              ai.aiMood = 'attack';
              if (Math.random() < tuning.lowBias) {
                ai.isCrouching = true;
                this.triggerContextualStrike(ai);
                ai.isCrouching = false;
              } else {
                const closeCombo = this.pickSmartAiCombo(tuning.combos, dist, target.isBlocking);
                const mixMode =
                  Math.random() < tuning.lowBias
                    ? 'kick_mix'
                    : Math.random() < 0.28
                      ? 'muay_thai_mix'
                      : 'full';
                const mixedSeq = generateMixedStrikeSequence(
                  mixMode,
                  dist,
                  target.isBlocking,
                  ai.lastMixedSequence,
                );
                ai.lastMixedSequence = mixedSeq;
                this.triggerAttack(ai, 'melee', closeCombo, mixedSeq);
              }
              ai.aiThinkTimer = Math.max(ai.aiThinkTimer, tuning.postAttackBreather);
              return;
            }
            if (attackRoll < tuning.aggression + 0.15 && ai.cooldownWhip <= 0) {
              ai.aiMood = 'attack';
              this.triggerAttack(ai, 'whip');
              ai.aiThinkTimer = Math.max(ai.aiThinkTimer, tuning.postAttackBreather);
              return;
            }
            if (Math.random() < 0.16 && ai.cooldownJump <= 0 && tuning.jumpChance > 0.12) {
              this.triggerJump(ai);
              return;
            }
            ai.aiMood = 'stalk';
          } else if (dist < 4.5) {
            if (attackRoll < tuning.plasmaBias && ai.cooldownPlasma <= 0) {
              ai.aiMood = 'attack';
              this.triggerAttack(ai, 'plasma');
              ai.aiThinkTimer = Math.max(ai.aiThinkTimer, tuning.postAttackBreather);
              return;
            }
            if (attackRoll < tuning.plasmaBias + 0.35 * tuning.aggression && ai.cooldownDash <= 0) {
              ai.aiMood = 'attack';
              this.triggerDashToward(ai, dirX, dirZ);
              return;
            }
            ai.aiMood = 'stalk';
          } else {
            if (attackRoll < tuning.plasmaBias + 0.25 && ai.cooldownPlasma <= 0) {
              ai.aiMood = 'attack';
              this.triggerAttack(ai, 'plasma');
              ai.aiThinkTimer = Math.max(ai.aiThinkTimer, tuning.postAttackBreather);
              return;
            }
            ai.aiMood = 'stalk';
          }
        }

        if (Math.random() < 0.38) {
          ai.aiStrafeDir = Math.random() < 0.5 ? 1 : -1;
        }
      }
    }

    if (locked || ai.isBlocking || ai.isCrouching) {
      if (ai.isBlocking || ai.isCrouching) {
        ai.vx = THREE.MathUtils.damp(ai.vx, 0, 14, dt);
        ai.vz = THREE.MathUtils.damp(ai.vz, 0, 14, dt);
        if (ai.isCrouching && !ai.isBlocking) ai.action = 'crouch';
      }
      return;
    }

    const speedMult = ai.form === 'beast' ? 1.32 : ai.form === 'hybrid' ? 1.15 : 1.0;
    const staggerMult = ai.legStaggerTimer > 0 ? 0.68 : 1.0;
    const speed = FIGHTER_PROFILES[ai.id].speedBase * speedMult * staggerMult * tuning.speedFactor;

    // Realistic ring-craft footwork: avoid backing into corner wall, pivot angles smoothly
    const nearEdge = Math.abs(ai.x) > ARENA_X_LIMIT - 1.2 || Math.abs(ai.z) > ARENA_Z_LIMIT - 0.7;
    const pivotBias = nearEdge ? 1.1 : 0.48;

    if (ai.aiFearTimer > 0) {
      ai.aiMood = 'intimidated';
      ai.vx = (-dirX * 0.68 + perpX * ai.aiStrafeDir * 0.72) * speed * 0.92;
      ai.vz = (-dirZ * 0.68 + perpZ * ai.aiStrafeDir * 0.72) * speed * 0.92;
      if (ai.y <= 0.08) ai.action = 'move';
    } else if (dist > 2.38) {
      ai.aiMood = 'stalk';
      ai.vx = (dirX * 0.9 + perpX * ai.aiStrafeDir * pivotBias) * speed;
      ai.vz = (dirZ * 0.9 + perpZ * ai.aiStrafeDir * pivotBias) * speed;
      if (ai.y <= 0.08) ai.action = 'move';
    } else if (dist < 1.35) {
      ai.aiMood = 'evade';
      ai.vx = (-dirX * 0.5 + perpX * ai.aiStrafeDir * 0.85) * speed;
      ai.vz = (-dirZ * 0.5 + perpZ * ai.aiStrafeDir * 0.85) * speed;
      if (ai.y <= 0.08) ai.action = 'move';
    } else {
      ai.aiMood = 'stalk';
      ai.vx = (perpX * ai.aiStrafeDir * 0.82 + Math.sin(this.elapsed * 2.4) * dirX * 0.18) * speed * 0.62;
      ai.vz = (perpZ * ai.aiStrafeDir * 0.82 + Math.sin(this.elapsed * 2.4) * dirZ * 0.18) * speed * 0.62;
      if (ai.y <= 0.08) ai.action = 'move';
    }
  }

  private triggerJump(f: FighterRuntime): void {
    if (
      f.y > 0.06 ||
      f.cooldownJump > 0 ||
      ['hit', 'ko', 'transform', 'clinch_knee', 'clinched', 'clinch_escape'].includes(f.action)
    ) {
      return;
    }
    f.isBlocking = false;
    f.isCrouching = false;
    f.vy = JUMP_IMPULSE;
    f.y = 0.08;
    f.cooldownJump = 0.28;
    f.action = 'jump';
    soundEngine.playJump();
    this.spawnShockwave(f.x, f.z, FIGHTER_PROFILES[f.id].glowHex, 1.45, 0.22);
  }

  private triggerMeteorSlam(f: FighterRuntime): void {
    if (f.y <= 0.3 || f.action === 'meteor_slam' || ['hit', 'ko'].includes(f.action)) return;
    f.action = 'meteor_slam';
    f.actionTimer = 0;
    f.actionDuration = 0.45;
    f.vy = Math.min(f.vy, -15.5);
    soundEngine.playDash();
  }

  private triggerContextualStrike(f: FighterRuntime): void {
    if (f.y > 0.22) {
      this.triggerSpecialMelee(f, 'air_strike');
      return;
    }
    if (f.isCrouching) {
      this.triggerSpecialMelee(f, 'crouch_sweep');
      return;
    }
    if (f.isPlayer && this.selectedComboStyle !== 'auto' && this.unlockedCombos.includes(this.selectedComboStyle)) {
      this.triggerAttack(f, 'melee', this.selectedComboStyle);
      return;
    }
    const other = f.isPlayer ? this.opponent : this.player;
    const dist = Math.hypot(other.x - f.x, other.z - f.z);
    const seq = generateMixedStrikeSequence('full', dist, other.isBlocking, f.lastMixedSequence);
    f.lastMixedSequence = seq;
    this.triggerAttack(f, 'melee', undefined, seq);
  }

  private triggerLowKickButton(f: FighterRuntime): void {
    if (f.y > 0.22) {
      this.triggerSpecialMelee(f, 'air_strike');
      return;
    }
    if (f.isCrouching) {
      this.triggerSpecialMelee(f, 'crouch_sweep');
      return;
    }
    const other = f.isPlayer ? this.opponent : this.player;
    const dist = Math.hypot(other.x - f.x, other.z - f.z);
    const seq = generateMixedStrikeSequence('kick_mix', dist, other.isBlocking, f.lastMixedSequence);
    f.lastMixedSequence = seq;
    const kickPool: ComboId[] = ['switch_kick_cross', 'spin_back_kick_combo', 'question_mark_combo', 'low_kick_combo', 'double_roundhouse', 'high_kick_combo'];
    const refCombo = kickPool.find((c) => this.unlockedCombos.includes(c)) ?? 'switch_kick_cross';
    this.triggerAttack(f, 'melee', refCombo, seq);
  }

  private triggerMuayThaiButton(f: FighterRuntime): void {
    if (f.y > 0.22) {
      this.triggerSpecialMelee(f, 'air_strike');
      return;
    }
    const other = f.isPlayer ? this.opponent : this.player;
    const dist = Math.hypot(other.x - f.x, other.z - f.z);
    const seq = generateMixedStrikeSequence('muay_thai_mix', dist, other.isBlocking, f.lastMixedSequence);
    f.lastMixedSequence = seq;
    const refCombo: ComboId = this.unlockedCombos.includes('muay_thai_knee') ? 'muay_thai_knee' : 'muay_thai_elbows';
    this.triggerAttack(f, 'melee', refCombo, seq);
  }

  private triggerRandomChain(f: FighterRuntime): void {
    if (f.y > 0.22) {
      this.triggerSpecialMelee(f, 'air_strike');
      return;
    }
    const other = f.isPlayer ? this.opponent : this.player;
    const dist = Math.hypot(other.x - f.x, other.z - f.z);
    const seq = generateMixedStrikeSequence('full', dist, other.isBlocking, f.lastMixedSequence);
    f.lastMixedSequence = seq;
    const unlocked = this.unlockedCombos.length > 0 ? this.unlockedCombos : [...STARTER_COMBOS];
    const refCombo = unlocked[Math.floor(Math.random() * unlocked.length)] ?? 'one_two';
    this.triggerAttack(f, 'melee', refCombo, seq);
  }

  private pickSmartAiCombo(pool: ComboId[], dist: number, targetBlocking: boolean): ComboId {
    const safePool = pool.length > 0 ? pool : (['one_two'] as ComboId[]);
    const weighted: ComboId[] = [];
    safePool.forEach((id) => {
      const def = COMBO_BY_ID[id];
      weighted.push(id);
      if (dist > 2.35 && def.discipline === 'kickboxing') weighted.push(id);
      if (dist <= 2.25 && def.discipline === 'muay_thai') weighted.push(id);
      if (targetBlocking && (def.hitZones.includes('low') || def.hitZones.includes('overhead'))) {
        weighted.push(id);
      }
    });
    return weighted[Math.floor(Math.random() * weighted.length)] ?? safePool[0];
  }

  private triggerContextualKick(f: FighterRuntime): void {
    if (f.y > 0.22) {
      this.triggerSpecialMelee(f, 'air_strike');
      return;
    }
    if (f.isCrouching && f.isPlayer && this.unlockedSkills.includes('rising_uppercut')) {
      this.triggerAttack(f, 'melee', 'uppercut_hook');
      return;
    }
    this.triggerAttack(f, 'whip');
  }

  private triggerSpecialMelee(f: FighterRuntime, mode: 'air_strike' | 'crouch_sweep'): void {
    if (['hit', 'ko', 'transform', 'air_strike', 'crouch_sweep', 'slip'].includes(f.action)) return;
    if (f.cooldownMelee > 0.05) return;
    f.isBlocking = false;

    const other = f.isPlayer ? this.opponent : this.player;
    const dx = other.x - f.x;
    const dz = other.z - f.z;
    if (Math.hypot(dx, dz) > 0.05) {
      f.aimAngle = Math.atan2(dx, dz);
    }

    const fwdX = Math.sin(f.aimAngle);
    const fwdZ = Math.cos(f.aimAngle);

    f.action = mode;
    f.actionTimer = 0;
    f.actionDuration = mode === 'air_strike' ? 0.36 : 0.42;
    f.cooldownMelee = 0.38;
    f.hitRegistered = false;
    f.comboHitStage = 0;

    if (mode === 'crouch_sweep') {
      f.vx = fwdX * 3.4;
      f.vz = fwdZ * 3.4;
    } else {
      f.vx = fwdX * 4.5;
      f.vz = fwdZ * 4.5;
    }

    soundEngine.playMelee();
    this.showSlashArc(f, mode === 'crouch_sweep' ? 'low_kick_combo' : 'high_kick_combo');
  }

  private triggerSlip(f: FighterRuntime, strafeSign: number): void {
    const canCancelRecovery =
      f.isPlayer &&
      f.action === 'melee' &&
      f.actionTimer / Math.max(f.actionDuration, 0.01) >= 0.62;
    if (
      (!canCancelRecovery && ['hit', 'ko', 'transform', 'slip'].includes(f.action)) ||
      (!canCancelRecovery && f.cooldownDash > 0 && !f.isPlayer) ||
      (f.isPlayer && f.cooldownDash > 0.12 && !canCancelRecovery)
    ) {
      return;
    }

    f.isBlocking = false;
    const hasDuckRoll =
      f.isPlayer && this.unlockedSkills.includes('low_duck_roll') && this.isPlayerHoldingCrouch();
    if (f.isPlayer) {
      this.playerMeleeBuffer = false;
      this.playerBufferedCombo = undefined;
      this.playerBufferedSeq = undefined;
    }
    f.action = 'slip';
    f.actionTimer = 0;
    f.actionDuration = f.isPlayer ? (hasDuckRoll ? 0.48 : 0.42) : 0.34;
    f.cooldownDash = f.isPlayer ? 0.42 : 0.7;

    const fwdX = Math.sin(f.aimAngle);
    const fwdZ = Math.cos(f.aimAngle);
    const perpX = -fwdZ * strafeSign;
    const perpZ = fwdX * strafeSign;
    const speed = f.isPlayer ? (hasDuckRoll ? 11.4 : 9.8) : 8.8;
    f.vx = (perpX * 0.86 - fwdX * 0.34) * speed;
    f.vz = (perpZ * 0.86 - fwdZ * 0.34) * speed;
    soundEngine.playDash();
    this.spawnShockwave(f.x, f.z, FIGHTER_PROFILES[f.id].glowHex, 1.35, 0.22);
  }

  private triggerDashToward(f: FighterRuntime, dirX: number, dirZ: number): void {
    if (
      f.cooldownDash > 0 ||
      ['hit', 'ko', 'transform', 'clinch_knee', 'clinched', 'clinch_escape'].includes(f.action)
    ) {
      return;
    }
    f.isBlocking = false;
    f.isCrouching = false;
    f.action = 'dash';
    f.actionTimer = 0;
    f.actionDuration = 0.22;
    f.cooldownDash = f.isPlayer ? 0.52 : 0.78;
    const len = Math.hypot(dirX, dirZ) || 1;
    const boost = f.form === 'beast' ? 15.8 : 13.0;
    f.vx = (dirX / len) * boost;
    f.vz = (dirZ / len) * boost;
    soundEngine.playDash();
    this.spawnShockwave(f.x, f.z, FIGHTER_PROFILES[f.id].glowHex, 1.55, 0.24);
  }

  private triggerDash(f: FighterRuntime, dirOverride?: number): void {
    if (
      f.cooldownDash > 0 ||
      ['hit', 'ko', 'transform', 'clinch_knee', 'clinched', 'clinch_escape'].includes(f.action)
    ) {
      return;
    }
    let dirX = dirOverride ?? (f.isPlayer ? this.analogMoveX : 0);
    let dirZ = f.isPlayer ? this.analogMoveZ : 0;

    if (dirOverride === undefined) {
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.virtualInput.left) dirX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.virtualInput.right) dirX += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.virtualInput.up) dirZ -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.virtualInput.down) dirZ += 1;
      if (Math.hypot(dirX, dirZ) < 0.14) {
        dirX = Math.sin(f.aimAngle);
        dirZ = Math.cos(f.aimAngle);
      }
    }
    this.triggerDashToward(f, dirX, dirZ);
  }

  private pickComboForFighter(f: FighterRuntime, overrideCombo?: ComboId): ComboId {
    if (f.isPlayer) {
      if (overrideCombo && this.unlockedCombos.includes(overrideCombo)) {
        this.activeComboId = overrideCombo;
        return overrideCombo;
      }
      if (
        this.selectedComboStyle !== 'auto' &&
        this.unlockedCombos.includes(this.selectedComboStyle)
      ) {
        this.activeComboId = this.selectedComboStyle;
        return this.selectedComboStyle;
      }
      const list =
        this.unlockedCombos.length > 0 ? this.unlockedCombos : ([...STARTER_COMBOS] as ComboId[]);
      const lastDiscipline = f.lastRandomCombo ? COMBO_BY_ID[f.lastRandomCombo]?.discipline : null;
      const nonRepeat = list.filter((c) => c !== f.lastRandomCombo);
      const preferred =
        lastDiscipline === 'boxing'
          ? nonRepeat.filter((c) => COMBO_BY_ID[c].discipline !== 'boxing')
          : lastDiscipline === 'muay_thai'
            ? nonRepeat.filter((c) => COMBO_BY_ID[c].discipline === 'kickboxing')
            : nonRepeat;
      const pool = preferred.length > 0 ? preferred : nonRepeat.length > 0 ? nonRepeat : list;
      const chosen = pool[Math.floor(Math.random() * pool.length)] ?? list[this.comboCycleIdx % list.length];
      this.comboCycleIdx = (this.comboCycleIdx + 1) % list.length;
      f.lastRandomCombo = chosen;
      this.activeComboId = chosen;
      return chosen;
    }

    const pool = this.getEffectiveAiTuning().combos;
    return pool[Math.floor(Math.random() * pool.length)] ?? 'one_two';
  }

  private playStrikeSound(kind: StrikeSoundKind): void {
    if (kind === 'flying_knee') soundEngine.playFlyingKnee();
    else if (kind === 'overhand') soundEngine.playOverhand();
    else if (kind === 'backfist') soundEngine.playBackfist();
    else if (kind === 'spin_elbow') soundEngine.playSpinElbow();
    else if (kind === 'body_kick') soundEngine.playBodyKick();
    else if (kind === 'spin_kick') soundEngine.playSpinKick();
    else if (kind === 'low_kick') soundEngine.playLowKick();
    else if (kind === 'elbow_knee') soundEngine.playElbowKnee();
    else soundEngine.playMelee();
  }

  private triggerStageCue(f: FighterRuntime, mv: StrikeMoveId): void {
    const def = STRIKE_MOVES[mv];
    this.playStrikeSound(def.soundKind);
    if (mv === 'flying_knee' && f.y < 0.25) {
      f.vy = 5.4;
      f.y = 0.04;
      const fwdX = Math.sin(f.aimAngle);
      const fwdZ = Math.cos(f.aimAngle);
      f.vx = fwdX * 6.2;
      f.vz = fwdZ * 6.2;
    }
    this.showSlashArcForMove(f, mv);
  }

  private triggerAttack(
    f: FighterRuntime,
    type: 'melee' | 'plasma' | 'whip',
    comboOverride?: ComboId,
    mixedSeq?: TripleSequence,
  ): void {
    if (f.isPlayer && type === 'melee' && f.action === 'melee') {
      const progress = f.actionTimer / Math.max(f.actionDuration, 0.01);
      if (progress >= 0.28) {
        this.playerMeleeBuffer = true;
        this.playerBufferedCombo = comboOverride;
        this.playerBufferedSeq = mixedSeq;
      }
      return;
    }

    if (
      [
        'hit',
        'ko',
        'transform',
        'melee',
        'air_strike',
        'crouch_sweep',
        'plasma',
        'whip',
        'clinch_knee',
        'clinched',
        'clinch_escape',
        'slip',
      ].includes(f.action)
    ) {
      return;
    }
    f.isBlocking = false;
    f.isCrouching = false;

    const other = f.isPlayer ? this.opponent : this.player;
    const dx = other.x - f.x;
    const dz = other.z - f.z;
    if (Math.hypot(dx, dz) > 0.05) {
      f.aimAngle = Math.atan2(dx, dz);
      if (Math.abs(dx) > 0.1) f.facing = Math.sign(dx);
    }

    const fwdX = Math.sin(f.aimAngle);
    const fwdZ = Math.cos(f.aimAngle);

    if (type === 'melee') {
      if (f.cooldownMelee > 0) return;
      const comboId = this.pickComboForFighter(f, comboOverride);
      const comboDef = COMBO_BY_ID[comboId];
      const rank = f.isPlayer ? (this.attackEvolutions[comboId] ?? 1) : 1;
      const speedMult = rank === 2 || rank === 3 ? COMBO_RANK_UPGRADES[rank].speedMult : 1.0;

      const seq: StrikeMoveId[] = mixedSeq ? [...mixedSeq] : [...COMBO_BASE_TRIPLES[comboId]];
      const strikeWindows = mixedSeq ? [0.16, 0.47, 0.78] : [...comboDef.hitWindows];
      const baseDur = mixedSeq
        ? seq.reduce((acc, m) => acc + STRIKE_MOVES[m].duration, 0) * (f.form === 'beast' ? 0.82 : 1.0)
        : f.form === 'beast'
          ? comboDef.beastDuration
          : comboDef.duration;
      const duration = baseDur * speedMult;

      f.action = 'melee';
      f.comboId = comboId;
      f.activeStrikes = seq;
      f.strikeWindows = strikeWindows;
      f.stageCueIdx = 1;
      f.actionTimer = 0;
      f.actionDuration = duration;
      f.cooldownMelee = duration + (f.isPlayer ? 0.04 : 0.12);
      f.hitRegistered = false;
      f.comboHitStage = 0;

      const stepSpeed = f.form === 'beast' ? 5.8 : 3.9;
      f.vx = fwdX * stepSpeed;
      f.vz = fwdZ * stepSpeed;
      if (f.isPlayer) {
        this.activeStrikes = [...seq];
      }
      this.triggerStageCue(f, seq[0]);
      if (f.isPlayer) this.emitHud();
    } else if (type === 'plasma') {
      if (f.cooldownPlasma > 0) return;
      f.action = 'plasma';
      f.actionTimer = 0;
      f.actionDuration = 0.32;
      f.cooldownPlasma = f.form === 'hybrid' ? 0.42 : 0.6;
      f.hitRegistered = false;
      f.comboHitStage = 0;
      f.vx = -fwdX * 1.4;
      f.vz = -fwdZ * 1.4;
      soundEngine.playPlasma();
      this.firePlasma(f);
    } else if (type === 'whip') {
      if (f.cooldownWhip > 0) return;
      f.action = 'whip';
      f.actionTimer = 0;
      f.actionDuration = 0.38;
      f.cooldownWhip = 0.72;
      f.hitRegistered = false;
      f.comboHitStage = 0;
      f.vx = fwdX * 3.4;
      f.vz = fwdZ * 3.4;
      soundEngine.playLowKick();
      this.showSlashArc(f, 'high_kick_combo');
    }
  }

  private triggerTransform(f: FighterRuntime): void {
    if (['hit', 'ko', 'transform', 'clinch_knee', 'clinched', 'clinch_escape'].includes(f.action)) return;

    const maxDuration = this.getOverdriveDuration(f);
    let nextForm: FighterForm | null = null;
    if (f.form === 'robot' && f.coreCharge >= 100) {
      nextForm = 'beast';
      f.coreCharge = 100;
      f.formTimer = maxDuration;
    } else if (f.form === 'beast' && f.formTimer > 0.5) {
      nextForm = 'hybrid';
    } else if (f.form === 'hybrid' && f.formTimer > 0.5) {
      nextForm = 'beast';
    }

    if (!nextForm) return;

    f.form = nextForm;
    f.isBlocking = false;
    f.isCrouching = false;
    f.action = 'transform';
    f.actionTimer = 0;
    f.actionDuration = 0.48;
    f.vx = 0;
    f.vz = 0;

    if (f.isPlayer) {
      this.stats.transformsUsed++;
      const t = TRANSLATIONS[this.language];
      this.setBanner(
        `${t.banners.formPrefix} ${t.forms[nextForm].label.toUpperCase()}!`,
        t.banners.coreActivated,
        f.id === 'lumen' ? 'light' : 'dark',
        1.1,
      );
      this.opponent.aiFearTimer = Math.max(this.opponent.aiFearTimer, 1.15);
    }

    this.triggerSlowMo(0.26, 0.25);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.38);
    this.crowdMood = 'cheering';
    this.crowdMoodTimer = 1.4;
    soundEngine.setMusicTrack(3);
    soundEngine.playTransform(nextForm);
    this.spawnShockwave(f.x, f.z, FIGHTER_PROFILES[f.id].glowHex, 4.6, 0.5);
  }

  private firePlasma(f: FighterRuntime): void {
    const profile = FIGHTER_PROFILES[f.id];
    const isHybrid = f.form === 'hybrid';
    const hasTwinSkill = f.isPlayer && this.unlockedSkills.includes('twin_plasma_bolt');
    const isBossMulti = !f.isPlayer && f.bossPhase >= 2 && this.playMode === 'story';
    const dmgMult = isHybrid ? 1.25 : 1.0;
    const angles = isHybrid || hasTwinSkill || isBossMulti ? [-0.09, 0.09] : [0];

    const tuning = this.getEffectiveAiTuning();
    const aiScatter = f.isPlayer
      ? 0
      : (Math.random() - 0.5) * 2 * tuning.missBiasRad;

    const baseAngle = f.aimAngle + aiScatter;
    const speed = isHybrid ? 16.5 : 14.2;

    angles.forEach((spreadOffset) => {
      const proj = this.projectiles.find((p) => !p.active);
      if (!proj) return;

      const shotAngle = baseAngle + spreadOffset;
      const dirX = Math.sin(shotAngle);
      const dirZ = Math.cos(shotAngle);

      proj.active = true;
      proj.ownerIsPlayer = f.isPlayer;
      proj.x = f.x + Math.sin(f.aimAngle) * 0.92;
      proj.y = (f.isCrouching ? 0.78 : 1.25) + f.y;
      proj.z = f.z + Math.cos(f.aimAngle) * 0.92;
      proj.vx = dirX * speed;
      proj.vz = dirZ * speed;

      const lvlMult = f.isPlayer
        ? getPlayerDamageMultiplier(this.playerLevel, this.unlockedSkills)
        : tuning.dmgFactor;
      const rawDmg = profile.plasmaDamage * dmgMult * lvlMult;
      proj.damage = Math.max(2, Math.round(rawDmg));
      proj.life = 1.65;
      proj.evadedAwarded = false;
      proj.color = isHybrid ? 0xfbbf24 : profile.glowHex;
      (proj.mesh.material as THREE.MeshBasicMaterial).color.setHex(proj.color);
      proj.mesh.position.set(proj.x, proj.y, proj.z);
      proj.mesh.rotation.y = shotAngle;
      proj.mesh.visible = true;
    });

    const light = f.isPlayer ? this.arena.playerPointLight : this.arena.opponentPointLight;
    light.intensity = 1.8;
  }

  private grantActiveEvadeBonus(defender: FighterRuntime): void {
    if (
      this.phase !== 'FIGHTING' ||
      defender.hp <= 0 ||
      defender.isBlocking ||
      defender.guardBrokenTimer > 0 ||
      defender.evadeBonusCooldown > 0
    ) {
      return;
    }

    defender.evadeBonusCooldown = 0.45;
    if (defender.evadeStreak < EVADE_REGEN_THRESHOLD_SEC) {
      defender.evadeStreak = Math.min(
        EVADE_REGEN_THRESHOLD_SEC,
        defender.evadeStreak + EVADE_REGEN_ACTIVE_BONUS_SEC,
      );
      this.spawnShockwave(defender.x, defender.z, 0x34d399, 1.5, 0.24);
      if (defender.isPlayer) {
        soundEngine.playCleanEvade();
      }
    }
  }

  private updateFighterPhysics(f: FighterRuntime, other: FighterRuntime, dt: number): void {
    f.cooldownMelee = Math.max(0, f.cooldownMelee - dt);
    f.cooldownPlasma = Math.max(0, f.cooldownPlasma - dt);
    f.cooldownWhip = Math.max(0, f.cooldownWhip - dt);
    f.cooldownDash = Math.max(0, f.cooldownDash - dt);
    f.cooldownJump = Math.max(0, f.cooldownJump - dt);
    f.evadeBonusCooldown = Math.max(0, f.evadeBonusCooldown - dt);
    f.clinchCooldown = Math.max(0, f.clinchCooldown - dt);
    if (f.legStaggerTimer > 0) f.legStaggerTimer = Math.max(0, f.legStaggerTimer - dt);
    if (f.guardBrokenTimer > 0) f.guardBrokenTimer = Math.max(0, f.guardBrokenTimer - dt);
    if (!f.isBlocking && f.guardBrokenTimer <= 0 && f.action !== 'ko') {
      f.posture = Math.min(100, f.posture + 19 * dt);
    }
    if (f.hitFlashTimer > 0) {
      f.hitFlashTimer = Math.max(0, f.hitFlashTimer - dt);
    }
    if (f.isPlayer && this.playerStaggerCooldown > 0) {
      this.playerStaggerCooldown = Math.max(0, this.playerStaggerCooldown - dt);
    }

    // Symmetric 7s Evasion Streak -> Smooth HP Regeneration (Guard F pauses timer & regen without reset)
    if (this.phase === 'FIGHTING' && f.hp > 0 && f.action !== 'ko') {
      if (f.isBlocking) {
        f.isRegenerating = false;
      } else {
        if (f.evadeStreak < EVADE_REGEN_THRESHOLD_SEC) {
          f.evadeStreak = Math.min(EVADE_REGEN_THRESHOLD_SEC, f.evadeStreak + dt);
        }

        if (f.evadeStreak >= EVADE_REGEN_THRESHOLD_SEC && f.hp < f.maxHp && f.guardBrokenTimer <= 0) {
          if (!f.isRegenerating) {
            f.isRegenerating = true;
            f.regenPulseTimer = 0.05;
            if (f.isPlayer) soundEngine.playRegenActivate();
            this.spawnShockwave(f.x, f.z, 0x10b981, 2.2, 0.35);
          }

          f.regenFraction += EVADE_REGEN_HP_PER_SEC * dt;
          if (f.regenFraction >= 1) {
            const wholeHeal = Math.floor(f.regenFraction);
            f.hp = Math.min(f.maxHp, f.hp + wholeHeal);
            f.regenFraction -= wholeHeal;
            if (f.hp >= f.maxHp) {
              f.regenFraction = 0;
              f.isRegenerating = false;
            }
          }

          f.regenPulseTimer -= dt;
          if (f.isRegenerating && f.regenPulseTimer <= 0) {
            f.regenPulseTimer = 0.85;
            this.spawnShockwave(f.x, f.z, 0x34d399, 1.55, 0.36);
          }
        } else {
          f.isRegenerating = false;
        }
      }
    } else {
      f.isRegenerating = false;
    }

    if (f.comboDecayTimer > 0) {
      f.comboDecayTimer -= dt;
      if (f.comboDecayTimer <= 0) {
        f.comboCount = 0;
        f.recentHitsTaken = 0;
      }
    }

    if (f.form !== 'robot') {
      const maxDuration = this.getOverdriveDuration(f);
      f.formTimer -= dt;
      f.coreCharge = THREE.MathUtils.clamp((f.formTimer / maxDuration) * 100, 0, 100);
      if (f.formTimer <= 0) {
        f.form = 'robot';
        f.formTimer = 0;
        f.coreCharge = 0;
      }
    }

    // Vertical Jump Gravity & Landing
    const wasAirborne = f.y > 0.02;
    if (f.y > 0 || f.vy !== 0) {
      f.vy += GRAVITY * dt;
      f.y += f.vy * dt;
      if (f.y <= 0) {
        f.y = 0;
        f.vy = 0;
        if (wasAirborne && f.action === 'meteor_slam') {
          this.spawnShockwave(f.x, f.z, FIGHTER_PROFILES[f.id].glowHex, 3.6, 0.36);
          soundEngine.playHit(true);
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.28);
          if (Math.hypot(f.x - other.x, f.z - other.z) < 2.35 && other.y < 0.35) {
            const dmg = Math.round(12 * getPlayerDamageMultiplier(this.playerLevel, this.unlockedSkills));
            this.applyDamage(f, other, dmg, true, false, 'overhead');
          }
          f.action = 'idle';
          f.actionTimer = 0;
        } else if (f.action === 'jump' || f.action === 'air_strike') {
          f.action = 'idle';
        }
      }
    }

    if (
      [
        'dash',
        'slip',
        'melee',
        'air_strike',
        'crouch_sweep',
        'meteor_slam',
        'plasma',
        'whip',
        'clinch_knee',
        'clinched',
        'clinch_escape',
        'hit',
        'transform',
      ].includes(f.action)
    ) {
      f.actionTimer += dt;
      const progress = f.actionTimer / Math.max(f.actionDuration, 0.01);

      if (f.action === 'melee') {
        if (f.stageCueIdx === 1 && f.activeStrikes.length > 1 && progress >= (f.activeStrikes.length === 2 ? 0.34 : 0.28)) {
          f.stageCueIdx = 2;
          this.triggerStageCue(f, f.activeStrikes[1]);
        } else if (f.stageCueIdx === 2 && f.activeStrikes.length > 2 && progress >= 0.61) {
          f.stageCueIdx = 3;
          this.triggerStageCue(f, f.activeStrikes[2]);
        }

        const stageIdx = f.comboHitStage;
        const windows = f.strikeWindows.length > 0 ? f.strikeWindows : COMBO_BY_ID[f.comboId].hitWindows;
        if (stageIdx < windows.length) {
          const peak = windows[stageIdx];
          if (progress >= peak - 0.05 && progress <= peak + 0.14) {
            this.checkMeleeOrWhipHit(f, other, 'melee', stageIdx);
          }
        }
      } else if (f.action === 'air_strike' && !f.hitRegistered && progress >= 0.24 && progress <= 0.85) {
        this.checkMeleeOrWhipHit(f, other, 'air_strike', 0);
      } else if (f.action === 'crouch_sweep' && !f.hitRegistered && progress >= 0.24 && progress <= 0.78) {
        this.checkMeleeOrWhipHit(f, other, 'crouch_sweep', 0);
      } else if (f.action === 'whip' && !f.hitRegistered && progress >= 0.28 && progress <= 0.72) {
        this.checkMeleeOrWhipHit(f, other, 'whip', 0);
      } else if (f.action === 'clinch_knee') {
        const dx = other.x - f.x;
        const dz = other.z - f.z;
        const dist = Math.hypot(dx, dz) || 0.001;
        const nx = dx / dist;
        const nz = dz / dist;

        const lockEnd = f.clinchSucceeded ? 0.56 : 0.44;
        if (progress < lockEnd) {
          const desiredGap = 1.12;
          const midX = (f.x + other.x) * 0.5;
          const midZ = (f.z + other.z) * 0.5;
          f.x = THREE.MathUtils.damp(f.x, midX - nx * (desiredGap * 0.5), 18, dt);
          f.z = THREE.MathUtils.damp(f.z, midZ - nz * (desiredGap * 0.5), 18, dt);
          other.x = THREE.MathUtils.damp(other.x, midX + nx * (desiredGap * 0.5), 18, dt);
          other.z = THREE.MathUtils.damp(other.z, midZ + nz * (desiredGap * 0.5), 18, dt);
          f.vx = 0;
          f.vz = 0;
          other.vx = 0;
          other.vz = 0;
        }

        if (!f.clinchKneeApplied && progress >= lockEnd) {
          f.clinchKneeApplied = true;
          this.resolveClinchExchange(f, other);
        }
      }

      if (f.actionTimer >= f.actionDuration) {
        const finishedAction = f.action;
        f.action = 'idle';
        f.actionTimer = 0;
        f.comboHitStage = 0;

        if (f.isPlayer && finishedAction === 'melee' && this.playerMeleeBuffer) {
          const nextCombo = this.playerBufferedCombo;
          const nextSeq = this.playerBufferedSeq;
          this.playerMeleeBuffer = false;
          this.playerBufferedCombo = undefined;
          this.playerBufferedSeq = undefined;
          f.cooldownMelee = 0;
          this.triggerAttack(f, 'melee', nextCombo, nextSeq);
        }
      } else if (f.action !== 'dash' && f.action !== 'slip' && f.action !== 'air_strike') {
        f.vx = THREE.MathUtils.damp(f.vx, 0, 10, dt);
        f.vz = THREE.MathUtils.damp(f.vz, 0, 10, dt);
      }
    }

    if (!['dash', 'ko', 'hit'].includes(f.action)) {
      const dx = other.x - f.x;
      const dz = other.z - f.z;
      if (Math.hypot(dx, dz) > 0.12) {
        const desiredAngle = Math.atan2(dx, dz);
        f.aimAngle = dampAngle(f.aimAngle, desiredAngle, 18, dt);
        if (Math.abs(dx) > 0.15) f.facing = Math.sign(dx);
      }
    }

    f.x += f.vx * dt;
    f.z += f.vz * dt;

    f.x = THREE.MathUtils.clamp(f.x, -ARENA_X_LIMIT, ARENA_X_LIMIT);
    f.z = THREE.MathUtils.clamp(f.z, -ARENA_Z_LIMIT, ARENA_Z_LIMIT);

    const sepX = f.x - other.x;
    const sepZ = f.z - other.z;
    const dist = Math.hypot(sepX, sepZ);
    const heightDiff = Math.abs(f.y - other.y);
    const inClinchLock =
      (f.action === 'clinch_knee' || f.action === 'clinched' || f.action === 'clinch_escape') &&
      !f.clinchKneeApplied &&
      !other.clinchKneeApplied;
    const minSep = inClinchLock ? 0.96 : 1.05;
    if (dist < minSep && dist > 0.001 && heightDiff < 1.1) {
      const push = (minSep - dist) * 0.5;
      f.x += (sepX / dist) * push;
      f.z += (sepZ / dist) * push;
    }

    const light = f.isPlayer ? this.arena.playerPointLight : this.arena.opponentPointLight;
    const targetLightIntensity = f.isRegenerating ? 1.45 : f.form === 'hybrid' ? 1.1 : 0.6;
    light.intensity = THREE.MathUtils.damp(light.intensity, targetLightIntensity, 8, dt);
  }

  private isDefenderEvading(defender: FighterRuntime): boolean {
    if (defender.action === 'slip') {
      const p = defender.actionTimer / Math.max(defender.actionDuration, 0.01);
      return defender.isPlayer ? p >= 0.02 && p <= 0.92 : p >= 0.08 && p <= 0.78;
    }
    if (defender.action === 'melee' && defender.comboId === 'slip_counter') {
      const p = defender.actionTimer / Math.max(defender.actionDuration, 0.01);
      return p <= 0.3;
    }
    if (defender.action === 'dash') {
      const p = defender.actionTimer / Math.max(defender.actionDuration, 0.01);
      return defender.isPlayer ? p <= 0.68 : p <= 0.5;
    }
    return false;
  }

  private checkMeleeOrWhipHit(
    attacker: FighterRuntime,
    defender: FighterRuntime,
    attackType: 'melee' | 'whip' | 'air_strike' | 'crouch_sweep',
    stageIdx: number,
  ): void {
    const comboDef = COMBO_BY_ID[attacker.comboId];
    const activeMoveId = attackType === 'melee' ? attacker.activeStrikes[stageIdx] : undefined;
    const moveDef = activeMoveId ? STRIKE_MOVES[activeMoveId] : undefined;
    const windows =
      attackType === 'melee' && attacker.strikeWindows.length > 0
        ? attacker.strikeWindows
        : comboDef.hitWindows;

    const rank = attacker.isPlayer && attackType === 'melee' ? (this.attackEvolutions[attacker.comboId] ?? 1) : 1;
    const rankReachBonus = rank === 2 || rank === 3 ? COMBO_RANK_UPGRADES[rank].reachBonus : 0;
    const whipBonusReach =
      attackType === 'whip' && attacker.isPlayer && this.unlockedSkills.includes('whip_shockwave')
        ? 0.55
        : 0;

    const dx = defender.x - attacker.x;
    const dz = defender.z - attacker.z;

    const fwdX = Math.sin(attacker.aimAngle);
    const fwdZ = Math.cos(attacker.aimAngle);
    const forwardDist = dx * fwdX + dz * fwdZ;
    const lateralDist = Math.abs(dx * -fwdZ + dz * fwdX);

    const reach =
      attackType === 'whip'
        ? 3.15 + whipBonusReach
        : attackType === 'air_strike'
          ? 2.75
          : attackType === 'crouch_sweep'
            ? 2.65
            : (moveDef?.reach ?? comboDef.reach) + rankReachBonus;
    const coneHalfWidth = attackType === 'whip' ? 1.5 : moveDef?.isSpin ? 1.32 : 1.12;

    if (forwardDist < 0.15 || forwardDist > reach || lateralDist > coneHalfWidth) return;

    const hitZone: HitZone =
      attackType === 'air_strike'
        ? 'overhead'
        : attackType === 'crouch_sweep'
          ? 'low'
          : attackType === 'whip'
            ? 'mid'
            : moveDef?.hitZone ?? comboDef.hitZones[stageIdx] ?? 'mid';

    // Vertical Hitbox Check (High / Mid / Low / Overhead)
    if (hitZone === 'high' && defender.isCrouching && defender.y < 0.12 && attacker.y < 0.45) {
      this.grantActiveEvadeBonus(defender);
      return; // Clean duck under high hook/jab!
    }
    if (hitZone === 'low' && defender.y > 0.42) {
      this.grantActiveEvadeBonus(defender);
      return; // Jumped cleanly over low sweep / low kick!
    }
    if (Math.abs(attacker.y - defender.y) > 1.55) {
      return; // Too high in air to connect
    }

    if (attackType === 'melee') {
      attacker.comboHitStage = stageIdx + 1;
      attacker.hitRegistered = stageIdx >= windows.length - 1;
    } else {
      attacker.hitRegistered = true;
    }

    if (this.isDefenderEvading(defender)) {
      this.grantActiveEvadeBonus(defender);
      return;
    }

    const profile = FIGHTER_PROFILES[attacker.id];
    let dmg = attackType === 'whip' ? profile.whipDamage : profile.meleeDamage;

    if (attackType === 'melee') {
      const mult = moveDef?.damageMult ?? comboDef.hitDamages[stageIdx] ?? 0.5;
      const rankDmgBonus = rank === 2 || rank === 3 ? 1 + COMBO_RANK_UPGRADES[rank].dmgBonus : 1;
      dmg *= mult * rankDmgBonus;
    } else if (attackType === 'air_strike') {
      const airSkillBonus =
        attacker.isPlayer && this.unlockedSkills.includes('air_drop_strike') ? 1.32 : 0.92;
      dmg *= airSkillBonus;
    } else if (attackType === 'crouch_sweep') {
      const sweepBonus =
        attacker.isPlayer && this.unlockedSkills.includes('crouch_low_sweep') ? 1.15 : 0.78;
      dmg *= sweepBonus;
    } else if (attackType === 'whip' && attacker.isPlayer && this.unlockedSkills.includes('whip_shockwave')) {
      dmg *= 1.28;
    }

    if (attacker.form === 'beast') dmg *= 1.35;
    else if (attacker.form === 'hybrid') dmg *= 1.25;

    if (attacker.isPlayer) {
      dmg *= getPlayerDamageMultiplier(this.playerLevel, this.unlockedSkills);
    } else {
      dmg *= this.getEffectiveAiTuning().dmgFactor;
    }

    const isCounter =
      attackType === 'whip' &&
      ['melee', 'plasma', 'dash', 'air_strike', 'crouch_sweep'].includes(defender.action);
    if (isCounter) dmg *= 1.4;

    const isFinalHit = attackType === 'melee' && stageIdx === windows.length - 1;
    const isHeavy =
      attackType === 'whip' ||
      attackType === 'air_strike' ||
      isCounter ||
      Boolean(moveDef && (moveDef.damageMult >= 0.85 || moveDef.isSpin || moveDef.isAerial)) ||
      (isFinalHit && (comboDef.heavyFinal || attacker.form !== 'robot' || rank >= 3));

    const knockbackForce =
      attackType === 'melee'
        ? moveDef?.knockback ?? comboDef.knockback[stageIdx] ?? (isFinalHit ? 5.8 : 1.8)
        : attackType === 'whip'
          ? 6.4
          : attackType === 'air_strike'
            ? 5.8
            : 3.4;
    const postureDmg =
      attackType === 'melee'
        ? moveDef?.postureDamage ?? comboDef.postureDamage[stageIdx] ?? 18
        : attackType === 'air_strike'
          ? 34
          : attackType === 'whip'
            ? 24
            : 20;
    const causesLegStagger =
      (attackType === 'melee' && (Boolean(moveDef?.legStagger) || (Boolean(comboDef.legStagger) && hitZone === 'low'))) ||
      attackType === 'crouch_sweep';

    this.applyDamage(
      attacker,
      defender,
      Math.round(dmg),
      isHeavy,
      isCounter,
      hitZone,
      knockbackForce,
      postureDmg,
      causesLegStagger,
    );

    // Muay Thai Clinch Head-Grab -> Knee-to-Head after landing a normal kick (L) or kick opener/mid strike
    const isClinchKick =
      attackType === 'whip' ||
      attackType === 'crouch_sweep' ||
      (attackType === 'melee' && stageIdx < 2 && Boolean(moveDef?.canClinch));

    if (
      isClinchKick &&
      this.phase === 'FIGHTING' &&
      defender.hp > 0 &&
      attacker.y < 0.25 &&
      defender.y < 0.25 &&
      attacker.clinchCooldown <= 0
    ) {
      const clinchDist = Math.hypot(defender.x - attacker.x, defender.z - attacker.z);
      if (clinchDist <= 2.95) {
        this.tryInitiateMuayThaiClinch(attacker, defender);
      }
    }
  }

  private tryInitiateMuayThaiClinch(attacker: FighterRuntime, defender: FighterRuntime): void {
    if (
      this.phase !== 'FIGHTING' ||
      defender.hp <= 0 ||
      ['ko', 'clinch_knee', 'clinched', 'clinch_escape'].includes(defender.action)
    ) {
      return;
    }

    const isFirstThisRound = attacker.clinchAttemptsThisRound === 0;
    attacker.clinchAttemptsThisRound++;
    attacker.clinchCooldown = 2.0;

    let success = isFirstThisRound;
    if (!isFirstThisRound) {
      // Base ~48% chance; significantly easier when opponent posture is weak/broken or legs staggered
      let chance = 0.48;
      if (defender.guardBrokenTimer > 0) chance += 0.34;
      else if (defender.posture < 35) chance += 0.24;
      else if (defender.posture < 60) chance += 0.1;
      else if (defender.isBlocking) chance -= 0.14;
      if (defender.legStaggerTimer > 0) chance += 0.18;
      if (defender.hp / Math.max(1, defender.maxHp) < 0.35) chance += 0.1;
      chance = THREE.MathUtils.clamp(chance, 0.32, 0.9);
      success = Math.random() < chance;
    }

    // Cancel active swing/block states and align both fighters for synchronized collar-tie clinch
    if (attacker.isPlayer || defender.isPlayer) {
      this.playerMeleeBuffer = false;
      this.playerBufferedCombo = undefined;
    }
    attacker.isBlocking = false;
    attacker.isCrouching = false;
    defender.isBlocking = false;
    defender.isCrouching = false;
    defender.aiBlockTimer = 0;

    const dx = defender.x - attacker.x;
    const dz = defender.z - attacker.z;
    if (Math.hypot(dx, dz) > 0.05) {
      attacker.aimAngle = Math.atan2(dx, dz);
      defender.aimAngle = Math.atan2(-dx, -dz);
    }

    const dur = success ? 0.64 : 0.56;
    attacker.action = 'clinch_knee';
    attacker.actionTimer = 0;
    attacker.actionDuration = dur;
    attacker.clinchSucceeded = success;
    attacker.clinchKneeApplied = false;
    attacker.hitRegistered = true;

    defender.action = success ? 'clinched' : 'clinch_escape';
    defender.actionTimer = 0;
    defender.actionDuration = dur;
    defender.clinchKneeApplied = false;

    soundEngine.playClinchGrab();
    this.spawnShockwave(
      (attacker.x + defender.x) * 0.5,
      (attacker.z + defender.z) * 0.5,
      0xfbbf24,
      1.75,
      0.24,
    );
  }

  private resolveClinchExchange(attacker: FighterRuntime, defender: FighterRuntime): void {
    if (this.phase !== 'FIGHTING' || defender.hp <= 0) return;

    const dx = defender.x - attacker.x;
    const dz = defender.z - attacker.z;
    const dist = Math.hypot(dx, dz) || 1;
    const fwdX = dx / dist;
    const fwdZ = dz / dist;
    const perpX = -fwdZ;
    const perpZ = fwdX;

    const t = TRANSLATIONS[this.language].banners;

    if (attacker.clinchSucceeded) {
      // Devastating Muay Thai Plum Knee right into the pulled head!
      const profile = FIGHTER_PROFILES[attacker.id];
      let dmg = profile.meleeDamage * 1.24;
      if (attacker.form === 'beast') dmg *= 1.3;
      else if (attacker.form === 'hybrid') dmg *= 1.22;
      if (attacker.isPlayer) {
        dmg *= getPlayerDamageMultiplier(this.playerLevel, this.unlockedSkills);
      } else {
        dmg *= this.getEffectiveAiTuning().dmgFactor;
      }
      const finalDmg = Math.max(4, Math.round(dmg));

      defender.hp = Math.max(0, defender.hp - finalDmg);
      defender.posture = Math.max(0, defender.posture - 28);
      defender.evadeStreak = 0;
      defender.regenFraction = 0;
      defender.isRegenerating = false;
      defender.hitFlashTimer = 0.24;
      defender.vx = fwdX * 5.8;
      defender.vz = fwdZ * 5.8;

      attacker.comboCount++;
      attacker.comboDecayTimer = 2.2;
      if (attacker.form === 'robot') {
        attacker.coreCharge = Math.min(100, attacker.coreCharge + 16);
      }
      if (attacker.isPlayer) {
        this.stats.damageDealt += finalDmg;
        this.roundDamageDealt += finalDmg;
        this.stats.maxCombo = Math.max(this.stats.maxCombo, attacker.comboCount);
        this.setBanner(t.clinchKnee, t.clinchKneeSub, 'gold', 0.95);
      }

      soundEngine.playClinchKnee();
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.36);
      this.triggerSlowMo(0.28, 0.16);
      this.crowdMood = 'cheering';
      this.crowdMoodTimer = 1.2;
      this.spawnShockwave(defender.x, defender.z, profile.glowHex, 3.1, 0.34);

      if (defender.hp <= 0) {
        this.handleRoundKO(attacker, defender);
      }
    } else {
      // Opponent resisted, broke the collar-tie, shoved attacker back & stepped free!
      soundEngine.playClinchEscape();
      defender.posture = Math.min(100, defender.posture + 14);
      defender.vx = fwdX * 5.2 + perpX * defender.aiStrafeDir * 2.4;
      defender.vz = fwdZ * 5.2 + perpZ * defender.aiStrafeDir * 2.4;

      attacker.vx = -fwdX * 3.8;
      attacker.vz = -fwdZ * 3.8;
      attacker.action = 'hit';
      attacker.actionTimer = 0;
      attacker.actionDuration = 0.26;
      attacker.hitFlashTimer = 0.14;

      this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
      this.spawnShockwave(
        (attacker.x + defender.x) * 0.5,
        (attacker.z + defender.z) * 0.5,
        0x38bdf8,
        2.3,
        0.28,
      );
      this.setBanner(
        t.clinchEscape,
        t.clinchEscapeSub,
        defender.id === 'lumen' ? 'light' : 'dark',
        0.95,
      );
    }
  }

  private updateProjectiles(dt: number): void {
    for (const proj of this.projectiles) {
      if (!proj.active) continue;
      proj.x += proj.vx * dt;
      proj.z += proj.vz * dt;
      proj.life -= dt;
      proj.mesh.position.set(proj.x, proj.y, proj.z);

      const target = proj.ownerIsPlayer ? this.opponent : this.player;
      const attacker = proj.ownerIsPlayer ? this.player : this.opponent;

      if (Math.hypot(proj.x - target.x, proj.z - target.z) < 0.88) {
        // Check vertical ducking & jumping clearance
        const targetLow = target.y < 0.08 && target.isCrouching;
        const targetHighJump = target.y > 1.05;
        if (targetLow && proj.y >= 1.1) {
          if (!proj.evadedAwarded) {
            proj.evadedAwarded = true;
            this.grantActiveEvadeBonus(target);
          }
          continue; // Projectile whizzes right above crouching head!
        }
        if (targetHighJump && proj.y < 1.35) {
          if (!proj.evadedAwarded) {
            proj.evadedAwarded = true;
            this.grantActiveEvadeBonus(target);
          }
          continue; // Fighter jumped cleanly over plasma bolt!
        }
        if (this.isDefenderEvading(target)) {
          if (!proj.evadedAwarded) {
            proj.evadedAwarded = true;
            this.grantActiveEvadeBonus(target);
          }
          continue;
        }
        proj.active = false;
        proj.mesh.visible = false;
        this.applyDamage(attacker, target, proj.damage, false, false, 'high');
        continue;
      }

      if (proj.life <= 0 || Math.abs(proj.x) > 12 || Math.abs(proj.z) > 7) {
        proj.active = false;
        proj.mesh.visible = false;
      }
    }
  }

  private applyDamage(
    attacker: FighterRuntime,
    defender: FighterRuntime,
    rawDmg: number,
    heavy: boolean,
    isCounter: boolean,
    hitZone: HitZone = 'mid',
    knockbackForce?: number,
    postureDmg = 18,
    causesLegStagger = false,
  ): void {
    if (this.phase !== 'FIGHTING') return;

    const fwdX = Math.sin(attacker.aimAngle);
    const fwdZ = Math.cos(attacker.aimAngle);

    let blocked = defender.isBlocking && defender.guardBrokenTimer <= 0;
    let blockEfficiency = defender.form === 'robot' ? 0.2 : 0.28;
    let guardCrushed = false;

    // Overhead crushes crouching shield; Low sweep clips standing shield
    if (blocked && hitZone === 'overhead' && defender.isCrouching) {
      blocked = false;
      blockEfficiency = 0.85;
      rawDmg = Math.round(rawDmg * 0.85);
      if (attacker.isPlayer) {
        this.setBanner(TRANSLATIONS[this.language].banners.overheadBreak, null, 'gold', 0.7);
      }
    } else if (blocked && hitZone === 'low' && !defender.isCrouching) {
      blockEfficiency = 0.45;
    } else if (blocked && defender.isCrouching) {
      blockEfficiency = 0.15;
    }

    if (blocked) {
      defender.posture = Math.max(0, defender.posture - postureDmg);
      if (defender.posture <= 0) {
        // GUARD BREAK! Heavy knees/elbows/kicks shatter depleted guard
        blocked = false;
        guardCrushed = true;
        defender.isBlocking = false;
        defender.guardBrokenTimer = 0.85;
        defender.posture = 100;
        rawDmg = Math.round(rawDmg * 1.15);
        soundEngine.playGuardBreak();
        this.spawnShockwave(defender.x, defender.z, 0xfbbf24, 3.2, 0.36);
        this.setBanner(TRANSLATIONS[this.language].banners.guardBreak, null, 'gold', 0.85);
      }
    }

    const finalDmg = Math.max(1, Math.round(blocked ? rawDmg * blockEfficiency : rawDmg));
    defender.hp = Math.max(0, defender.hp - finalDmg);

    const coreMult =
      attacker.isPlayer && this.unlockedSkills.includes('core_siphon') ? 1.35 : 1.0;
    const defCoreMult =
      defender.isPlayer && this.unlockedSkills.includes('core_siphon') ? 1.35 : 1.0;

    if (attacker.form === 'robot') {
      attacker.coreCharge = Math.min(100, attacker.coreCharge + Math.round((heavy ? 18 : 12) * coreMult));
    }
    if (defender.form === 'robot') {
      defender.coreCharge = Math.min(100, defender.coreCharge + Math.round((blocked ? 15 : 9) * defCoreMult));
    }

    if (blocked) {
      if (defender.isPlayer) {
        this.stats.blocksLanded++;
        if (this.unlockedSkills.includes('reactive_shield')) {
          const reflect = Math.max(2, Math.round(rawDmg * 0.2));
          attacker.hp = Math.max(1, attacker.hp - reflect);
          attacker.hitFlashTimer = 0.14;
          this.spawnShockwave(attacker.x, attacker.z, 0x38bdf8, 1.6, 0.24);
        }
      }
      soundEngine.playBlock();
      defender.hitFlashTimer = 0.12;
      this.spawnShockwave(defender.x, defender.z, 0x93c5fd, 1.75, 0.22);
      const blockPush = Math.max(2.0, (knockbackForce ?? 3.0) * 0.42);
      defender.vx = fwdX * blockPush;
      defender.vz = fwdZ * blockPush;
    } else {
      // Unblocked clean hit resets opponent's evasion streak & stops regeneration
      defender.evadeStreak = 0;
      defender.regenFraction = 0;
      defender.isRegenerating = false;

      attacker.comboCount++;
      attacker.comboDecayTimer = 2.0;

      if (causesLegStagger) {
        defender.legStaggerTimer = 0.82;
        if (attacker.isPlayer) {
          this.setBanner(TRANSLATIONS[this.language].banners.legStagger, null, 'gold', 0.65);
        }
      }

      if (attacker.isPlayer) {
        this.stats.damageDealt += finalDmg;
        this.roundDamageDealt += finalDmg;
        this.stats.maxCombo = Math.max(this.stats.maxCombo, attacker.comboCount);
      }

      defender.recentHitsTaken++;
      if (!defender.isPlayer && (defender.recentHitsTaken >= 2 || (heavy && Math.random() < 0.48))) {
        const fearThresh = this.getEffectiveAiTuning().fearThreshold;
        const fearChance = defender.hp / defender.maxHp < fearThresh ? 0.85 : 0.45;
        if (Math.random() < fearChance) {
          defender.aiFearTimer = 1.0 + Math.random() * 0.7;
          defender.aiMood = 'intimidated';
        }
      }

      const allowStagger = guardCrushed || !defender.isPlayer || this.playerStaggerCooldown <= 0;
      if (allowStagger) {
        defender.action = 'hit';
        defender.isCrouching = false;
        defender.actionTimer = 0;
        defender.actionDuration = guardCrushed
          ? 0.62
          : defender.isPlayer
            ? heavy
              ? 0.24
              : 0.16
            : heavy
              ? 0.34
              : 0.22;
        if (defender.isPlayer) {
          this.playerStaggerCooldown = 0.55;
          this.playerMeleeBuffer = false;
        }
      }
      defender.hitFlashTimer = heavy || guardCrushed ? 0.2 : 0.12;
      const push = knockbackForce ?? (heavy ? 6.2 : 3.6);
      defender.vx = fwdX * push;
      defender.vz = fwdZ * push;

      const impactColor = FIGHTER_PROFILES[attacker.id].glowHex;
      soundEngine.playHit(heavy || attacker.comboCount >= 3 || guardCrushed);
      this.spawnShockwave(
        defender.x,
        defender.z,
        impactColor,
        heavy || attacker.comboCount >= 3 ? 2.85 : 1.75,
        heavy || attacker.comboCount >= 3 ? 0.34 : 0.22,
      );

      if (heavy || attacker.comboCount >= 3 || guardCrushed) {
        this.shakeIntensity = Math.max(this.shakeIntensity, heavy || guardCrushed ? 0.36 : 0.22);
        this.triggerSlowMo(0.28, 0.16);
        this.crowdMood = 'cheering';
        this.crowdMoodTimer = 1.15;
      } else {
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.12);
      }

      if (isCounter && attacker.isPlayer) {
        const t = TRANSLATIONS[this.language].banners;
        this.setBanner(t.counter, t.counterSub, 'gold', 0.85);
      }
    }

    if (defender.hp <= 0) {
      this.handleRoundKO(attacker, defender);
    }
  }

  private handleRoundKO(winner: FighterRuntime, loser: FighterRuntime): void {
    loser.action = 'ko';
    loser.actionTimer = 0;
    loser.actionDuration = 1.65;
    this.koShockwaveFired = false;
    loser.isBlocking = false;
    loser.isCrouching = false;
    loser.y = 0;
    loser.vy = 0;
    const dx = loser.x - winner.x;
    const dz = loser.z - winner.z;
    const len = Math.hypot(dx, dz) || 1;
    loser.vx = (dx / len) * 2.8;
    loser.vz = (dz / len) * 2.8;

    winner.action = 'victory';
    winner.actionTimer = 0;
    winner.roundsWon++;
    this.roundWinStreak[winner.id]++;
    this.roundWinStreak[loser.id] = 0;
    const isStreakOvation = this.roundWinStreak[winner.id] > 0 && this.roundWinStreak[winner.id] % 3 === 0;

    this.winnerId = winner.id;
    this.phase = 'ROUND_OVER';
    this.roundEndedByKO = true;
    this.roundOverDuration = 3.1;
    this.phaseTimer = this.roundOverDuration;
    this.crowdMood = 'applause';
    this.crowdMoodTimer = isStreakOvation ? 3.1 : 2.6;

    this.triggerSlowMo(0.28, 0.55);
    this.shakeIntensity = 0.52;
    soundEngine.playKO();
    soundEngine.playStandingOvation();
    this.spawnShockwave(loser.x, loser.z, FIGHTER_PROFILES[winner.id].glowHex, 4.4, 0.55);

    const playerWonRound = winner.id === this.player.id;
    const rewards = getRoundRewards(this.difficulty, playerWonRound, this.roundDamageDealt);
    this.stats.xpEarned += rewards.xp;

    const t = TRANSLATIONS[this.language];
    const winnerName = t.fighters[winner.id].name.toUpperCase();
    const isLight = winner.id === 'lumen';
    this.setBanner(
      t.banners.knockout,
      `${winnerName} ${t.banners.takesRound}`,
      isLight ? 'light' : 'dark',
      2.4,
    );
    this.emitHud();
    this.onRoundOver?.(this.roundNumber, playerWonRound, rewards.xp, rewards.dollars);
  }

  private resolveTimeOver(): void {
    const winner = this.player.hp >= this.opponent.hp ? this.player : this.opponent;
    const loser = winner === this.player ? this.opponent : this.player;
    winner.action = 'victory';
    loser.action = 'idle';
    winner.roundsWon++;
    this.roundWinStreak[winner.id]++;
    this.roundWinStreak[loser.id] = 0;
    const isStreakOvation = this.roundWinStreak[winner.id] > 0 && this.roundWinStreak[winner.id] % 3 === 0;

    this.winnerId = winner.id;
    this.phase = 'ROUND_OVER';
    this.roundEndedByKO = false;
    this.roundOverDuration = isStreakOvation ? 2.9 : 2.4;
    this.phaseTimer = this.roundOverDuration;
    this.crowdMood = isStreakOvation ? 'applause' : 'cheering';
    this.crowdMoodTimer = isStreakOvation ? 2.8 : 1.9;
    soundEngine.playRoundBell();
    if (isStreakOvation) {
      soundEngine.playStandingOvation();
    } else {
      soundEngine.playCrowdApplause(winner.roundsWon >= 2);
    }

    const playerWonRound = winner.id === this.player.id;
    const rewards = getRoundRewards(this.difficulty, playerWonRound, this.roundDamageDealt);
    this.stats.xpEarned += rewards.xp;

    const t = TRANSLATIONS[this.language];
    this.setBanner(
      t.banners.timeOver,
      `${t.banners.hpWin} ${t.fighters[winner.id].name.toUpperCase()}`,
      winner.id === 'lumen' ? 'light' : 'dark',
      2.2,
    );
    this.emitHud();
    this.onRoundOver?.(this.roundNumber, playerWonRound, rewards.xp, rewards.dollars);
  }

  private triggerSlowMo(scale: number, duration: number): void {
    this.slowMoScale = scale;
    this.slowMoTimer = duration;
  }

  private showSlashArcForMove(f: FighterRuntime, mv: StrikeMoveId): void {
    const def = STRIKE_MOVES[mv];
    const mat = this.slashArcMesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(
      def.isAerial || def.isSpin
        ? 0xfbbf24
        : f.form === 'hybrid'
          ? 0xfbbf24
          : FIGHTER_PROFILES[f.id].glowHex,
    );
    mat.opacity = 0.92;
    const fwdX = Math.sin(f.aimAngle);
    const fwdZ = Math.cos(f.aimAngle);
    const yPos =
      (def.hitZone === 'low'
        ? 0.68
        : def.hitZone === 'overhead'
          ? 1.62
          : def.category === 'kick'
            ? 1.15
            : def.category === 'elbow'
              ? 1.44
              : 1.28) + f.y;
    this.slashArcMesh.position.set(f.x + fwdX * 0.72, yPos, f.z + fwdZ * 0.72);
    this.slashArcMesh.rotation.set(
      mv === 'uppercut' || mv === 'question_mark_kick' || mv === 'overhand' || mv === 'flying_knee'
        ? Math.PI * 0.24
        : def.isSpin
          ? Math.PI * 0.44
          : Math.PI / 2,
      0,
      Math.PI / 2 - f.aimAngle,
    );
    this.slashArcMesh.scale.set(1, 1, 1);
    this.slashArcMesh.visible = true;
    this.slashArcLife = 0.22;
  }

  private showSlashArc(f: FighterRuntime, comboId: ComboId): void {
    const first = COMBO_BASE_TRIPLES[comboId]?.[0] ?? 'jab';
    this.showSlashArcForMove(f, first);
  }

  private updateSlashArc(dt: number): void {
    if (this.slashArcLife <= 0) return;
    this.slashArcLife -= dt;
    const mat = this.slashArcMesh.material as THREE.MeshBasicMaterial;
    if (this.slashArcLife <= 0) {
      this.slashArcMesh.visible = false;
      mat.opacity = 0;
    } else {
      const t = this.slashArcLife / 0.22;
      mat.opacity = t * 0.9;
      const s = 1 + (1 - t) * 0.45;
      this.slashArcMesh.scale.set(s, s, s);
    }
  }

  private spawnShockwave(
    x: number,
    z: number,
    colorHex: number,
    maxRadius: number,
    maxLife: number,
  ): void {
    const sw = this.shockwaves.find((s) => !s.active);
    if (!sw) return;
    sw.active = true;
    sw.life = 0;
    sw.maxLife = maxLife;
    sw.maxRadius = maxRadius;
    sw.mesh.position.set(x, 0.08, z);
    sw.mesh.scale.set(0.2, 0.2, 1);
    (sw.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    (sw.mesh.material as THREE.MeshBasicMaterial).opacity = 0.9;
    sw.mesh.visible = true;
  }

  private updateShockwaves(dt: number): void {
    for (const sw of this.shockwaves) {
      if (!sw.active) continue;
      sw.life += dt;
      const t = sw.life / sw.maxLife;
      if (t >= 1) {
        sw.active = false;
        sw.mesh.visible = false;
      } else {
        const s = THREE.MathUtils.lerp(0.3, sw.maxRadius, t);
        sw.mesh.scale.set(s, s, 1);
        (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
      }
    }
  }


  private updateParticles(dt: number): void {
    let dirty = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.position.set(0, -10, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.scale * (1 - p.life / p.maxLife);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.life * 6, p.life * 4, 0);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (dirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private updateRigs(dt: number): void {
    this.syncRigTransforms();
    [this.player, this.opponent].forEach((f) => {
      const speedNorm = THREE.MathUtils.clamp(Math.hypot(f.vx, f.vz) / 6, 0, 1);
      const progress =
        f.actionDuration > 0 ? THREE.MathUtils.clamp(f.actionTimer / f.actionDuration, 0, 1) : 0;
      const comboRank: ComboRank = f.isPlayer ? (this.attackEvolutions[f.comboId] ?? 1) : 1;
      updateFighterRigPose(
        f.rig,
        {
          form: f.form,
          action: f.action,
          comboId: f.comboId,
          activeStrikes: f.activeStrikes,
          actionProgress: progress,
          moveSpeedNorm: speedNorm,
          isBlocking: f.isBlocking,
          isCrouching: f.isCrouching,
          verticalY: f.y,
          visualTier: f.visualTier,
          comboRank,
          coreReady: f.coreCharge >= 100,
          coreCharge: f.coreCharge,
          hitFlash: Math.min(1, f.hitFlashTimer / 0.16),
          legStagger: f.legStaggerTimer > 0,
        },
        dt,
        this.elapsed,
      );
    });
  }

  private emitHudThrottled(rawDt: number): void {
    this.hudSyncTimer += rawDt;
    if (this.hudSyncTimer >= 0.05) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private toHudFighter(f: FighterRuntime): FighterHudState {
    return {
      id: f.id,
      level: f.level,
      visualTier: f.visualTier,
      hp: f.hp,
      maxHp: f.maxHp,
      posture: Math.round(f.posture),
      coreCharge: Math.round(f.coreCharge),
      form: f.form,
      formTimer: f.formTimer,
      action: f.action,
      comboId: f.comboId,
      activeStrikes: [...f.activeStrikes],
      activeStrikeStage: Math.max(0, Math.min(f.activeStrikes.length - 1, f.stageCueIdx - 1)),
      comboCount: f.comboCount,
      roundsWon: f.roundsWon,
      isBlocking: f.isBlocking,
      isCrouching: f.isCrouching,
      isAirborne: f.y > 0.1,
      legStaggerTimer: f.legStaggerTimer,
      guardBrokenTimer: f.guardBrokenTimer,
      evadeStreak: Number(f.evadeStreak.toFixed(1)),
      isRegenerating: f.isRegenerating,
      evadePaused: f.isBlocking && f.evadeStreak > 0 && f.guardBrokenTimer <= 0,
      bossPhase: f.bossPhase,
      aiMood: f.aiMood,
    };
  }

  public emitHud(): void {
    const chap = this.getCurrentChapterConfig();
    const archetypeId: EnemyArchetypeId | null =
      this.playMode === 'story' ? chap.archetype : null;

    this.onHudUpdate({
      phase: this.phase,
      playMode: this.playMode,
      storyChapter: this.storyChapter,
      archetypeId,
      roundNumber: this.roundNumber,
      roundTimer: Math.ceil(this.roundTimer),
      difficulty: this.difficulty,
      aiTier: getAiTierForWins(this.playerWins),
      aiEscalationPct:
        this.playMode === 'story' ? 0 : getAiEscalationPercent(this.playerWins, this.roundNumber),
      playerWins: this.playerWins,
      activeComboId: this.activeComboId,
      activeStrikes: [...this.activeStrikes],
      player: this.toHudFighter(this.player),
      opponent: this.toHudFighter(this.opponent),
      bannerText: this.bannerText,
      bannerSubtext: this.bannerSubtext,
      bannerAccent: this.bannerAccent,
      winnerId: this.winnerId,
      matchWinnerId: this.matchWinnerId,
      trailerElapsed: Number(this.trailerTimer.toFixed(2)),
      trailerDuration: this.trailerDuration,
      trailerAct: this.trailerAct,
      stats: { ...this.stats },
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.lumenRig.dispose();
    this.umbraRig.dispose();
    this.arena.dispose();
    this.textures.dispose();
    this.envRT.dispose();

    this.disposableGeos.forEach((g) => g.dispose());
    this.disposableMats.forEach((m) => m.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
