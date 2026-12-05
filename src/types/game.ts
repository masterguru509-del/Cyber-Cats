export type FighterId = 'lumen' | 'umbra';

export type FighterForm = 'robot' | 'beast' | 'hybrid';

export type LanguageCode = 'ru' | 'en' | 'zh';

export type DifficultyMode = 'easy' | 'normal' | 'hard';

export type PlayMode = 'story' | 'duel';

export type HitZone = 'high' | 'mid' | 'low' | 'overhead';

export type ComboRank = 1 | 2 | 3;

export type VisualEvolutionTier = 1 | 2 | 3 | 4 | 5;

export type StrikeDiscipline = 'boxing' | 'kickboxing' | 'muay_thai';

export type StrikeCategory = 'punch' | 'kick' | 'elbow' | 'knee';

export type StrikeSoundKind =
  | 'melee'
  | 'low_kick'
  | 'body_kick'
  | 'spin_kick'
  | 'elbow_knee'
  | 'backfist'
  | 'spin_elbow'
  | 'overhand'
  | 'flying_knee';

export type StrikeMoveId =
  | 'jab'
  | 'cross'
  | 'lead_hook'
  | 'rear_hook'
  | 'uppercut'
  | 'body_hook'
  | 'slip_counter_cross'
  | 'overhand'
  | 'spinning_backfist'
  | 'low_kick'
  | 'body_kick'
  | 'high_kick'
  | 'switch_kick'
  | 'teep'
  | 'side_kick'
  | 'spin_back_kick'
  | 'question_mark_kick'
  | 'horiz_elbow'
  | 'diag_elbow'
  | 'spin_elbow'
  | 'driving_knee'
  | 'flying_knee';

export type TripleSequence = [StrikeMoveId, StrikeMoveId, StrikeMoveId];

export interface StrikeMoveDefinition {
  id: StrikeMoveId;
  discipline: StrikeDiscipline;
  category: StrikeCategory;
  hitZone: HitZone;
  damageMult: number;
  knockback: number;
  postureDamage: number;
  duration: number;
  reach: number;
  legStagger?: boolean;
  canClinch?: boolean;
  isSpin?: boolean;
  isAerial?: boolean;
  soundKind: StrikeSoundKind;
}

export type ComboId =
  | 'one_two'
  | 'jab_cross_hook'
  | 'low_kick_combo'
  | 'teep_cross_hook'
  | 'muay_thai_elbows'
  | 'uppercut_hook'
  | 'muay_thai_knee'
  | 'slip_counter'
  | 'double_roundhouse'
  | 'high_kick_combo'
  | 'switch_kick_cross'
  | 'spin_back_kick_combo'
  | 'question_mark_combo';

export type SkillId =
  | 'air_drop_strike'
  | 'crouch_low_sweep'
  | 'low_duck_roll'
  | 'rising_uppercut'
  | 'iron_chassis'
  | 'twin_plasma_bolt'
  | 'claw_tempering'
  | 'whip_shockwave'
  | 'core_siphon'
  | 'meteor_slam'
  | 'reactive_shield'
  | 'omega_plating';

export type EnemyArchetypeId =
  | 'stalker_recruit'
  | 'shield_bruiser'
  | 'plasma_sniper'
  | 'low_sweeper'
  | 'boss_titan'
  | 'agile_striker'
  | 'cyber_assassin'
  | 'armored_juggernaut'
  | 'bio_vanguard'
  | 'boss_omega';

export type ComboStyleChoice = 'auto' | ComboId;

export type AiMood = 'stalk' | 'attack' | 'evade' | 'intimidated';

export type GamePhase =
  | 'MENU'
  | 'TRAILER'
  | 'ROUND_INTRO'
  | 'FIGHTING'
  | 'PAUSED'
  | 'ROUND_OVER'
  | 'MATCH_OVER';

export type FighterAction =
  | 'idle'
  | 'move'
  | 'jump'
  | 'crouch'
  | 'dash'
  | 'slip'
  | 'melee'
  | 'air_strike'
  | 'crouch_sweep'
  | 'meteor_slam'
  | 'plasma'
  | 'whip'
  | 'clinch_knee'
  | 'clinched'
  | 'clinch_escape'
  | 'block'
  | 'hit'
  | 'transform'
  | 'ko'
  | 'victory';

export type InputCommand =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'jump'
  | 'crouch'
  | 'dash'
  | 'slip'
  | 'melee'
  | 'low_kick'
  | 'muay_thai'
  | 'random_chain'
  | 'plasma'
  | 'whip'
  | 'block'
  | 'transform';

export type AiTierLevel = 1 | 2 | 3 | 4;

export interface ComboDefinition {
  id: ComboId;
  keyHint: string;
  discipline: 'boxing' | 'kickboxing' | 'muay_thai';
  minLevel: number;
  unlockCost: number;
  unlockWins: number;
  duration: number;
  beastDuration: number;
  reach: number;
  hitWindows: number[];
  hitDamages: number[];
  hitZones: HitZone[];
  knockback: number[];
  postureDamage: number[];
  legStagger?: boolean;
  heavyFinal: boolean;
}

export const STARTER_COMBOS: ComboId[] = [
  'one_two',
  'jab_cross_hook',
  'low_kick_combo',
  'teep_cross_hook',
  'muay_thai_elbows',
  'switch_kick_cross',
  'spin_back_kick_combo',
];

export const DEFAULT_ATTACK_EVOLUTIONS: Record<ComboId, ComboRank> = {
  one_two: 1,
  jab_cross_hook: 1,
  low_kick_combo: 1,
  teep_cross_hook: 1,
  muay_thai_elbows: 1,
  uppercut_hook: 1,
  muay_thai_knee: 1,
  slip_counter: 1,
  double_roundhouse: 1,
  high_kick_combo: 1,
  switch_kick_cross: 1,
  spin_back_kick_combo: 1,
  question_mark_combo: 1,
};

export const COMBO_RANK_UPGRADES: Record<2 | 3, { minLevel: number; cost: number; dmgBonus: number; reachBonus: number; speedMult: number }> = {
  2: { minLevel: 4, cost: 90, dmgBonus: 0.16, reachBonus: 0.18, speedMult: 0.96 },
  3: { minLevel: 10, cost: 190, dmgBonus: 0.34, reachBonus: 0.34, speedMult: 0.91 },
};

export const COMBO_CATALOG: ComboDefinition[] = [
  {
    id: 'one_two',
    keyHint: '1',
    discipline: 'boxing',
    minLevel: 1,
    unlockCost: 0,
    unlockWins: 0,
    duration: 0.52,
    beastDuration: 0.42,
    reach: 2.42,
    hitWindows: [0.16, 0.46],
    hitDamages: [0.46, 0.78],
    hitZones: ['high', 'mid'],
    knockback: [1.6, 4.4],
    postureDamage: [10, 18],
    heavyFinal: false,
  },
  {
    id: 'jab_cross_hook',
    keyHint: '2',
    discipline: 'boxing',
    minLevel: 1,
    unlockCost: 0,
    unlockWins: 0,
    duration: 0.7,
    beastDuration: 0.56,
    reach: 2.48,
    hitWindows: [0.13, 0.36, 0.62],
    hitDamages: [0.38, 0.58, 0.78],
    hitZones: ['high', 'mid', 'high'],
    knockback: [1.5, 2.2, 5.8],
    postureDamage: [10, 15, 26],
    heavyFinal: true,
  },
  {
    id: 'low_kick_combo',
    keyHint: '3',
    discipline: 'kickboxing',
    minLevel: 1,
    unlockCost: 0,
    unlockWins: 0,
    duration: 0.78,
    beastDuration: 0.64,
    reach: 2.78,
    hitWindows: [0.12, 0.37, 0.65],
    hitDamages: [0.38, 0.72, 0.8],
    hitZones: ['high', 'low', 'mid'],
    knockback: [1.4, 3.4, 5.2],
    postureDamage: [9, 26, 20],
    legStagger: true,
    heavyFinal: true,
  },
  {
    id: 'teep_cross_hook',
    keyHint: '4',
    discipline: 'kickboxing',
    minLevel: 1,
    unlockCost: 0,
    unlockWins: 0,
    duration: 0.78,
    beastDuration: 0.64,
    reach: 2.86,
    hitWindows: [0.16, 0.44, 0.7],
    hitDamages: [0.5, 0.58, 0.82],
    hitZones: ['mid', 'mid', 'high'],
    knockback: [6.8, 2.4, 5.6],
    postureDamage: [22, 16, 26],
    heavyFinal: true,
  },
  {
    id: 'muay_thai_elbows',
    keyHint: '5',
    discipline: 'muay_thai',
    minLevel: 1,
    unlockCost: 0,
    unlockWins: 0,
    duration: 0.74,
    beastDuration: 0.6,
    reach: 2.38,
    hitWindows: [0.13, 0.39, 0.65],
    hitDamages: [0.4, 0.68, 0.96],
    hitZones: ['high', 'high', 'overhead'],
    knockback: [1.4, 2.8, 6.2],
    postureDamage: [12, 28, 38],
    heavyFinal: true,
  },
  {
    id: 'uppercut_hook',
    keyHint: '6',
    discipline: 'boxing',
    minLevel: 3,
    unlockCost: 80,
    unlockWins: 2,
    duration: 0.72,
    beastDuration: 0.58,
    reach: 2.44,
    hitWindows: [0.13, 0.38, 0.64],
    hitDamages: [0.42, 0.7, 0.84],
    hitZones: ['high', 'mid', 'high'],
    knockback: [1.5, 3.2, 6.4],
    postureDamage: [10, 24, 28],
    heavyFinal: true,
  },
  {
    id: 'muay_thai_knee',
    keyHint: '7',
    discipline: 'muay_thai',
    minLevel: 4,
    unlockCost: 100,
    unlockWins: 3,
    duration: 0.78,
    beastDuration: 0.64,
    reach: 2.52,
    hitWindows: [0.14, 0.38, 0.65],
    hitDamages: [0.44, 0.6, 1.02],
    hitZones: ['mid', 'high', 'mid'],
    knockback: [2.0, 2.5, 7.6],
    postureDamage: [14, 22, 42],
    heavyFinal: true,
  },
  {
    id: 'slip_counter',
    keyHint: '8',
    discipline: 'boxing',
    minLevel: 5,
    unlockCost: 120,
    unlockWins: 4,
    duration: 0.66,
    beastDuration: 0.54,
    reach: 2.54,
    hitWindows: [0.28, 0.56],
    hitDamages: [0.74, 0.9],
    hitZones: ['mid', 'high'],
    knockback: [2.6, 6.2],
    postureDamage: [22, 28],
    heavyFinal: true,
  },
  {
    id: 'double_roundhouse',
    keyHint: '9',
    discipline: 'kickboxing',
    minLevel: 6,
    unlockCost: 145,
    unlockWins: 5,
    duration: 0.82,
    beastDuration: 0.68,
    reach: 2.86,
    hitWindows: [0.16, 0.44, 0.72],
    hitDamages: [0.4, 0.66, 1.02],
    hitZones: ['high', 'low', 'high'],
    knockback: [1.6, 3.6, 7.4],
    postureDamage: [10, 28, 32],
    legStagger: true,
    heavyFinal: true,
  },
  {
    id: 'high_kick_combo',
    keyHint: '0',
    discipline: 'kickboxing',
    minLevel: 7,
    unlockCost: 160,
    unlockWins: 6,
    duration: 0.8,
    beastDuration: 0.66,
    reach: 2.86,
    hitWindows: [0.12, 0.38, 0.66],
    hitDamages: [0.42, 0.68, 1.06],
    hitZones: ['high', 'mid', 'high'],
    knockback: [1.6, 2.8, 7.8],
    postureDamage: [10, 22, 34],
    heavyFinal: true,
  },
  {
    id: 'switch_kick_cross',
    keyHint: 'Z',
    discipline: 'kickboxing',
    minLevel: 1,
    unlockCost: 0,
    unlockWins: 0,
    duration: 0.8,
    beastDuration: 0.66,
    reach: 2.84,
    hitWindows: [0.16, 0.44, 0.7],
    hitDamages: [0.6, 0.56, 0.88],
    hitZones: ['mid', 'mid', 'low'],
    knockback: [3.4, 2.2, 4.8],
    postureDamage: [22, 16, 28],
    legStagger: true,
    heavyFinal: true,
  },
  {
    id: 'spin_back_kick_combo',
    keyHint: 'X',
    discipline: 'kickboxing',
    minLevel: 1,
    unlockCost: 0,
    unlockWins: 0,
    duration: 0.86,
    beastDuration: 0.7,
    reach: 2.94,
    hitWindows: [0.13, 0.35, 0.7],
    hitDamages: [0.4, 0.56, 1.12],
    hitZones: ['high', 'mid', 'mid'],
    knockback: [1.5, 2.2, 8.6],
    postureDamage: [10, 16, 40],
    heavyFinal: true,
  },
  {
    id: 'question_mark_combo',
    keyHint: 'B',
    discipline: 'kickboxing',
    minLevel: 3,
    unlockCost: 85,
    unlockWins: 2,
    duration: 0.84,
    beastDuration: 0.68,
    reach: 2.9,
    hitWindows: [0.14, 0.4, 0.7],
    hitDamages: [0.48, 0.6, 1.08],
    hitZones: ['low', 'high', 'overhead'],
    knockback: [2.4, 2.2, 7.4],
    postureDamage: [18, 16, 38],
    legStagger: true,
    heavyFinal: true,
  },
];

export interface SkillDefinition {
  id: SkillId;
  minLevel: number;
  cost: number;
  category: 'vertical' | 'combat' | 'armor';
}

export const SKILL_CATALOG: SkillDefinition[] = [
  { id: 'air_drop_strike', minLevel: 2, cost: 60, category: 'vertical' },
  { id: 'crouch_low_sweep', minLevel: 2, cost: 60, category: 'vertical' },
  { id: 'low_duck_roll', minLevel: 3, cost: 75, category: 'vertical' },
  { id: 'rising_uppercut', minLevel: 4, cost: 95, category: 'vertical' },
  { id: 'iron_chassis', minLevel: 5, cost: 110, category: 'armor' },
  { id: 'twin_plasma_bolt', minLevel: 6, cost: 130, category: 'combat' },
  { id: 'claw_tempering', minLevel: 7, cost: 145, category: 'combat' },
  { id: 'whip_shockwave', minLevel: 8, cost: 160, category: 'combat' },
  { id: 'core_siphon', minLevel: 9, cost: 175, category: 'armor' },
  { id: 'meteor_slam', minLevel: 12, cost: 220, category: 'vertical' },
  { id: 'reactive_shield', minLevel: 14, cost: 240, category: 'armor' },
  { id: 'omega_plating', minLevel: 20, cost: 340, category: 'armor' },
];

export interface ArchetypeTuning {
  id: EnemyArchetypeId;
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

export const ENEMY_ARCHETYPES: Record<EnemyArchetypeId, ArchetypeTuning> = {
  stalker_recruit: {
    id: 'stalker_recruit',
    thinkMin: 0.56,
    thinkMax: 0.88,
    missBiasRad: 0.34,
    whiffChance: 0.36,
    evadeChance: 0.06,
    blockChance: 0.1,
    crouchChance: 0.04,
    jumpChance: 0.02,
    plasmaBias: 0.14,
    lowBias: 0.14,
    fearThreshold: 0.56,
    speedFactor: 0.74,
    dmgFactor: 0.62,
    aggression: 0.34,
    allowCoreTransform: false,
    postAttackBreather: 0.72,
    combos: ['one_two', 'low_kick_combo'],
  },
  shield_bruiser: {
    id: 'shield_bruiser',
    thinkMin: 0.44,
    thinkMax: 0.7,
    missBiasRad: 0.25,
    whiffChance: 0.22,
    evadeChance: 0.06,
    blockChance: 0.42,
    crouchChance: 0.1,
    jumpChance: 0.02,
    plasmaBias: 0.12,
    lowBias: 0.18,
    fearThreshold: 0.38,
    speedFactor: 0.78,
    dmgFactor: 0.74,
    aggression: 0.44,
    allowCoreTransform: false,
    postAttackBreather: 0.56,
    combos: ['one_two', 'jab_cross_hook', 'muay_thai_elbows'],
  },
  plasma_sniper: {
    id: 'plasma_sniper',
    thinkMin: 0.38,
    thinkMax: 0.62,
    missBiasRad: 0.18,
    whiffChance: 0.2,
    evadeChance: 0.2,
    blockChance: 0.18,
    crouchChance: 0.24,
    jumpChance: 0.08,
    plasmaBias: 0.52,
    lowBias: 0.18,
    fearThreshold: 0.48,
    speedFactor: 0.85,
    dmgFactor: 0.78,
    aggression: 0.48,
    allowCoreTransform: false,
    postAttackBreather: 0.48,
    combos: ['one_two', 'teep_cross_hook'],
  },
  low_sweeper: {
    id: 'low_sweeper',
    thinkMin: 0.34,
    thinkMax: 0.56,
    missBiasRad: 0.18,
    whiffChance: 0.18,
    evadeChance: 0.18,
    blockChance: 0.2,
    crouchChance: 0.3,
    jumpChance: 0.08,
    plasmaBias: 0.16,
    lowBias: 0.55,
    fearThreshold: 0.42,
    speedFactor: 0.88,
    dmgFactor: 0.82,
    aggression: 0.55,
    allowCoreTransform: true,
    postAttackBreather: 0.4,
    combos: ['low_kick_combo', 'double_roundhouse', 'teep_cross_hook', 'switch_kick_cross'],
  },
  boss_titan: {
    id: 'boss_titan',
    thinkMin: 0.28,
    thinkMax: 0.46,
    missBiasRad: 0.14,
    whiffChance: 0.12,
    evadeChance: 0.2,
    blockChance: 0.32,
    crouchChance: 0.18,
    jumpChance: 0.12,
    plasmaBias: 0.24,
    lowBias: 0.28,
    fearThreshold: 0.2,
    speedFactor: 0.88,
    dmgFactor: 0.92,
    aggression: 0.62,
    allowCoreTransform: true,
    postAttackBreather: 0.32,
    combos: ['jab_cross_hook', 'uppercut_hook', 'muay_thai_elbows', 'muay_thai_knee', 'low_kick_combo', 'spin_back_kick_combo'],
  },
  agile_striker: {
    id: 'agile_striker',
    thinkMin: 0.24,
    thinkMax: 0.42,
    missBiasRad: 0.14,
    whiffChance: 0.12,
    evadeChance: 0.32,
    blockChance: 0.24,
    crouchChance: 0.22,
    jumpChance: 0.2,
    plasmaBias: 0.2,
    lowBias: 0.25,
    fearThreshold: 0.36,
    speedFactor: 0.96,
    dmgFactor: 0.96,
    aggression: 0.68,
    allowCoreTransform: true,
    postAttackBreather: 0.28,
    combos: ['teep_cross_hook', 'slip_counter', 'double_roundhouse', 'muay_thai_elbows', 'switch_kick_cross'],
  },
  cyber_assassin: {
    id: 'cyber_assassin',
    thinkMin: 0.2,
    thinkMax: 0.35,
    missBiasRad: 0.1,
    whiffChance: 0.08,
    evadeChance: 0.38,
    blockChance: 0.28,
    crouchChance: 0.28,
    jumpChance: 0.24,
    plasmaBias: 0.25,
    lowBias: 0.32,
    fearThreshold: 0.3,
    speedFactor: 1.0,
    dmgFactor: 1.04,
    aggression: 0.74,
    allowCoreTransform: true,
    postAttackBreather: 0.24,
    combos: ['muay_thai_elbows', 'muay_thai_knee', 'slip_counter', 'double_roundhouse', 'high_kick_combo', 'spin_back_kick_combo', 'question_mark_combo'],
  },
  armored_juggernaut: {
    id: 'armored_juggernaut',
    thinkMin: 0.26,
    thinkMax: 0.42,
    missBiasRad: 0.12,
    whiffChance: 0.12,
    evadeChance: 0.14,
    blockChance: 0.44,
    crouchChance: 0.14,
    jumpChance: 0.06,
    plasmaBias: 0.2,
    lowBias: 0.22,
    fearThreshold: 0.18,
    speedFactor: 0.86,
    dmgFactor: 1.14,
    aggression: 0.72,
    allowCoreTransform: true,
    postAttackBreather: 0.3,
    combos: ['jab_cross_hook', 'uppercut_hook', 'muay_thai_knee', 'low_kick_combo', 'spin_back_kick_combo'],
  },
  bio_vanguard: {
    id: 'bio_vanguard',
    thinkMin: 0.17,
    thinkMax: 0.3,
    missBiasRad: 0.09,
    whiffChance: 0.08,
    evadeChance: 0.36,
    blockChance: 0.36,
    crouchChance: 0.28,
    jumpChance: 0.25,
    plasmaBias: 0.36,
    lowBias: 0.3,
    fearThreshold: 0.24,
    speedFactor: 1.02,
    dmgFactor: 1.2,
    aggression: 0.78,
    allowCoreTransform: true,
    postAttackBreather: 0.2,
    combos: ['teep_cross_hook', 'muay_thai_elbows', 'muay_thai_knee', 'double_roundhouse', 'high_kick_combo', 'switch_kick_cross', 'question_mark_combo'],
  },
  boss_omega: {
    id: 'boss_omega',
    thinkMin: 0.14,
    thinkMax: 0.25,
    missBiasRad: 0.06,
    whiffChance: 0.05,
    evadeChance: 0.42,
    blockChance: 0.4,
    crouchChance: 0.32,
    jumpChance: 0.28,
    plasmaBias: 0.34,
    lowBias: 0.35,
    fearThreshold: 0.12,
    speedFactor: 1.06,
    dmgFactor: 1.32,
    aggression: 0.84,
    allowCoreTransform: true,
    postAttackBreather: 0.16,
    combos: [
      'one_two',
      'jab_cross_hook',
      'low_kick_combo',
      'teep_cross_hook',
      'muay_thai_elbows',
      'muay_thai_knee',
      'double_roundhouse',
      'high_kick_combo',
      'switch_kick_cross',
      'spin_back_kick_combo',
      'question_mark_combo',
    ],
  },
};

export interface StoryChapterConfig {
  chapter: number;
  archetype: EnemyArchetypeId;
  recommendedLevel: number;
  isBoss: boolean;
  hpMultiplier: number;
  rewardDollars: number;
  rewardXp: number;
  difficultyBase: DifficultyMode;
}

export const STORY_CHAPTERS: StoryChapterConfig[] = [
  { chapter: 1, archetype: 'stalker_recruit', recommendedLevel: 1, isBoss: false, hpMultiplier: 0.88, rewardDollars: 65, rewardXp: 130, difficultyBase: 'easy' },
  { chapter: 2, archetype: 'shield_bruiser', recommendedLevel: 3, isBoss: false, hpMultiplier: 1.05, rewardDollars: 90, rewardXp: 180, difficultyBase: 'normal' },
  { chapter: 3, archetype: 'plasma_sniper', recommendedLevel: 5, isBoss: false, hpMultiplier: 1.12, rewardDollars: 115, rewardXp: 230, difficultyBase: 'normal' },
  { chapter: 4, archetype: 'low_sweeper', recommendedLevel: 7, isBoss: false, hpMultiplier: 1.22, rewardDollars: 140, rewardXp: 290, difficultyBase: 'normal' },
  { chapter: 5, archetype: 'boss_titan', recommendedLevel: 10, isBoss: true, hpMultiplier: 1.55, rewardDollars: 240, rewardXp: 460, difficultyBase: 'normal' },
  { chapter: 6, archetype: 'agile_striker', recommendedLevel: 13, isBoss: false, hpMultiplier: 1.48, rewardDollars: 185, rewardXp: 380, difficultyBase: 'normal' },
  { chapter: 7, archetype: 'cyber_assassin', recommendedLevel: 16, isBoss: false, hpMultiplier: 1.65, rewardDollars: 220, rewardXp: 460, difficultyBase: 'hard' },
  { chapter: 8, archetype: 'armored_juggernaut', recommendedLevel: 20, isBoss: false, hpMultiplier: 1.88, rewardDollars: 260, rewardXp: 560, difficultyBase: 'hard' },
  { chapter: 9, archetype: 'bio_vanguard', recommendedLevel: 25, isBoss: false, hpMultiplier: 2.15, rewardDollars: 310, rewardXp: 680, difficultyBase: 'hard' },
  { chapter: 10, archetype: 'boss_omega', recommendedLevel: 30, isBoss: true, hpMultiplier: 2.65, rewardDollars: 450, rewardXp: 950, difficultyBase: 'hard' },
];

export const MAX_PLAYER_LEVEL = 50;

export const EVADE_REGEN_THRESHOLD_SEC = 7.0;
export const EVADE_REGEN_ACTIVE_BONUS_SEC = 1.35;
export const EVADE_REGEN_HP_PER_SEC = 3.2;

export function getXpRequiredForNextLevel(level: number): number {
  const safe = Math.max(1, Math.min(MAX_PLAYER_LEVEL, Math.floor(level)));
  if (safe >= MAX_PLAYER_LEVEL) return 0;
  if (safe === 1) return 75;
  if (safe === 2) return 115;
  return Math.round(45 + 34 * safe + 6.8 * Math.pow(safe, 1.56));
}

export function getRoundRewards(
  difficulty: DifficultyMode,
  playerWonRound: boolean,
  roundDamageDealt: number,
): { xp: number; dollars: number } {
  const baseWinXp = difficulty === 'hard' ? 85 : difficulty === 'normal' ? 62 : 48;
  const baseWinDollars = difficulty === 'hard' ? 45 : difficulty === 'normal' ? 30 : 20;
  const dmgXp = Math.round(Math.max(0, roundDamageDealt) * 0.24);
  if (playerWonRound) {
    return {
      xp: Math.max(55, baseWinXp + dmgXp),
      dollars: baseWinDollars,
    };
  }
  return {
    xp: Math.max(20, 18 + Math.round(dmgXp * 0.65)),
    dollars: 6,
  };
}

export interface LevelProgressInfo {
  level: number;
  totalXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progressPct: number;
  visualTier: VisualEvolutionTier;
}

export function getVisualTierForLevel(level: number): VisualEvolutionTier {
  if (level >= 35) return 5;
  if (level >= 20) return 4;
  if (level >= 10) return 3;
  if (level >= 5) return 2;
  return 1;
}

export function computeLevelProgress(rawTotalXp: number): LevelProgressInfo {
  let totalXp = Math.max(0, Math.round(rawTotalXp));
  let level = 1;
  let consumed = 0;

  while (level < MAX_PLAYER_LEVEL) {
    const req = getXpRequiredForNextLevel(level);
    if (totalXp - consumed < req) {
      const xpIntoLevel = totalXp - consumed;
      return {
        level,
        totalXp,
        xpIntoLevel,
        xpForNextLevel: req,
        progressPct: Math.min(100, Math.round((xpIntoLevel / Math.max(1, req)) * 100)),
        visualTier: getVisualTierForLevel(level),
      };
    }
    consumed += req;
    level++;
  }

  return {
    level: MAX_PLAYER_LEVEL,
    totalXp,
    xpIntoLevel: 0,
    xpForNextLevel: 0,
    progressPct: 100,
    visualTier: 5,
  };
}

export function getPlayerMaxHp(level: number, unlockedSkills: SkillId[]): number {
  const safeLv = Math.max(1, Math.min(MAX_PLAYER_LEVEL, level));
  let bonus = 0;
  if (unlockedSkills.includes('iron_chassis')) bonus += 25;
  if (unlockedSkills.includes('omega_plating')) bonus += 35;
  return Math.round(100 + (safeLv - 1) * 2.45 + bonus);
}

export function getPlayerDamageMultiplier(level: number, unlockedSkills: SkillId[]): number {
  const safeLv = Math.max(1, Math.min(MAX_PLAYER_LEVEL, level));
  const skillBonus = unlockedSkills.includes('claw_tempering') ? 1.12 : 1.0;
  return (1 + (safeLv - 1) * 0.022) * skillBonus;
}

export const STRIKE_MOVES: Record<StrikeMoveId, StrikeMoveDefinition> = {
  jab: {
    id: 'jab',
    discipline: 'boxing',
    category: 'punch',
    hitZone: 'high',
    damageMult: 0.4,
    knockback: 1.5,
    postureDamage: 10,
    duration: 0.2,
    reach: 2.45,
    soundKind: 'melee',
  },
  cross: {
    id: 'cross',
    discipline: 'boxing',
    category: 'punch',
    hitZone: 'mid',
    damageMult: 0.64,
    knockback: 3.4,
    postureDamage: 16,
    duration: 0.25,
    reach: 2.52,
    soundKind: 'melee',
  },
  lead_hook: {
    id: 'lead_hook',
    discipline: 'boxing',
    category: 'punch',
    hitZone: 'high',
    damageMult: 0.68,
    knockback: 4.2,
    postureDamage: 20,
    duration: 0.26,
    reach: 2.42,
    soundKind: 'melee',
  },
  rear_hook: {
    id: 'rear_hook',
    discipline: 'boxing',
    category: 'punch',
    hitZone: 'high',
    damageMult: 0.76,
    knockback: 5.0,
    postureDamage: 24,
    duration: 0.28,
    reach: 2.46,
    soundKind: 'melee',
  },
  uppercut: {
    id: 'uppercut',
    discipline: 'boxing',
    category: 'punch',
    hitZone: 'mid',
    damageMult: 0.74,
    knockback: 4.6,
    postureDamage: 25,
    duration: 0.28,
    reach: 2.4,
    soundKind: 'melee',
  },
  body_hook: {
    id: 'body_hook',
    discipline: 'boxing',
    category: 'punch',
    hitZone: 'mid',
    damageMult: 0.68,
    knockback: 3.0,
    postureDamage: 22,
    duration: 0.26,
    reach: 2.38,
    soundKind: 'melee',
  },
  slip_counter_cross: {
    id: 'slip_counter_cross',
    discipline: 'boxing',
    category: 'punch',
    hitZone: 'mid',
    damageMult: 0.76,
    knockback: 4.4,
    postureDamage: 24,
    duration: 0.27,
    reach: 2.54,
    soundKind: 'melee',
  },
  overhand: {
    id: 'overhand',
    discipline: 'boxing',
    category: 'punch',
    hitZone: 'overhead',
    damageMult: 0.94,
    knockback: 6.4,
    postureDamage: 34,
    duration: 0.33,
    reach: 2.58,
    soundKind: 'overhand',
  },
  spinning_backfist: {
    id: 'spinning_backfist',
    discipline: 'boxing',
    category: 'punch',
    hitZone: 'high',
    damageMult: 0.88,
    knockback: 6.0,
    postureDamage: 30,
    duration: 0.34,
    reach: 2.6,
    isSpin: true,
    soundKind: 'backfist',
  },
  low_kick: {
    id: 'low_kick',
    discipline: 'kickboxing',
    category: 'kick',
    hitZone: 'low',
    damageMult: 0.66,
    knockback: 3.2,
    postureDamage: 24,
    duration: 0.28,
    reach: 2.76,
    legStagger: true,
    canClinch: true,
    soundKind: 'low_kick',
  },
  body_kick: {
    id: 'body_kick',
    discipline: 'kickboxing',
    category: 'kick',
    hitZone: 'mid',
    damageMult: 0.86,
    knockback: 5.4,
    postureDamage: 30,
    duration: 0.31,
    reach: 2.84,
    canClinch: true,
    soundKind: 'body_kick',
  },
  high_kick: {
    id: 'high_kick',
    discipline: 'kickboxing',
    category: 'kick',
    hitZone: 'high',
    damageMult: 0.98,
    knockback: 7.2,
    postureDamage: 34,
    duration: 0.33,
    reach: 2.86,
    soundKind: 'low_kick',
  },
  switch_kick: {
    id: 'switch_kick',
    discipline: 'kickboxing',
    category: 'kick',
    hitZone: 'mid',
    damageMult: 0.78,
    knockback: 4.8,
    postureDamage: 26,
    duration: 0.3,
    reach: 2.82,
    canClinch: true,
    soundKind: 'low_kick',
  },
  teep: {
    id: 'teep',
    discipline: 'kickboxing',
    category: 'kick',
    hitZone: 'mid',
    damageMult: 0.56,
    knockback: 6.8,
    postureDamage: 24,
    duration: 0.27,
    reach: 2.88,
    canClinch: true,
    soundKind: 'low_kick',
  },
  side_kick: {
    id: 'side_kick',
    discipline: 'kickboxing',
    category: 'kick',
    hitZone: 'mid',
    damageMult: 0.84,
    knockback: 7.4,
    postureDamage: 30,
    duration: 0.32,
    reach: 2.9,
    canClinch: true,
    soundKind: 'low_kick',
  },
  spin_back_kick: {
    id: 'spin_back_kick',
    discipline: 'kickboxing',
    category: 'kick',
    hitZone: 'mid',
    damageMult: 1.08,
    knockback: 8.4,
    postureDamage: 38,
    duration: 0.38,
    reach: 2.94,
    isSpin: true,
    soundKind: 'spin_kick',
  },
  question_mark_kick: {
    id: 'question_mark_kick',
    discipline: 'kickboxing',
    category: 'kick',
    hitZone: 'overhead',
    damageMult: 1.02,
    knockback: 7.0,
    postureDamage: 36,
    duration: 0.36,
    reach: 2.88,
    soundKind: 'spin_kick',
  },
  horiz_elbow: {
    id: 'horiz_elbow',
    discipline: 'muay_thai',
    category: 'elbow',
    hitZone: 'high',
    damageMult: 0.72,
    knockback: 3.2,
    postureDamage: 26,
    duration: 0.25,
    reach: 2.32,
    soundKind: 'elbow_knee',
  },
  diag_elbow: {
    id: 'diag_elbow',
    discipline: 'muay_thai',
    category: 'elbow',
    hitZone: 'overhead',
    damageMult: 0.88,
    knockback: 5.0,
    postureDamage: 34,
    duration: 0.28,
    reach: 2.36,
    soundKind: 'elbow_knee',
  },
  spin_elbow: {
    id: 'spin_elbow',
    discipline: 'muay_thai',
    category: 'elbow',
    hitZone: 'high',
    damageMult: 1.02,
    knockback: 6.8,
    postureDamage: 38,
    duration: 0.36,
    reach: 2.46,
    isSpin: true,
    soundKind: 'spin_elbow',
  },
  driving_knee: {
    id: 'driving_knee',
    discipline: 'muay_thai',
    category: 'knee',
    hitZone: 'mid',
    damageMult: 0.86,
    knockback: 6.2,
    postureDamage: 32,
    duration: 0.3,
    reach: 2.48,
    soundKind: 'elbow_knee',
  },
  flying_knee: {
    id: 'flying_knee',
    discipline: 'muay_thai',
    category: 'knee',
    hitZone: 'overhead',
    damageMult: 1.14,
    knockback: 8.2,
    postureDamage: 42,
    duration: 0.4,
    reach: 2.76,
    isAerial: true,
    soundKind: 'flying_knee',
  },
};

export const TRIPLE_COMBO_LIBRARY: TripleSequence[] = [
  ['jab', 'cross', 'lead_hook'],
  ['jab', 'body_hook', 'overhand'],
  ['jab', 'uppercut', 'rear_hook'],
  ['slip_counter_cross', 'body_hook', 'spinning_backfist'],
  ['lead_hook', 'uppercut', 'overhand'],
  ['jab', 'low_kick', 'cross'],
  ['switch_kick', 'cross', 'body_kick'],
  ['low_kick', 'lead_hook', 'high_kick'],
  ['teep', 'side_kick', 'spin_back_kick'],
  ['low_kick', 'lead_hook', 'question_mark_kick'],
  ['switch_kick', 'cross', 'spinning_backfist'],
  ['jab', 'low_kick', 'body_kick'],
  ['lead_hook', 'switch_kick', 'high_kick'],
  ['jab', 'horiz_elbow', 'diag_elbow'],
  ['teep', 'diag_elbow', 'spin_elbow'],
  ['cross', 'lead_hook', 'driving_knee'],
  ['body_kick', 'diag_elbow', 'flying_knee'],
  ['horiz_elbow', 'spinning_backfist', 'driving_knee'],
  ['low_kick', 'spin_elbow', 'flying_knee'],
  ['side_kick', 'overhand', 'spin_back_kick'],
];

export const COMBO_BASE_TRIPLES: Record<ComboId, StrikeMoveId[]> = {
  one_two: ['jab', 'cross'],
  jab_cross_hook: ['jab', 'cross', 'lead_hook'],
  low_kick_combo: ['jab', 'low_kick', 'cross'],
  teep_cross_hook: ['teep', 'cross', 'lead_hook'],
  muay_thai_elbows: ['jab', 'horiz_elbow', 'diag_elbow'],
  uppercut_hook: ['jab', 'uppercut', 'rear_hook'],
  muay_thai_knee: ['cross', 'lead_hook', 'driving_knee'],
  slip_counter: ['slip_counter_cross', 'lead_hook'],
  double_roundhouse: ['jab', 'low_kick', 'high_kick'],
  high_kick_combo: ['jab', 'switch_kick', 'high_kick'],
  switch_kick_cross: ['switch_kick', 'cross', 'low_kick'],
  spin_back_kick_combo: ['lead_hook', 'cross', 'spin_back_kick'],
  question_mark_combo: ['low_kick', 'lead_hook', 'question_mark_kick'],
};

const KICK_OPENERS_AND_MIDS: StrikeMoveId[] = [
  'low_kick',
  'body_kick',
  'switch_kick',
  'teep',
  'side_kick',
];

const KICK_FINISHERS: StrikeMoveId[] = [
  'body_kick',
  'high_kick',
  'low_kick',
  'side_kick',
  'spin_back_kick',
  'question_mark_kick',
  'flying_knee',
];

const MUAY_THAI_POOL: StrikeMoveId[] = [
  'horiz_elbow',
  'diag_elbow',
  'spin_elbow',
  'driving_knee',
  'flying_knee',
  'teep',
  'body_kick',
  'low_kick',
];

function pickDifferentCombo(excludeIdx: number, poolSize: number): number {
  if (poolSize <= 1) return 0;
  let idx = Math.floor(Math.random() * poolSize);
  if (idx === excludeIdx) {
    idx = (idx + 1 + Math.floor(Math.random() * (poolSize - 1))) % poolSize;
  }
  return idx;
}

export function generateMixedStrikeSequence(
  mode: 'full' | 'kick_mix' | 'muay_thai_mix',
  dist: number,
  targetBlocking: boolean,
  lastSeq?: StrikeMoveId[],
): TripleSequence {
  const libLen = TRIPLE_COMBO_LIBRARY.length;

  for (let attempt = 0; attempt < 8; attempt++) {
    let seq: TripleSequence;

    if (mode === 'kick_mix') {
      // Kick-heavy dynamic alternation: Kick + Bridge(Punch/Elbow/Kick) + Diverse Kick/Flying Knee
      const aIdx = Math.floor(Math.random() * libLen);
      const bIdx = pickDifferentCombo(aIdx, libLen);
      const firstKick =
        KICK_OPENERS_AND_MIDS[Math.floor(Math.random() * KICK_OPENERS_AND_MIDS.length)];
      const useHybridKickMid = Math.random() < 0.35;
      const bridgePool: StrikeMoveId[] = useHybridKickMid
        ? ['body_kick', 'low_kick', 'switch_kick', 'side_kick']
        : ['cross', 'lead_hook', 'overhand', 'spinning_backfist', 'spin_elbow', 'diag_elbow'];
      let second = bridgePool[Math.floor(Math.random() * bridgePool.length)];
      if (second === firstKick) {
        second = TRIPLE_COMBO_LIBRARY[bIdx][1];
      }
      const finPool = KICK_FINISHERS.filter((m) => m !== firstKick && m !== second);
      const third =
        finPool[Math.floor(Math.random() * finPool.length)] ??
        TRIPLE_COMBO_LIBRARY[bIdx][2];
      seq = [firstKick, second, third];
    } else if (mode === 'muay_thai_mix') {
      const aIdx = Math.floor(Math.random() * libLen);
      const cIdx = pickDifferentCombo(aIdx, libLen);
      const first: StrikeMoveId =
        Math.random() < 0.55
          ? (['teep', 'low_kick', 'body_kick', 'jab', 'cross'][Math.floor(Math.random() * 5)] as StrikeMoveId)
          : TRIPLE_COMBO_LIBRARY[aIdx][0];
      const midCand = MUAY_THAI_POOL.filter((m) => m !== first);
      const second = midCand[Math.floor(Math.random() * midCand.length)] ?? 'diag_elbow';
      const finCand: StrikeMoveId[] = (
        ['spin_elbow', 'flying_knee', 'driving_knee', 'diag_elbow', 'body_kick', 'overhand'] as StrikeMoveId[]
      ).filter((m) => m !== first && m !== second);
      const third =
        finCand[Math.floor(Math.random() * finCand.length)] ?? TRIPLE_COMBO_LIBRARY[cIdx][2];
      seq = [first, second, third];
    } else {
      // 'full' cross-style mixer: Pure triple (~25%), 2+1 splice (~38%), or 1+1+1 hybrid (~37%)
      const roll = Math.random();
      const idxA = Math.floor(Math.random() * libLen);
      const idxB = pickDifferentCombo(idxA, libLen);
      const idxC = pickDifferentCombo(idxB, libLen);

      if (roll < 0.25) {
        const base = TRIPLE_COMBO_LIBRARY[idxA];
        seq = [base[0], base[1], base[2]];
      } else if (roll < 0.63) {
        // 2+1 Splice: 2 strikes from Combo A + 1 finisher from Combo C
        const comboA = TRIPLE_COMBO_LIBRARY[idxA];
        const comboC = TRIPLE_COMBO_LIBRARY[idxC];
        const useFirstTwo = Math.random() < 0.72;
        const s0 = useFirstTwo ? comboA[0] : comboA[1];
        const s1 = useFirstTwo ? comboA[1] : comboA[2];
        let s2 = Math.random() < 0.7 ? comboC[2] : comboC[0];
        if (s2 === s1 || s2 === s0) {
          const alts: StrikeMoveId[] = [
            'overhand',
            'spin_elbow',
            'flying_knee',
            'body_kick',
            'spinning_backfist',
            'spin_back_kick',
          ];
          s2 = alts.find((m) => m !== s0 && m !== s1) ?? 'overhand';
        }
        seq = [s0, s1, s2];
      } else {
        // 1+1+1 Hybrid across 3 separate combinations (A + B + C)
        const comboA = TRIPLE_COMBO_LIBRARY[idxA];
        const comboB = TRIPLE_COMBO_LIBRARY[idxB];
        const comboC = TRIPLE_COMBO_LIBRARY[idxC];

        const s0 =
          dist > 2.45 && Math.random() < 0.55
            ? KICK_OPENERS_AND_MIDS[Math.floor(Math.random() * KICK_OPENERS_AND_MIDS.length)]
            : comboA[0];
        let s1 = Math.random() < 0.75 ? comboB[1] : comboB[0];
        if (s1 === s0) s1 = comboB[2];

        let s2 =
          targetBlocking && Math.random() < 0.5
            ? (['overhand', 'diag_elbow', 'flying_knee', 'question_mark_kick', 'spin_elbow'][
                Math.floor(Math.random() * 5)
              ] as StrikeMoveId)
            : Math.random() < 0.78
              ? comboC[2]
              : comboC[0];

        if (s2 === s1 || s2 === s0) {
          const fallbackPool: StrikeMoveId[] = [
            'spinning_backfist',
            'spin_elbow',
            'overhand',
            'body_kick',
            'flying_knee',
            'high_kick',
          ];
          s2 = fallbackPool.find((m) => m !== s0 && m !== s1) ?? 'overhand';
        }
        seq = [s0, s1, s2];
      }
    }

    const sameAsLast =
      lastSeq &&
      lastSeq.length === 3 &&
      lastSeq[0] === seq[0] &&
      lastSeq[1] === seq[1] &&
      lastSeq[2] === seq[2];
    if (!sameAsLast || attempt === 7) {
      return seq;
    }
  }

  return ['jab', 'body_kick', 'spin_elbow'];
}

export const DIFFICULTY_REWARDS: Record<DifficultyMode, number> = {
  easy: 50,
  normal: 100,
  hard: 180,
};

export const DIFFICULTY_XP_REWARDS: Record<DifficultyMode, number> = {
  easy: 110,
  normal: 175,
  hard: 280,
};

export function getAiTierForWins(wins: number): AiTierLevel {
  if (wins >= 20) return 4;
  if (wins >= 10) return 3;
  if (wins >= 4) return 2;
  return 1;
}

export function getAiEscalationPercent(wins: number, roundNumber: number): number {
  const safeWins = Math.max(0, Math.min(35, Math.floor(wins)));
  const safeRound = Math.max(1, Math.min(3, Math.floor(roundNumber)));
  return safeWins * 5 + (safeRound - 1) * 5;
}

export function getRingOpponentMaxHp(difficulty: DifficultyMode, wins: number): number {
  const safeWins = Math.max(0, Math.min(35, Math.floor(wins)));
  const diffMult = difficulty === 'hard' ? 1.12 : difficulty === 'easy' ? 0.92 : 1.0;
  return Math.round(100 * diffMult * (1 + safeWins * 0.035));
}

export interface PlayerSaveProfile {
  nickname: string;
  normalizedKey: string;
  dollars: number;
  xp: number;
  level: number;
  wins: number;
  losses: number;
  storyChapter: number;
  completedChapters: number[];
  selectedStoryChapter: number;
  playMode: PlayMode;
  unlockedCombos: ComboId[];
  attackEvolutions: Record<ComboId, ComboRank>;
  unlockedSkills: SkillId[];
  selectedComboStyle: ComboStyleChoice;
  difficulty: DifficultyMode;
  language: LanguageCode;
  lastDailyClaimDate: string | null;
  dailyStreak: number;
  updatedAt: string;
  saveDisplayLabel: string;
}

export interface FighterProfile {
  id: FighterId;
  name: string;
  title: string;
  pride: string;
  tagline: string;
  primaryColorHex: string;
  secondaryColorHex: string;
  accentColorHex: string;
  armorHex: number;
  underframeHex: number;
  glowHex: number;
  speedBase: number;
  meleeDamage: number;
  plasmaDamage: number;
  whipDamage: number;
}

export const FIGHTER_PROFILES: Record<FighterId, FighterProfile> = {
  lumen: {
    id: 'lumen',
    name: 'Люмен',
    title: 'Белый Тигр',
    pride: 'Белый Прайд',
    tagline: 'Кибер-боец света. Титановая броня, ледяные когти и плазменный натиск.',
    primaryColorHex: '#38BDF8',
    secondaryColorHex: '#E2E8F0',
    accentColorHex: '#0EA5E9',
    armorHex: 0xeef4fb,
    underframeHex: 0x1a2230,
    glowHex: 0x38bdf8,
    speedBase: 6.4,
    meleeDamage: 11,
    plasmaDamage: 9,
    whipDamage: 14,
  },
  umbra: {
    id: 'umbra',
    name: 'Умбра',
    title: 'Чёрный Барс',
    pride: 'Чёрный Прайд',
    tagline: 'Боец тьмы. Вороненая графитовая броня, алые когти и сокрушительная мощь.',
    primaryColorHex: '#EF4444',
    secondaryColorHex: '#1F2633',
    accentColorHex: '#DC2626',
    armorHex: 0x222938,
    underframeHex: 0x090c13,
    glowHex: 0xef4444,
    speedBase: 5.9,
    meleeDamage: 13,
    plasmaDamage: 10,
    whipDamage: 15,
  },
};

export interface FighterHudState {
  id: FighterId;
  level: number;
  visualTier: VisualEvolutionTier;
  hp: number;
  maxHp: number;
  posture: number;
  coreCharge: number;
  form: FighterForm;
  formTimer: number;
  action: FighterAction;
  comboId: ComboId;
  activeStrikes: StrikeMoveId[];
  activeStrikeStage: number;
  comboCount: number;
  roundsWon: number;
  isBlocking: boolean;
  isCrouching: boolean;
  isAirborne: boolean;
  legStaggerTimer: number;
  guardBrokenTimer: number;
  evadeStreak: number;
  isRegenerating: boolean;
  evadePaused: boolean;
  bossPhase: 1 | 2 | 3;
  aiMood: AiMood;
}

export interface MatchStats {
  damageDealt: number;
  maxCombo: number;
  transformsUsed: number;
  blocksLanded: number;
  xpEarned: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  playMode: PlayMode;
  storyChapter: number;
  archetypeId: EnemyArchetypeId | null;
  roundNumber: number;
  roundTimer: number;
  difficulty: DifficultyMode;
  aiTier: AiTierLevel;
  aiEscalationPct: number;
  playerWins: number;
  activeComboId: ComboId;
  activeStrikes: StrikeMoveId[];
  player: FighterHudState;
  opponent: FighterHudState;
  bannerText: string | null;
  bannerSubtext: string | null;
  bannerAccent: 'light' | 'dark' | 'gold';
  winnerId: FighterId | null;
  matchWinnerId: FighterId | null;
  trailerElapsed: number;
  trailerDuration: number;
  trailerAct: 1 | 2 | 3 | 4;
  stats: MatchStats;
}
