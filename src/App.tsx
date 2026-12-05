import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpCircle,
  BookOpen,
  Check,
  ChevronRight,
  Crown,
  DollarSign,
  FastForward,
  FileText,
  Film,
  Gamepad2,
  Gift,
  Lock,
  Music,
  Pause,
  Play,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { soundEngine, SYNTH_TRACKS, type SynthTrackId } from './audio/soundEngine';
import { CombatGamepad } from './components/CombatGamepad';
import { DesignAuditModal, type DocTabId } from './components/DesignAuditModal';
import { ArenaEngine } from './game/ArenaEngine';
import { TRANSLATIONS, type UiTranslations } from './i18n/translations';
import {
  buyComboHybrid,
  buySkillHybrid,
  claimDailyBonusHybrid,
  createDefaultProfile,
  evolveComboHybrid,
  getLocalTodayYmd,
  getSavedActiveNickname,
  loadAllSavesHybrid,
  normalizeNickKey,
  sanitizeNicknameInput,
  saveProfileHybrid,
  setSavedActiveNickname,
} from './services/saveService';
import {
  COMBO_CATALOG,
  COMBO_RANK_UPGRADES,
  DIFFICULTY_REWARDS,
  DIFFICULTY_XP_REWARDS,
  EVADE_REGEN_THRESHOLD_SEC,
  MAX_PLAYER_LEVEL,
  SKILL_CATALOG,
  STORY_CHAPTERS,
  computeLevelProgress,
  getAiEscalationPercent,
  getAiTierForWins,
  getPlayerMaxHp,
  type AiTierLevel,
  type ComboId,
  type ComboRank,
  type ComboStyleChoice,
  type DifficultyMode,
  type EnemyArchetypeId,
  type FighterHudState,
  type FighterId,
  type HudSnapshot,
  type InputCommand,
  type LanguageCode,
  type LevelProgressInfo,
  type PlayerSaveProfile,
  type SkillId,
} from './types/game';

const INITIAL_HUD: HudSnapshot = {
  phase: 'MENU',
  playMode: 'story',
  storyChapter: 1,
  archetypeId: 'stalker_recruit',
  roundNumber: 1,
  roundTimer: 60,
  difficulty: 'normal',
  aiTier: 1,
  aiEscalationPct: 0,
  playerWins: 0,
  activeComboId: 'one_two',
  activeStrikes: ['jab', 'cross'],
  player: {
    id: 'lumen',
    level: 1,
    visualTier: 1,
    hp: 100,
    maxHp: 100,
    posture: 100,
    coreCharge: 0,
    form: 'robot',
    formTimer: 0,
    action: 'idle',
    comboId: 'one_two',
    activeStrikes: ['jab', 'cross'],
    activeStrikeStage: 0,
    comboCount: 0,
    roundsWon: 0,
    isBlocking: false,
    isCrouching: false,
    isAirborne: false,
    legStaggerTimer: 0,
    guardBrokenTimer: 0,
    evadeStreak: 0,
    isRegenerating: false,
    evadePaused: false,
    bossPhase: 1,
    aiMood: 'stalk',
  },
  opponent: {
    id: 'umbra',
    level: 1,
    visualTier: 1,
    hp: 100,
    maxHp: 100,
    posture: 100,
    coreCharge: 0,
    form: 'robot',
    formTimer: 0,
    action: 'idle',
    comboId: 'one_two',
    activeStrikes: ['jab', 'cross'],
    activeStrikeStage: 0,
    comboCount: 0,
    roundsWon: 0,
    isBlocking: false,
    isCrouching: false,
    isAirborne: false,
    legStaggerTimer: 0,
    guardBrokenTimer: 0,
    evadeStreak: 0,
    isRegenerating: false,
    evadePaused: false,
    bossPhase: 1,
    aiMood: 'stalk',
  },
  bannerText: null,
  bannerSubtext: null,
  bannerAccent: 'gold',
  winnerId: null,
  matchWinnerId: null,
  trailerElapsed: 0,
  trailerDuration: 28,
  trailerAct: 1,
  stats: {
    damageDealt: 0,
    maxCombo: 0,
    transformsUsed: 0,
    blocksLanded: 0,
    xpEarned: 0,
  },
};

const TRAILER_SEEN_KEY = 'felis_prime_trailer_seen_v1';

function rankRoman(rank: ComboRank): string {
  return rank === 3 ? 'Mk III' : rank === 2 ? 'Mk II' : 'Mk I';
}

function FighterHudBar({
  fighter,
  align,
  isPlayer,
  aiTier,
  aiEscalationPct,
  archetypeId,
  levelInfo,
  t,
}: {
  fighter: FighterHudState;
  align: 'left' | 'right';
  isPlayer: boolean;
  aiTier?: AiTierLevel;
  aiEscalationPct?: number;
  archetypeId?: EnemyArchetypeId | null;
  levelInfo?: LevelProgressInfo;
  t: UiTranslations;
}) {
  const fText = t.fighters[fighter.id];
  const hpPct = Math.max(0, Math.min(100, (fighter.hp / fighter.maxHp) * 100));
  const corePct = Math.max(0, Math.min(100, fighter.coreCharge));
  const isLight = fighter.id === 'lumen';
  const coreReady = fighter.form === 'robot' && corePct >= 100;
  const isOverdrive = fighter.form !== 'robot';

  const hpGradient = isLight
    ? 'linear-gradient(90deg, #0284c7 0%, #38bdf8 60%, #e0f2fe 100%)'
    : 'linear-gradient(90deg, #7f1d1d 0%, #dc2626 55%, #f87171 100%)';

  const coreGradient = isOverdrive
    ? 'linear-gradient(90deg, #d97706 0%, #fbbf24 55%, #fef08a 100%)'
    : coreReady
      ? 'linear-gradient(90deg, #f59e0b 0%, #fde047 100%)'
      : isLight
        ? 'linear-gradient(90deg, #0369a1 0%, #38bdf8 100%)'
        : 'linear-gradient(90deg, #991b1b 0%, #ef4444 100%)';

  const moodTone =
    fighter.aiMood === 'attack'
      ? 'text-rose-300'
      : fighter.aiMood === 'evade'
        ? 'text-cyan-300'
        : fighter.aiMood === 'intimidated'
          ? 'text-amber-300'
          : 'text-slate-300';

  const evadePct = Math.max(
    0,
    Math.min(100, (fighter.evadeStreak / EVADE_REGEN_THRESHOLD_SEC) * 100),
  );

  return (
    <div className={`flex-1 min-w-0 ${align === 'right' ? 'text-right' : 'text-left'}`}>
      <div
        className={`flex items-center justify-between gap-2 mb-1.5 ${
          align === 'right' ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <div
          className={`flex items-center gap-2 min-w-0 ${
            align === 'right' ? 'flex-row-reverse' : ''
          }`}
        >
          <span className="font-display text-sm sm:text-base font-bold tracking-wide text-white truncate">
            {fText.name}
          </span>
          <span className="px-1.5 py-0.5 rounded bg-slate-800/90 border border-white/15 font-mono-num text-[10px] font-bold text-amber-300 shrink-0">
            {t.levelShort} {fighter.level}
          </span>
          {!isPlayer && aiEscalationPct !== undefined && aiEscalationPct > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-rose-950/85 border border-rose-400/45 font-mono-num text-[10px] font-bold text-rose-200 shrink-0">
              {t.aiBonusLabel} +{aiEscalationPct}%
            </span>
          )}
          {!isPlayer && fighter.bossPhase > 1 && (
            <span className="px-1.5 py-0.5 rounded bg-rose-950/90 border border-rose-400/60 text-[10px] font-bold text-rose-200 whitespace-nowrap shrink-0">
              {t.bossPhaseLabel} {fighter.bossPhase}/3
            </span>
          )}
          <span className="hidden md:inline text-xs text-slate-400 truncate">
            {isPlayer
              ? `${fText.title} · ${t.playerTag}`
              : archetypeId
                ? t.archetypes[archetypeId]
                : `${fText.title} · ${t.aiTag}`}
          </span>
          {!isPlayer && (
            <span className={`hidden sm:inline text-[11px] font-semibold whitespace-nowrap ${moodTone}`}>
              {aiTier && !archetypeId ? `${t.aiTiers[aiTier]} · ` : ''}
              {t.aiMoods[fighter.aiMood]}
            </span>
          )}
        </div>
        <span
          className={`font-mono-num text-xs sm:text-sm font-bold shrink-0 transition-colors ${
            fighter.isRegenerating ? 'text-emerald-300' : 'text-slate-200'
          }`}
        >
          {fighter.hp}/{fighter.maxHp}
        </span>
      </div>

      {/* Health Bar */}
      <div
        className={`h-4 sm:h-5 w-full rounded-md bg-[#0a1020] border p-0.5 shadow-inner overflow-hidden transition-colors ${
          fighter.isRegenerating ? 'border-emerald-400/75' : 'border-white/15'
        }`}
      >
        <div
          className={`h-full rounded-sm transition-all duration-150 ${
            align === 'right' ? 'ml-auto' : ''
          }`}
          style={{
            width: `${hpPct}%`,
            background: hpGradient,
            boxShadow: fighter.isRegenerating
              ? '0 0 16px rgba(16, 185, 129, 0.72)'
              : isLight
                ? '0 0 14px rgba(56, 189, 248, 0.55)'
                : '0 0 14px rgba(239, 68, 68, 0.58)',
          }}
        />
      </div>

      {/* Instinct Core Gauge + Posture Bar + Evasion Regen Meter + Round Wins */}
      <div
        className={`mt-1.5 flex items-center gap-3 ${
          align === 'right' ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <div className="flex-1 min-w-0">
          <div className="h-2 w-full rounded-sm bg-[#0a1020] border border-white/10 overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                align === 'right' ? 'ml-auto' : ''
              }`}
              style={{
                width: `${corePct}%`,
                background: coreGradient,
              }}
            />
          </div>
          {/* Posture / Guard & Evasion Streak Micro-Bars */}
          <div className="mt-1 grid grid-cols-2 gap-2 items-center">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="flex-1 h-1.5 rounded-sm bg-[#0a1020] border border-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    align === 'right' ? 'ml-auto' : ''
                  } ${
                    fighter.guardBrokenTimer > 0
                      ? 'bg-rose-500 animate-pulse'
                      : fighter.posture < 35
                        ? 'bg-amber-400'
                        : 'bg-cyan-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, fighter.posture))}%` }}
                />
              </div>
              <span className="font-mono-num text-[9px] font-bold text-slate-400 shrink-0">
                {t.postureLabel} {Math.round(fighter.posture)}%
              </span>
            </div>

            <div
              className={`flex items-center gap-1.5 min-w-0 ${
                align === 'right' ? 'flex-row-reverse' : ''
              }`}
            >
              <div className="flex-1 h-1.5 rounded-sm bg-[#0a1020] border border-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    align === 'right' ? 'ml-auto' : ''
                  } ${
                    fighter.isRegenerating
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]'
                      : fighter.evadePaused
                        ? 'bg-amber-400/75'
                        : 'bg-teal-400/85'
                  }`}
                  style={{ width: `${evadePct}%` }}
                />
              </div>
              <span
                className={`font-mono-num text-[9px] font-bold shrink-0 whitespace-nowrap ${
                  fighter.isRegenerating
                    ? 'text-emerald-300'
                    : fighter.evadePaused
                      ? 'text-amber-300'
                      : 'text-slate-400'
                }`}
              >
                {fighter.isRegenerating
                  ? t.regenActiveLabel
                  : fighter.evadePaused
                    ? t.evadePausedLabel
                    : `${t.evadeLabel} ${fighter.evadeStreak.toFixed(1)}/${EVADE_REGEN_THRESHOLD_SEC}s`}
              </span>
            </div>
          </div>
          <div
            className={`mt-0.5 flex items-center justify-between text-[11px] font-medium ${
              align === 'right' ? 'flex-row-reverse' : ''
            }`}
          >
            <div className={`flex items-center gap-1.5 flex-wrap ${align === 'right' ? 'justify-end' : ''}`}>
              <span
                className={
                  isOverdrive || coreReady ? 'text-amber-300 font-semibold' : 'text-slate-400'
                }
              >
                {t.formWord}: {t.forms[fighter.form].label}
                {coreReady ? ` · ${t.coreReadyHint}` : ''}
                {isOverdrive ? ` · ${Math.ceil(fighter.formTimer)}s` : ''}
              </span>
              {fighter.guardBrokenTimer > 0 && (
                <span className="px-1 py-0.2 rounded bg-rose-950 border border-rose-400/70 text-[9px] font-extrabold text-rose-200 animate-pulse">
                  {t.guardBrokenTag}
                </span>
              )}
              {fighter.legStaggerTimer > 0 && (
                <span className="px-1 py-0.2 rounded bg-amber-950 border border-amber-400/70 text-[9px] font-extrabold text-amber-200">
                  {t.legStaggerTag}
                </span>
              )}
            </div>
            <span className="font-mono-num text-slate-400">{corePct}%</span>
          </div>
        </div>

        {/* Round Win Crystals */}
        <div className="flex items-center gap-1.5 shrink-0">
          {[0, 1].map((idx) => {
            const won = idx < fighter.roundsWon;
            return (
              <span
                key={idx}
                className={`w-3 h-3 rotate-45 border transition-colors ${
                  won
                    ? 'bg-amber-400 border-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.85)]'
                    : 'bg-slate-900 border-white/25'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Live Player XP & Evolution Stage Progress Bar */}
      {isPlayer && levelInfo && (
        <div className="mt-1 flex items-center gap-2 text-[10px] font-semibold">
          <span className="text-sky-300 truncate">{t.evolutionStages[levelInfo.visualTier]}</span>
          <div className="flex-1 h-1.5 rounded-full bg-slate-900/90 border border-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-400 via-amber-300 to-amber-500 transition-all duration-300"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
          <span className="font-mono-num text-amber-200 shrink-0">
            {levelInfo.level >= MAX_PLAYER_LEVEL
              ? 'MAX'
              : `${levelInfo.xpIntoLevel}/${levelInfo.xpForNextLevel} XP`}
          </span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ArenaEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedSide, setSelectedSide] = useState<FighterId>('lumen');
  const [muted, setMuted] = useState(false);
  const [musicTrack, setMusicTrack] = useState<SynthTrackId>(() => soundEngine.getMusicTrack());
  const [gamepadVisible, setGamepadVisible] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [moveGuideOpen, setMoveGuideOpen] = useState(false);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [auditDocTab, setAuditDocTab] = useState<DocTabId>('franchise');
  const [menuMode, setMenuMode] = useState<'ring' | 'story_teaser'>('ring');
  const [evolutionTab, setEvolutionTab] = useState<'combos' | 'skills'>('combos');
  const [quickUpgradeOpen, setQuickUpgradeOpen] = useState(false);
  const [quickUpgradeTab, setQuickUpgradeTab] = useState<'combos' | 'skills'>('combos');

  const [language, setLanguage] = useState<LanguageCode>('ru');
  const [nicknameInput, setNicknameInput] = useState<string>(() => getSavedActiveNickname());
  const [profile, setProfile] = useState<PlayerSaveProfile>(() =>
    createDefaultProfile(getSavedActiveNickname(), 'ru', 'normal'),
  );
  const [savedProfiles, setSavedProfiles] = useState<PlayerSaveProfile[]>([]);
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [lastMatchReward, setLastMatchReward] = useState<number>(0);
  const [lastMatchXp, setLastMatchXp] = useState<number>(0);
  const [lastLevelUp, setLastLevelUp] = useState<{ from: number; to: number } | null>(null);
  const [lastAutoSaveLabel, setLastAutoSaveLabel] = useState<string | null>(null);

  const profileRef = useRef(profile);
  profileRef.current = profile;
  const languageRef = useRef(language);
  languageRef.current = language;
  const moveGuideOpenRef = useRef(moveGuideOpen);
  moveGuideOpenRef.current = moveGuideOpen;
  const auditModalOpenRef = useRef(auditModalOpen);
  auditModalOpenRef.current = auditModalOpen;
  const pausedByGuideRef = useRef(false);
  const matchStartLevelRef = useRef(1);
  const matchRoundXpRef = useRef(0);
  const matchRoundDollarsRef = useRef(0);

  const t = useMemo(() => TRANSLATIONS[language], [language]);
  const levelInfo = useMemo(() => computeLevelProgress(profile.xp), [profile.xp]);
  const playerMaxHpPreview = useMemo(
    () => getPlayerMaxHp(levelInfo.level, profile.unlockedSkills),
    [levelInfo.level, profile.unlockedSkills],
  );

  const showNotice = useCallback((msg: string) => {
    setNoticeText(msg);
    window.setTimeout(() => {
      setNoticeText((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

  const openDocsModal = useCallback((tab: DocTabId = 'audit') => {
    soundEngine.playClick();
    setAuditDocTab(tab);
    setAuditModalOpen(true);
  }, []);

  const refreshSavedList = useCallback(async () => {
    const list = await loadAllSavesHybrid();
    setSavedProfiles(list);
    return list;
  }, []);

  const handleToggleMoveGuide = useCallback(() => {
    const engine = engineRef.current;
    const currentlyOpen = moveGuideOpenRef.current;
    if (!currentlyOpen) {
      if (engine && hud.phase === 'FIGHTING') {
        engine.setPaused(true);
        pausedByGuideRef.current = true;
      } else {
        pausedByGuideRef.current = false;
      }
      setMoveGuideOpen(true);
    } else {
      setMoveGuideOpen(false);
      if (engine && pausedByGuideRef.current) {
        engine.setPaused(false);
      }
      pausedByGuideRef.current = false;
    }
  }, [hud.phase]);

  // Load saved profiles on mount & auto-restore active nickname save
  useEffect(() => {
    let active = true;
    loadAllSavesHybrid().then((list) => {
      if (!active) return;
      setSavedProfiles(list);
      const activeKey = normalizeNickKey(getSavedActiveNickname());
      const matched = list.find((s) => s.normalizedKey === activeKey) ?? list[0];
      if (matched) {
        setProfile(matched);
        setNicknameInput(matched.nickname);
        setLanguage(matched.language);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Mount WebGL Engine & subscribe to synth track changes
  useEffect(() => {
    const unsubTrack = soundEngine.onTrackChange(setMusicTrack);
    const mount = canvasMountRef.current;
    if (!mount) return unsubTrack;

    const engine = new ArenaEngine(
      mount,
      (snapshot) => setHud(snapshot),
      (lost) => setContextLost(lost),
    );
    engineRef.current = engine;

    return () => {
      unsubTrack();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync difficulty, Ring duel mode, player level, combos & skills to engine
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setLanguage(language);
    engine.setDifficulty(profile.difficulty);
    engine.setPlayModeConfig('duel', profile.selectedStoryChapter);
    engine.setPlayerProgression(
      profile.level,
      profile.wins,
      profile.unlockedCombos,
      profile.selectedComboStyle,
      profile.attackEvolutions,
      profile.unlockedSkills,
    );
  }, [
    language,
    profile.difficulty,
    profile.selectedStoryChapter,
    profile.level,
    profile.wins,
    profile.unlockedCombos,
    profile.selectedComboStyle,
    profile.attackEvolutions,
    profile.unlockedSkills,
  ]);

  // Wire Tab move guide & locked combo hints cleanly
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    engine.setOnToggleMoveGuide(() => {
      handleToggleMoveGuide();
    });

    engine.setOnLockedComboAttempt((comboId) => {
      const def = COMBO_CATALOG.find((c) => c.id === comboId);
      const tr = TRANSLATIONS[languageRef.current];
      const name = tr.combos[comboId].name;
      const curLv = profileRef.current.level;
      if (def && curLv < def.minLevel) {
        showNotice(`${name} — ${tr.requiresLevel} ${def.minLevel} / $${def.unlockCost}`);
      } else {
        showNotice(`${name} — ${tr.comboLockedToast} ($${def?.unlockCost ?? 0})`);
      }
    });
  }, [handleToggleMoveGuide, showNotice]);

  useEffect(() => {
    engineRef.current?.setMoveGuideOpen(moveGuideOpen || auditModalOpen);
  }, [moveGuideOpen, auditModalOpen]);

  // Close Move Guide or Audit Modal cleanly on Escape
  useEffect(() => {
    const onWindowKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (auditModalOpenRef.current) {
          e.preventDefault();
          setAuditModalOpen(false);
          return;
        }
        if (moveGuideOpenRef.current) {
          e.preventDefault();
          setMoveGuideOpen(false);
          if (pausedByGuideRef.current) {
            engineRef.current?.setPaused(false);
            pausedByGuideRef.current = false;
          }
        }
      }
    };
    window.addEventListener('keydown', onWindowKey);
    return () => window.removeEventListener('keydown', onWindowKey);
  }, []);

  // Instant per-round XP & $ rewards + Match-over bonus & auto-save
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    engine.setOnRoundOver(async (roundNumber, _playerWonRound, roundXp, roundDollars) => {
      const cur = profileRef.current;
      const cleanNick = sanitizeNicknameInput(cur.nickname) || 'CyberCat';
      const prevLevel = computeLevelProgress(cur.xp).level;
      const nextXp = cur.xp + roundXp;
      const nextLvlInfo = computeLevelProgress(nextXp);

      matchRoundXpRef.current += roundXp;
      matchRoundDollarsRef.current += roundDollars;

      const nextProfile: PlayerSaveProfile = {
        ...cur,
        nickname: cleanNick,
        normalizedKey: normalizeNickKey(cleanNick) || 'cybercat',
        dollars: cur.dollars + roundDollars,
        xp: nextXp,
        level: nextLvlInfo.level,
        language: languageRef.current,
      };
      profileRef.current = nextProfile;
      setProfile(nextProfile);

      const tr = TRANSLATIONS[languageRef.current];
      if (nextLvlInfo.level > prevLevel) {
        soundEngine.playLevelUp();
        showNotice(
          `${tr.roundWord} ${roundNumber}: +${roundXp} XP · +$${roundDollars} · ${tr.levelUpNotice} ${tr.levelShort} ${nextLvlInfo.level}`,
        );
      } else {
        showNotice(`${tr.roundWord} ${roundNumber}: +${roundXp} XP · +$${roundDollars}`);
      }

      const { profile: saved } = await saveProfileHybrid(nextProfile);
      profileRef.current = saved;
      setProfile(saved);
    });

    engine.setOnMatchOver(async (playerWon, diff, playMode, storyChapter, matchBonusXp) => {
      const cur = profileRef.current;
      const cleanNick = sanitizeNicknameInput(cur.nickname) || 'CyberCat';
      const chapterCfg =
        STORY_CHAPTERS.find((c) => c.chapter === storyChapter) ?? STORY_CHAPTERS[0];

      const matchCompletionDollars = playerWon
        ? playMode === 'story'
          ? Math.max(25, chapterCfg.rewardDollars - matchRoundDollarsRef.current)
          : Math.max(15, DIFFICULTY_REWARDS[diff] - matchRoundDollarsRef.current)
        : 8;

      const prevMatchLevel = matchStartLevelRef.current;
      const preBonusLevel = computeLevelProgress(cur.xp).level;
      const nextXp = cur.xp + matchBonusXp;
      const nextLvlInfo = computeLevelProgress(nextXp);

      setLastMatchReward(matchRoundDollarsRef.current + matchCompletionDollars);
      setLastMatchXp(matchRoundXpRef.current + matchBonusXp);
      if (nextLvlInfo.level > prevMatchLevel) {
        setLastLevelUp({ from: prevMatchLevel, to: nextLvlInfo.level });
        if (nextLvlInfo.level > preBonusLevel) {
          soundEngine.playLevelUp();
        }
      } else {
        setLastLevelUp(null);
      }

      const nextWins = playerWon ? cur.wins + 1 : cur.wins;
      const nextLosses = playerWon ? cur.losses : cur.losses + 1;

      const completedChapters =
        playerWon && playMode === 'story'
          ? Array.from(new Set([...cur.completedChapters, storyChapter])).sort((a, b) => a - b)
          : cur.completedChapters;

      const nextStoryCap =
        playerWon && playMode === 'story'
          ? Math.min(10, Math.max(cur.storyChapter, storyChapter + 1))
          : cur.storyChapter;

      const nextSelectedChapter =
        playerWon && playMode === 'story' && storyChapter < 10
          ? storyChapter + 1
          : cur.selectedStoryChapter;

      const nextProfile: PlayerSaveProfile = {
        ...cur,
        nickname: cleanNick,
        normalizedKey: normalizeNickKey(cleanNick) || 'cybercat',
        dollars: cur.dollars + matchCompletionDollars,
        xp: nextXp,
        level: nextLvlInfo.level,
        wins: nextWins,
        losses: nextLosses,
        storyChapter: nextStoryCap,
        completedChapters,
        selectedStoryChapter: nextSelectedChapter,
        language: languageRef.current,
      };

      profileRef.current = nextProfile;
      const { profile: saved } = await saveProfileHybrid(nextProfile);
      profileRef.current = saved;
      setProfile(saved);
      setLastAutoSaveLabel(saved.saveDisplayLabel);
      await refreshSavedList();
    });
  }, [refreshSavedList, showNotice]);

  const handleToggleMute = () => {
    soundEngine.unlock();
    const next = soundEngine.toggleMute();
    setMuted(next);
  };

  const handleCycleMusicTrack = () => {
    soundEngine.unlock();
    const next = soundEngine.cycleMusicTrack();
    setMusicTrack(next);
    const meta = SYNTH_TRACKS[next];
    const title =
      language === 'ru' ? meta.titleRu : language === 'zh' ? meta.titleZh : meta.titleEn;
    showNotice(`${t.trackWord} ${next}/3: ${title} (${meta.bpm} BPM)`);
  };

  const handleLanguageChange = (lang: LanguageCode) => {
    soundEngine.playClick();
    setLanguage(lang);
    setProfile((prev) => ({ ...prev, language: lang }));
  };

  const handleNicknameChange = (val: string) => {
    setNicknameInput(val);
    const clean = sanitizeNicknameInput(val);
    if (clean) {
      setSavedActiveNickname(clean);
      setProfile((prev) => ({
        ...prev,
        nickname: clean,
        normalizedKey: normalizeNickKey(clean) || prev.normalizedKey,
      }));
    }
  };

  const handleSaveManual = async () => {
    soundEngine.playClick();
    const cleanNick = sanitizeNicknameInput(nicknameInput) || 'CyberCat';
    setNicknameInput(cleanNick);
    const nextProfile: PlayerSaveProfile = {
      ...profile,
      nickname: cleanNick,
      normalizedKey: normalizeNickKey(cleanNick) || 'cybercat',
      language,
    };
    const { profile: saved, syncedToServer } = await saveProfileHybrid(nextProfile);
    setProfile(saved);
    await refreshSavedList();
    showNotice(
      `${syncedToServer ? t.syncStatus.savedLocalAndServer : t.syncStatus.savedLocalOnly} · ${saved.saveDisplayLabel}`,
    );
  };

  const handleLoadProfile = (target: PlayerSaveProfile, autoStart = false) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setProfile(target);
    setNicknameInput(target.nickname);
    setSavedActiveNickname(target.nickname);
    setLanguage(target.language);
    if (autoStart) {
      matchStartLevelRef.current = computeLevelProgress(target.xp).level;
      matchRoundXpRef.current = 0;
      matchRoundDollarsRef.current = 0;
      setLastMatchReward(0);
      setLastMatchXp(0);
      setLastLevelUp(null);
      setLastAutoSaveLabel(null);
      setMoveGuideOpen(false);
      setAuditModalOpen(false);
      pausedByGuideRef.current = false;
      engineRef.current?.setLanguage(target.language);
      engineRef.current?.setDifficulty(target.difficulty);
      engineRef.current?.setPlayModeConfig('duel', target.selectedStoryChapter);
      engineRef.current?.setPlayerProgression(
        target.level,
        target.wins,
        target.unlockedCombos,
        target.selectedComboStyle,
        target.attackEvolutions,
        target.unlockedSkills,
      );
      engineRef.current?.startMatch(selectedSide);
    } else {
      showNotice(target.saveDisplayLabel);
    }
  };

  const handleClaimDaily = async () => {
    soundEngine.unlock();
    soundEngine.playClick();
    const cleanNick = sanitizeNicknameInput(nicknameInput) || profile.nickname || 'CyberCat';
    const base: PlayerSaveProfile = {
      ...profile,
      nickname: cleanNick,
      normalizedKey: normalizeNickKey(cleanNick) || 'cybercat',
      language,
    };
    const res = await claimDailyBonusHybrid(base);
    setProfile(res.profile);
    await refreshSavedList();
    if (!res.alreadyClaimed && res.awarded > 0) {
      showNotice(`${t.syncStatus.dailyClaimedMsg} +$${res.awarded}`);
    } else {
      showNotice(`${t.dailyClaimed} (${t.dailyStreak}: ${res.profile.dailyStreak})`);
    }
  };

  const handleBuyCombo = async (comboId: ComboId) => {
    soundEngine.unlock();
    soundEngine.playClick();
    const cleanNick = sanitizeNicknameInput(nicknameInput) || profile.nickname || 'CyberCat';
    const base: PlayerSaveProfile = {
      ...profile,
      nickname: cleanNick,
      normalizedKey: normalizeNickKey(cleanNick) || 'cybercat',
      language,
    };
    const res = await buyComboHybrid(base, comboId);
    if (res.ok) {
      setProfile(res.profile);
      await refreshSavedList();
      showNotice(`${t.comboPurchasedMsg} ${t.combos[comboId].name}`);
    } else if (res.reason === 'level_locked') {
      showNotice(`${t.requiresLevel} ${res.requiredLevel ?? 1}`);
    } else {
      const def = COMBO_CATALOG.find((c) => c.id === comboId);
      showNotice(`${t.needMoreDollars}: $${def?.unlockCost ?? 0}`);
    }
  };

  const handleEvolveCombo = async (comboId: ComboId) => {
    soundEngine.unlock();
    soundEngine.playClick();
    const cleanNick = sanitizeNicknameInput(nicknameInput) || profile.nickname || 'CyberCat';
    const base: PlayerSaveProfile = {
      ...profile,
      nickname: cleanNick,
      normalizedKey: normalizeNickKey(cleanNick) || 'cybercat',
      language,
    };
    const res = await evolveComboHybrid(base, comboId);
    if (res.ok) {
      setProfile(res.profile);
      await refreshSavedList();
      showNotice(
        `${t.comboPurchasedMsg} ${t.combos[comboId].name} (${rankRoman(res.newRank ?? 2)})`,
      );
    } else if (res.reason === 'level_locked') {
      showNotice(`${t.requiresLevel} ${res.requiredLevel ?? 4}`);
    } else if (res.reason === 'insufficient_funds') {
      showNotice(`${t.needMoreDollars}: $${res.requiredCost ?? 90}`);
    }
  };

  const handleBuySkill = async (skillId: SkillId) => {
    soundEngine.unlock();
    soundEngine.playClick();
    const cleanNick = sanitizeNicknameInput(nicknameInput) || profile.nickname || 'CyberCat';
    const base: PlayerSaveProfile = {
      ...profile,
      nickname: cleanNick,
      normalizedKey: normalizeNickKey(cleanNick) || 'cybercat',
      language,
    };
    const res = await buySkillHybrid(base, skillId);
    if (res.ok) {
      setProfile(res.profile);
      await refreshSavedList();
      showNotice(`${t.skillPurchasedMsg} ${t.skills[skillId].name}`);
    } else if (res.reason === 'level_locked') {
      showNotice(`${t.requiresLevel} ${res.requiredLevel ?? 2}`);
    } else {
      const def = SKILL_CATALOG.find((s) => s.id === skillId);
      showNotice(`${t.needMoreDollars}: $${def?.cost ?? 0}`);
    }
  };

  const handleSelectDifficulty = (difficulty: DifficultyMode) => {
    soundEngine.playClick();
    setProfile((prev) => ({ ...prev, difficulty }));
  };

  const handleSelectComboStyle = (choice: ComboStyleChoice) => {
    if (choice !== 'auto' && !profile.unlockedCombos.includes(choice)) return;
    soundEngine.playClick();
    setProfile((prev) => ({ ...prev, selectedComboStyle: choice }));
  };

  const handleSelectSide = (side: FighterId) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setSelectedSide(side);
    engineRef.current?.selectSide(side);
  };

  const handleWatchTrailer = () => {
    soundEngine.unlock();
    soundEngine.playClick();
    setMoveGuideOpen(false);
    setAuditModalOpen(false);
    setQuickUpgradeOpen(false);
    pausedByGuideRef.current = false;
    try {
      window.localStorage.setItem(TRAILER_SEEN_KEY, '1');
    } catch {
      // Ignore storage quota issues
    }
    engineRef.current?.startEventTrailer(true, selectedSide);
  };

  const handleStartMatch = (overrideChapter?: number, skipTrailer = false) => {
    soundEngine.unlock();
    soundEngine.playClick();
    matchStartLevelRef.current = computeLevelProgress(profile.xp).level;
    matchRoundXpRef.current = 0;
    matchRoundDollarsRef.current = 0;
    setLastMatchReward(0);
    setLastMatchXp(0);
    setLastLevelUp(null);
    setLastAutoSaveLabel(null);
    setMoveGuideOpen(false);
    setAuditModalOpen(false);
    setQuickUpgradeOpen(false);
    pausedByGuideRef.current = false;

    const cleanNick = sanitizeNicknameInput(nicknameInput) || 'CyberCat';
    setNicknameInput(cleanNick);
    setSavedActiveNickname(cleanNick);

    const targetChapter = overrideChapter ?? profile.selectedStoryChapter;
    const nextProf: PlayerSaveProfile = {
      ...profile,
      nickname: cleanNick,
      normalizedKey: normalizeNickKey(cleanNick) || 'cybercat',
      playMode: 'duel',
      selectedStoryChapter: targetChapter,
    };
    setProfile(nextProf);

    engineRef.current?.setDifficulty(nextProf.difficulty);
    engineRef.current?.setPlayModeConfig('duel', targetChapter);
    engineRef.current?.setPlayerProgression(
      nextProf.level,
      nextProf.wins,
      nextProf.unlockedCombos,
      nextProf.selectedComboStyle,
      nextProf.attackEvolutions,
      nextProf.unlockedSkills,
    );

    let shouldPlayIntroTrailer = false;
    if (!skipTrailer && typeof window !== 'undefined') {
      try {
        if (!window.localStorage.getItem(TRAILER_SEEN_KEY)) {
          window.localStorage.setItem(TRAILER_SEEN_KEY, '1');
          shouldPlayIntroTrailer = true;
        }
      } catch {
        shouldPlayIntroTrailer = false;
      }
    }

    if (shouldPlayIntroTrailer) {
      engineRef.current?.startEventTrailer(false, selectedSide);
    } else {
      engineRef.current?.startMatch(selectedSide);
    }
  };

  const handleVirtualPress = useCallback((cmd: InputCommand, down: boolean) => {
    soundEngine.unlock();
    engineRef.current?.setVirtualInput(cmd, down);
  }, []);

  const handleAnalogMove = useCallback((x: number, z: number) => {
    engineRef.current?.setAnalogMove(x, z);
  }, []);

  const dailyClaimedToday = profile.lastDailyClaimDate === getLocalTodayYmd(0);
  const coreReadyToTrigger = hud.player.form === 'robot' && hud.player.coreCharge >= 100;
  const canSwitchOverdrive = hud.player.form !== 'robot' && hud.player.formTimer > 0.5;
  const playerWonMatch = hud.matchWinnerId === hud.player.id;
  const currentAiTier = getAiTierForWins(profile.wins);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#050712] text-slate-100">
      {/* Dedicated WebGL Canvas Container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Context Lost Recovery Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#050712]/95 p-6 text-center">
          <h2 className="font-display text-2xl font-bold text-white mb-2">{t.webglTitle}</h2>
          <p className="text-sm text-slate-400 mb-5 max-w-md">{t.webglDesc}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-jewel px-6 py-3 rounded-xl bg-sky-600 text-sm font-bold text-white whitespace-nowrap"
          >
            {t.webglReload}
          </button>
        </div>
      )}

      {/* MENU SCREEN */}
      {hud.phase === 'MENU' && (
        <div className="absolute inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-4 overflow-y-auto pointer-events-none">
          {/* Top Utility Bar: Profile, Level/XP Evolution, Daily Bonus, GDD Audit, Move Guide, Language, Sound */}
          <div className="w-full max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
            <div className="flex flex-wrap items-center gap-2.5 bg-[#080d1e]/92 border border-white/15 rounded-xl px-3 py-1.5">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={24}
                  value={nicknameInput}
                  onChange={(e) => handleNicknameChange(e.target.value)}
                  placeholder={t.nicknamePlaceholder}
                  aria-label={t.nicknameLabel}
                  className="w-24 sm:w-32 px-2 py-1 rounded-md bg-[#0e162e] border border-white/15 text-xs font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={handleSaveManual}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-600/85 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.saveNow}</span>
                </button>
              </div>

              <div className="h-5 w-px bg-white/15 hidden sm:block" />

              {/* Prominent Player Level & Visual Evolution Tier + XP Bar */}
              <div className="flex items-center gap-2.5">
                <div className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/50 text-xs font-extrabold text-amber-200 font-mono-num whitespace-nowrap">
                  {t.levelShort} {levelInfo.level}/{MAX_PLAYER_LEVEL}
                </div>
                <div className="flex flex-col min-w-[105px] sm:min-w-[138px]">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-semibold">
                    <span className="text-sky-300 truncate">
                      {t.evolutionStages[levelInfo.visualTier]}
                    </span>
                    <span className="font-mono-num text-slate-400">
                      {levelInfo.level >= MAX_PLAYER_LEVEL
                        ? 'MAX'
                        : `${levelInfo.xpIntoLevel}/${levelInfo.xpForNextLevel}`}
                    </span>
                  </div>
                  <div className="mt-0.5 h-1.5 w-full rounded-full bg-slate-900 border border-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-sky-400 via-amber-300 to-amber-500 transition-all duration-300"
                      style={{ width: `${levelInfo.progressPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="h-5 w-px bg-white/15 hidden md:block" />

              <div className="flex items-center gap-2.5 text-xs font-bold">
                <span className="flex items-center gap-0.5 text-emerald-300 font-mono-num">
                  <DollarSign className="w-3.5 h-3.5" />
                  {profile.dollars}
                </span>
                <span className="flex items-center gap-1 text-amber-300 font-mono-num">
                  <Trophy className="w-3.5 h-3.5" />
                  {profile.wins}
                </span>
                <span className="hidden lg:inline text-[11px] text-slate-400 font-mono-num">
                  {playerMaxHpPreview} HP
                </span>
              </div>

              <button
                type="button"
                onClick={handleClaimDaily}
                className={`flex items-center gap-1 px-2 py-1 rounded-md border text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                  dailyClaimedToday
                    ? 'bg-slate-800/80 border-white/10 text-slate-400'
                    : 'bg-amber-500/20 border-amber-400/60 text-amber-200 hover:bg-amber-500/35'
                }`}
              >
                <Gift className="w-3.5 h-3.5" />
                <span className="hidden md:inline">
                  {dailyClaimedToday ? t.dailyClaimed : `${t.dailyBonusBtn}`}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {/* Embedded Franchise & Evolution Specs ("Паспорт, 12 Героев и Трейлеры") */}
              <button
                type="button"
                onClick={() => openDocsModal('franchise')}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0d1630]/95 border border-amber-400/50 text-xs font-bold text-amber-200 hover:bg-amber-500/20 cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{t.storyAuditBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMoveGuide}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#080d1e]/92 border border-sky-400/40 text-xs font-bold text-sky-200 hover:bg-sky-900/50 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{t.moveGuideBtn}</span>
              </button>

              <div className="flex items-center bg-[#080d1e]/92 border border-white/15 rounded-lg p-0.5">
                {(
                  [
                    { code: 'ru', label: 'RU' },
                    { code: 'en', label: 'EN' },
                    { code: 'zh', label: '中文' },
                  ] as { code: LanguageCode; label: string }[]
                ).map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => handleLanguageChange(item.code)}
                    className={`px-2 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                      language === item.code
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCycleMusicTrack}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#080d1e]/92 border border-sky-400/35 text-xs font-semibold text-sky-200 hover:border-amber-400/60 cursor-pointer whitespace-nowrap"
                title={SYNTH_TRACKS[musicTrack].titleRu}
              >
                <Music className="w-3.5 h-3.5 text-amber-300" />
                <span className="font-mono-num">
                  {t.trackWord} {musicTrack}/3
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? t.soundOn : t.soundOff}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#080d1e]/92 border border-white/15 text-xs font-semibold text-slate-200 hover:border-sky-400/50 cursor-pointer whitespace-nowrap"
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-sky-400" />
                )}
              </button>
            </div>
          </div>

          {noticeText && (
            <div className="mx-auto mt-1.5 px-4 py-1 rounded-lg bg-emerald-950/92 border border-emerald-400/50 text-xs font-semibold text-emerald-200 pointer-events-auto">
              {noticeText}
            </div>
          )}

          {/* Header Title Lockup */}
          <div className="text-center my-auto py-1 pointer-events-none">
            <p className="text-[10px] sm:text-xs tracking-[0.3em] text-slate-300/90 uppercase font-semibold">
              {t.arenaKicker}
            </p>
            <h1
              className="font-display mt-0.5 text-3xl sm:text-5xl font-extrabold tracking-[0.08em] uppercase leading-none text-transparent bg-clip-text"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, #67e8f9 0%, #38bdf8 34%, #f8fafc 50%, #f87171 66%, #ef4444 100%)',
                filter: 'drop-shadow(0 6px 22px rgba(56, 189, 248, 0.35))',
              }}
            >
              CYBER CATS
            </h1>
            <p className="font-display mt-0.5 text-xs sm:text-sm tracking-[0.24em] text-slate-100 uppercase">
              {t.subtitle}
            </p>
          </div>

          {/* Bottom Control & Mode Dock */}
          <div className="mx-auto w-full max-w-6xl flex flex-col gap-2 pointer-events-auto">
            {/* Top-Level 2-Mode Switcher: Ring Arena vs Story Game */}
            <div className="mx-auto w-full max-w-xl grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#070b18]/95 border border-white/15 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setMenuMode('ring');
                }}
                className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-display font-bold tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer transition-all whitespace-nowrap ${
                  menuMode === 'ring'
                    ? 'bg-sky-500/25 border border-sky-400 text-white shadow-[0_0_18px_rgba(56,189,248,0.28)]'
                    : 'border border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Swords className="w-4 h-4 shrink-0" />
                <span>{t.modeRing}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setMenuMode('story_teaser');
                }}
                className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-display font-bold tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer transition-all whitespace-nowrap ${
                  menuMode === 'story_teaser'
                    ? 'bg-amber-500/25 border border-amber-400 text-amber-100 shadow-[0_0_18px_rgba(245,158,11,0.25)]'
                    : 'border border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Crown className="w-4 h-4 shrink-0 text-amber-300" />
                <span>{t.modeStoryGame}</span>
              </button>
            </div>

            {menuMode === 'story_teaser' ? (
              <div className="rounded-2xl bg-[#080d1d]/94 border border-amber-400/35 p-4 sm:p-6 shadow-2xl flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[11px] font-extrabold tracking-widest uppercase text-amber-200 mb-2">
                      {t.storySoonBadge}
                    </span>
                    <h2 className="font-display text-lg sm:text-2xl font-extrabold text-white tracking-wide uppercase">
                      {t.storyTeaserTitle}
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
                      {t.storyTeaserDesc}
                    </p>
                  </div>
                  <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setMenuMode('ring');
                      }}
                      className="btn-jewel px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 font-display text-xs sm:text-sm font-extrabold tracking-wider uppercase text-white flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>{t.backToRingBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openDocsModal('heroes')}
                      className="px-4 py-2 rounded-xl bg-[#0c152d] border border-sky-400/40 text-xs font-bold text-sky-200 hover:bg-sky-500/15 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{t.docTabs.heroes}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openDocsModal('saga')}
                      className="px-4 py-2 rounded-xl bg-[#0c152d] border border-amber-400/40 text-xs font-bold text-amber-200 hover:bg-amber-500/15 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Crown className="w-3.5 h-3.5" />
                      <span>{t.docTabs.saga}</span>
                    </button>
                  </div>
                </div>

                {/* Planned 10-Chapter Roadmap Preview */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  {STORY_CHAPTERS.filter((ch) => [1, 3, 5, 8, 10].includes(ch.chapter)).map(
                    (ch) => {
                      const cText = t.chapters[ch.chapter];
                      return (
                        <div
                          key={ch.chapter}
                          className="rounded-xl bg-[#060a16] border border-white/10 p-3 flex flex-col justify-between gap-1.5"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="font-mono-num text-[11px] font-extrabold text-amber-300">
                                {t.chapterWord} {ch.chapter}
                              </span>
                              {ch.isBoss ? (
                                <span className="px-1.5 py-0.5 rounded bg-rose-600/80 text-[9px] font-extrabold text-white">
                                  {t.bossTag}
                                </span>
                              ) : (
                                <Lock className="w-3.5 h-3.5 text-slate-500" />
                              )}
                            </div>
                            <div className="mt-1 text-xs font-bold text-white line-clamp-1">
                              {cText.title}
                            </div>
                            <div className="text-[11px] text-sky-300/90 font-semibold truncate">
                              {cText.enemyName}
                            </div>
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono-num pt-1 border-t border-white/5">
                            {t.recLevelWord} {ch.recommendedLevel} · +${ch.rewardDollars}
                          </div>
                        </div>
                      );
                    },
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Fighter Selection Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(['lumen', 'umbra'] as FighterId[]).map((id) => {
                    const fText = t.fighters[id];
                    const isSelected = selectedSide === id;
                    const isLight = id === 'lumen';
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSelectSide(id)}
                        className={`text-left rounded-xl px-3.5 py-2 border transition-all cursor-pointer ${
                          isSelected
                            ? isLight
                              ? 'bg-[#0c1b33]/92 border-sky-400 shadow-[0_0_24px_rgba(56,189,248,0.25)]'
                              : 'bg-[#260c10]/92 border-red-500 shadow-[0_0_24px_rgba(239,68,68,0.28)]'
                            : 'bg-[#080d1d]/85 border-white/12 hover:border-white/30'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] text-slate-400 font-medium truncate">
                              {fText.pride} · {fText.title}
                            </div>
                            <div className="font-display text-base sm:text-lg font-bold text-white flex items-center gap-2">
                              <span>{fText.name}</span>
                              {isSelected && (
                                <span className="text-[11px] font-sans font-semibold text-amber-300">
                                  {t.evolutionStages[levelInfo.visualTier]}
                                </span>
                              )}
                            </div>
                          </div>
                          <span
                            className={`text-xs font-semibold px-2.5 py-0.5 rounded-md border whitespace-nowrap ${
                              isSelected
                                ? isLight
                                  ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                                  : 'bg-red-500/20 border-red-400 text-red-200'
                                : 'bg-white/5 border-white/10 text-slate-400'
                            }`}
                          >
                            {isSelected ? t.selectedBadge : t.selectBadge}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-300 line-clamp-1">
                          {fText.tagline}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Ring Difficulty + Saved Fighters | Prototype Evolution Tree */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
                  {/* Left Panel: Ring Difficulty + Saved Profiles */}
                  <div className="lg:col-span-5 rounded-xl bg-[#080d1d]/92 border border-white/12 p-3 flex flex-col justify-between gap-2.5">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[11px] font-bold tracking-wider text-slate-300 uppercase">
                          {t.difficultyTitle}
                        </span>
                        <span className="text-[11px] font-semibold text-sky-300 font-mono-num">
                          {t.aiTierPrefix}: {t.aiTiers[currentAiTier]} · +{getAiEscalationPercent(profile.wins, 1)}%
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['easy', 'normal', 'hard'] as DifficultyMode[]).map((mode) => {
                          const active = profile.difficulty === mode;
                          const info = t.difficulties[mode];
                          return (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => handleSelectDifficulty(mode)}
                              title={info.desc}
                              className={`px-2 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                                active
                                  ? 'bg-sky-500/20 border-sky-400 text-white'
                                  : 'bg-[#0c1328] border-white/10 text-slate-300 hover:border-white/30'
                              }`}
                            >
                              <div className="text-xs font-bold truncate">{info.label}</div>
                              <div className="text-[10px] text-emerald-300 font-mono-num mt-0.5">
                                +${DIFFICULTY_REWARDS[mode]} · +{DIFFICULTY_XP_REWARDS[mode]} XP
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Saved Profiles Compact List */}
                    <div>
                      <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-1">
                        {t.savedListTitle}
                      </div>
                  {savedProfiles.length === 0 ? (
                    <div className="text-xs text-slate-500">{t.noSavesYet}</div>
                  ) : (
                    <div className="flex flex-col gap-1 max-h-16 overflow-y-auto pr-1">
                      {savedProfiles.slice(0, 3).map((sp) => (
                        <div
                          key={sp.normalizedKey}
                          className="flex items-center justify-between gap-2 px-2 py-1 rounded-md bg-[#0c1328] border border-white/10 text-[11px]"
                        >
                          <div className="min-w-0 truncate">
                            <span className="font-semibold text-slate-100">{sp.nickname}</span>
                            <span className="ml-1.5 text-amber-300 font-mono-num">
                              {t.levelShort}
                              {sp.level}
                            </span>
                            <span className="ml-1.5 text-emerald-300 font-mono-num">
                              ${sp.dollars}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleLoadProfile(sp, false)}
                              className="px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-100 font-semibold cursor-pointer"
                            >
                              {t.loadSave}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleLoadProfile(sp, true)}
                              className="px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer"
                            >
                              {t.continueGame}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Panel: Prototype Evolution Tree (6 Combos Mk I–III + 12 Skills) */}
              <div className="lg:col-span-7 rounded-xl bg-[#080d1d]/92 border border-white/12 p-3 flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1 bg-[#050814] p-0.5 rounded-lg border border-white/10">
                    <button
                      type="button"
                      onClick={() => setEvolutionTab('combos')}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                        evolutionTab === 'combos'
                          ? 'bg-sky-500/25 border border-sky-400/60 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {t.combosTab}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEvolutionTab('skills')}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                        evolutionTab === 'skills'
                          ? 'bg-amber-500/25 border border-amber-400/60 text-amber-200'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {t.skillsTab} ({profile.unlockedSkills.length}/{SKILL_CATALOG.length})
                    </button>
                  </div>

                  {evolutionTab === 'combos' && (
                    <button
                      type="button"
                      onClick={() => handleSelectComboStyle('auto')}
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                        profile.selectedComboStyle === 'auto'
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                          : 'bg-[#0c1328] border-white/10 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      {t.comboAuto} [E]
                    </button>
                  )}
                </div>

                {evolutionTab === 'combos' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-56 overflow-y-auto pr-1">
                    {COMBO_CATALOG.map((combo) => {
                      const unlocked = profile.unlockedCombos.includes(combo.id);
                      const active = profile.selectedComboStyle === combo.id;
                      const rank = profile.attackEvolutions[combo.id] ?? 1;
                      const nextRankSpec = rank < 3 ? COMBO_RANK_UPGRADES[(rank + 1) as 2 | 3] : null;
                      const meetsUnlockLv = profile.level >= combo.minLevel;
                      const canAffordUnlock = profile.dollars >= combo.unlockCost;
                      const text = t.combos[combo.id];

                      if (unlocked) {
                        const canEvolveLv = nextRankSpec ? profile.level >= nextRankSpec.minLevel : false;
                        const canEvolveMoney = nextRankSpec ? profile.dollars >= nextRankSpec.cost : false;

                        return (
                          <div
                            key={combo.id}
                            className={`rounded-lg border p-2 flex flex-col justify-between gap-1.5 ${
                              active
                                ? 'bg-sky-500/20 border-sky-400 text-white'
                                : 'bg-[#0c1328] border-white/12 text-slate-200'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectComboStyle(combo.id)}
                              className="text-left cursor-pointer w-full"
                              title={text.desc}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-bold truncate">
                                  [{combo.keyHint}] {text.name}
                                </span>
                                <span className="px-1 rounded bg-slate-900 border border-amber-400/40 text-[9px] font-mono-num font-bold text-amber-300 shrink-0">
                                  {rankRoman(rank)}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 truncate mt-0.5">
                                {text.desc}
                              </div>
                            </button>

                            {nextRankSpec ? (
                              <button
                                type="button"
                                onClick={() => handleEvolveCombo(combo.id)}
                                className={`w-full py-1 px-2 rounded text-[10px] font-bold font-mono-num flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                                  canEvolveLv && canEvolveMoney
                                    ? 'bg-amber-600 hover:bg-amber-500 text-slate-950'
                                    : 'bg-slate-800/90 hover:bg-slate-700 text-slate-300'
                                }`}
                              >
                                <ArrowUpCircle className="w-3 h-3" />
                                <span>
                                  {canEvolveLv
                                    ? `${t.upgradeToRank} ${rank + 1 === 2 ? 'II' : 'III'} $${nextRankSpec.cost}`
                                    : `${t.requiresLevel} ${nextRankSpec.minLevel}`}
                                </span>
                              </button>
                            ) : (
                              <div className="w-full py-0.5 text-center rounded bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-bold text-emerald-300">
                                {t.maxRankBadge}
                              </div>
                            )}
                          </div>
                        );
                      }

                      return (
                        <div
                          key={combo.id}
                          className="px-2 py-2 rounded-lg border border-white/10 bg-[#070b17] flex flex-col justify-between gap-1.5"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-slate-300 truncate">
                                [{combo.keyHint}] {text.name}
                              </span>
                              <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                            </div>
                            <div className="text-[10px] text-slate-500 truncate mt-0.5">
                              {text.desc}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleBuyCombo(combo.id)}
                            className={`w-full py-1 px-2 rounded text-[10px] font-bold font-mono-num cursor-pointer transition-colors whitespace-nowrap ${
                              meetsUnlockLv && canAffordUnlock
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                            }`}
                          >
                            {meetsUnlockLv
                              ? `${t.buyBtn} $${combo.unlockCost}`
                              : `${t.requiresLevel} ${combo.minLevel} · $${combo.unlockCost}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-56 overflow-y-auto pr-1">
                    {SKILL_CATALOG.map((skill) => {
                      const owned = profile.unlockedSkills.includes(skill.id);
                      const meetsLv = profile.level >= skill.minLevel;
                      const canAfford = profile.dollars >= skill.cost;
                      const sText = t.skills[skill.id];

                      return (
                        <div
                          key={skill.id}
                          className={`rounded-lg border p-2 flex flex-col justify-between gap-1.5 ${
                            owned
                              ? 'bg-emerald-950/35 border-emerald-400/50'
                              : 'bg-[#070b17] border-white/10'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[11px] font-bold text-white truncate">
                                {sText.name}
                              </span>
                              <span className="px-1 rounded bg-slate-800 text-[9px] font-semibold text-sky-300 shrink-0">
                                {sText.category}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 leading-snug mt-0.5 line-clamp-2">
                              {sText.desc}
                            </div>
                          </div>

                          {owned ? (
                            <div className="flex items-center justify-center gap-1 py-0.5 rounded bg-emerald-500/20 text-[10px] font-bold text-emerald-300">
                              <Check className="w-3 h-3" />
                              <span>{t.ownedBadge}</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleBuySkill(skill.id)}
                              className={`w-full py-1 px-2 rounded text-[10px] font-bold font-mono-num cursor-pointer whitespace-nowrap ${
                                meetsLv && canAfford
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                              }`}
                            >
                              {meetsLv
                                ? `${t.buyBtn} $${skill.cost}`
                                : `${t.requiresLevel} ${skill.minLevel} · $${skill.cost}`}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Play CTA, Replay Trailer CTA & Controls Legend (Ring mode) */}
            <div className="flex flex-col items-center gap-1.5">
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleStartMatch()}
                  className="btn-jewel px-10 py-2.5 rounded-xl font-display text-base sm:text-lg font-extrabold tracking-[0.18em] uppercase text-white flex items-center gap-3 cursor-pointer whitespace-nowrap"
                  style={{
                    background:
                      selectedSide === 'lumen'
                        ? 'linear-gradient(180deg, #38bdf8 0%, #0284c7 55%, #075985 100%)'
                        : 'linear-gradient(180deg, #f87171 0%, #dc2626 55%, #7f1d1d 100%)',
                  }}
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>{t.playBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleWatchTrailer}
                  className="px-4 py-2.5 rounded-xl bg-[#0d1630]/95 border border-amber-400/50 text-xs sm:text-sm font-display font-bold tracking-wider uppercase text-amber-200 hover:bg-amber-500/20 flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Film className="w-4 h-4 text-amber-300" />
                  <span>{t.watchTrailerBtn}</span>
                </button>
              </div>
              <div className="text-center text-[10px] sm:text-[11px] text-slate-400">
                {t.controlsLegend}
              </div>
            </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* CINEMATIC 4-ACT EVENT TRAILER OVERLAY */}
      {hud.phase === 'TRAILER' && (
        <div className="absolute inset-0 z-20 flex flex-col justify-between pointer-events-none">
          {/* Top Cinema Letterbox Bar */}
          <div className="w-full bg-[#03050c] border-b border-white/10 px-4 sm:px-8 py-2.5 sm:py-3.5 flex items-center justify-between gap-4 pointer-events-auto">
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-mono-num text-xs font-extrabold px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 shrink-0">
                0{hud.trailerAct} / 04
              </span>
              <span className="text-[11px] sm:text-xs font-bold tracking-[0.22em] text-sky-300 uppercase truncate">
                {t.trailerActs[hud.trailerAct].kicker}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? t.soundOn : t.soundOff}
                className="p-1.5 rounded-lg bg-[#0b1124] border border-white/15 text-slate-200 hover:border-sky-400/50 cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-sky-400" />
                )}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.skipEventTrailer()}
                className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-display font-extrabold tracking-wider uppercase text-slate-950 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span>{t.skipTrailerBtn}</span>
              </button>
            </div>
          </div>

          {/* Bottom Cinema Letterbox Bar with Titles & 4-Act Progress */}
          <div className="w-full bg-[#03050c] border-t border-white/10 px-4 sm:px-8 py-3 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pointer-events-auto">
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl font-extrabold text-white tracking-wider uppercase truncate">
                {t.trailerActs[hud.trailerAct].title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 truncate mt-0.5">
                {t.trailerActs[hud.trailerAct].sub}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0 sm:w-64">
              <div className="flex-1 grid grid-cols-4 gap-1">
                {([1, 2, 3, 4] as const).map((seg) => {
                  const segStart = (seg - 1) * 7;
                  const segFill = Math.max(
                    0,
                    Math.min(100, ((hud.trailerElapsed - segStart) / 7) * 100),
                  );
                  return (
                    <div
                      key={seg}
                      className="h-1.5 rounded-full bg-slate-800 overflow-hidden border border-white/10"
                    >
                      <div
                        className="h-full bg-gradient-to-r from-sky-400 to-amber-400 transition-all duration-100"
                        style={{ width: `${segFill}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <span className="font-mono-num text-xs font-bold text-amber-300 w-10 text-right">
                00:{String(Math.max(0, Math.ceil(hud.trailerDuration - hud.trailerElapsed))).padStart(2, '0')}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* COMBAT HUD */}
      {hud.phase !== 'MENU' && hud.phase !== 'TRAILER' && (
        <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
          {/* Top Bar */}
          <div className="w-full max-w-6xl mx-auto flex items-start gap-2 sm:gap-5 pointer-events-auto">
            <FighterHudBar fighter={hud.player} align="left" isPlayer levelInfo={levelInfo} t={t} />

            <div className="flex flex-col items-center shrink-0 px-1.5 sm:px-3">
              <div className="px-2.5 py-0.5 rounded-md bg-amber-500/18 border border-amber-400/45 text-xs sm:text-sm font-display font-extrabold tracking-wider text-amber-200 uppercase whitespace-nowrap">
                {t.roundWord} {hud.roundNumber} · {t.difficulties[hud.difficulty].label}
              </div>
              <div className="font-mono-num text-xl sm:text-3xl font-bold text-white leading-none my-1">
                {String(hud.roundTimer).padStart(2, '0')}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <button
                  type="button"
                  onClick={handleToggleMoveGuide}
                  className="px-2 py-1 rounded-md bg-[#0b1124]/92 border border-sky-400/40 text-[11px] font-bold text-sky-200 hover:bg-sky-900/50 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-3 h-3" />
                  <span className="hidden sm:inline">Tab</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGamepadVisible((v) => !v)}
                  title={gamepadVisible ? t.hidePanel : t.showPanel}
                  className={`px-2 py-1 rounded-md border text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    gamepadVisible
                      ? 'bg-[#0b1124]/92 border-amber-400/45 text-amber-200'
                      : 'bg-[#0b1124]/92 border-white/15 text-slate-300'
                  }`}
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {gamepadVisible ? t.gamepadHide : t.gamepadShow}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleCycleMusicTrack}
                  title={SYNTH_TRACKS[musicTrack].titleRu}
                  className="px-2 py-1 rounded-md bg-[#0b1124]/92 border border-sky-400/35 text-[11px] font-bold font-mono-num text-sky-200 hover:border-amber-400/60 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Music className="w-3 h-3 text-amber-300" />
                  <span>{musicTrack}/3</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.setPaused(hud.phase !== 'PAUSED')}
                  aria-label={t.pauseTitle}
                  className="p-1.5 rounded-md bg-[#0b1124]/92 border border-white/15 text-slate-200 hover:border-sky-400/50 cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={muted ? t.soundOn : t.soundOff}
                  className="p-1.5 rounded-md bg-[#0b1124]/92 border border-white/15 text-slate-200 hover:border-sky-400/50 cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-sky-400" />
                  )}
                </button>
              </div>
            </div>

            <FighterHudBar
              fighter={hud.opponent}
              align="right"
              isPlayer={false}
              aiTier={hud.aiTier}
              aiEscalationPct={hud.aiEscalationPct}
              archetypeId={hud.archetypeId}
              t={t}
            />
          </div>

          {/* Center Callouts, Notice Toast, Active Combo & Banners */}
          <div className="relative flex-1 flex flex-col items-center justify-center pointer-events-none">
            {noticeText && (
              <div className="absolute top-2 px-4 py-1.5 rounded-lg bg-[#080d1e]/95 border border-amber-400/50 text-xs font-bold text-amber-200 shadow-lg">
                {noticeText}
              </div>
            )}

            {hud.phase === 'FIGHTING' && (
              <div className="absolute left-2 sm:left-8 top-4 flex flex-col gap-1.5">
                <div className="bg-[#0a1020]/90 border border-sky-400/35 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-sky-200 flex flex-wrap items-center gap-1.5 max-w-[290px] sm:max-w-none">
                  {hud.activeStrikes.map((mv, idx) => {
                    const isStageActive =
                      hud.player.action === 'melee' && idx === hud.player.activeStrikeStage;
                    return (
                      <span key={`${mv}-${idx}`} className="inline-flex items-center gap-1">
                        {idx > 0 && <span className="text-slate-500 text-[10px]">→</span>}
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[11px] font-mono-num transition-colors ${
                            isStageActive
                              ? 'bg-amber-500/25 border-amber-400 text-amber-200 font-bold'
                              : 'bg-slate-900/90 border-white/10 text-sky-200'
                          }`}
                        >
                          {t.strikes[mv]}
                        </span>
                      </span>
                    );
                  })}
                </div>
                {hud.player.comboCount >= 2 && (
                  <div className="bg-[#0a1020]/90 border border-amber-400/40 rounded-lg px-3.5 py-2 self-start">
                    <div className="font-display text-2xl sm:text-3xl font-extrabold text-amber-300 leading-none font-mono-num">
                      {hud.player.comboCount}x
                    </div>
                    <div className="text-[11px] font-semibold tracking-wider text-slate-200 uppercase mt-0.5">
                      {t.comboSeries}
                    </div>
                  </div>
                )}
              </div>
            )}

            {hud.bannerText && (
              <div className="animate-banner-pop text-center px-6 py-3 rounded-xl bg-[#070b18]/90 border border-white/20 shadow-2xl">
                <div
                  className={`font-display text-3xl sm:text-5xl font-extrabold tracking-wider uppercase ${
                    hud.bannerAccent === 'light'
                      ? 'text-sky-300'
                      : hud.bannerAccent === 'dark'
                        ? 'text-rose-400'
                        : 'text-amber-300'
                  }`}
                >
                  {hud.bannerText}
                </div>
                {hud.bannerSubtext && (
                  <div className="text-xs sm:text-sm font-medium tracking-widest text-slate-200 uppercase mt-1">
                    {hud.bannerSubtext}
                  </div>
                )}
                {hud.phase === 'ROUND_INTRO' && (
                  <div className="mt-1.5 text-[11px] font-semibold tracking-wider text-amber-200/85 uppercase">
                    {t.skipIntroHint}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Dual-Device Ergonomic Virtual Joystick & Radial Circular Gamepad */}
          {(hud.phase === 'FIGHTING' || hud.phase === 'ROUND_INTRO') && gamepadVisible && (
            <CombatGamepad
              t={t}
              player={hud.player}
              coreReadyToTrigger={coreReadyToTrigger}
              canSwitchOverdrive={canSwitchOverdrive}
              onAnalogMove={handleAnalogMove}
              onVirtualPress={handleVirtualPress}
            />
          )}
        </div>
      )}

      {/* EMBEDDED MULTI-DOCUMENT SPEC MODAL (Audit + 10-Level Visuals + 30s Trailers) */}
      <DesignAuditModal
        key={auditDocTab}
        open={auditModalOpen}
        onClose={() => setAuditModalOpen(false)}
        titleText={t.storyAuditTitle}
        subtitleText={t.storyAuditSubtitle}
        closeText={t.moveGuideClose}
        tabLabels={t.docTabs}
        initialDoc={auditDocTab}
      />

      {/* MOVE GUIDE & EVOLUTION MODAL ([Tab]) */}
      {moveGuideOpen && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#040611]/90 p-3 sm:p-6">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0b1124] border border-sky-400/30 p-5 sm:p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-white/10">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white uppercase tracking-wide">
                  {t.moveGuideTitle}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-300">{t.moveGuideSubtitle}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-xs font-bold text-amber-200 font-mono-num">
                  {t.levelShort} {profile.level}
                </span>
                <span className="flex items-center gap-1 text-sm font-bold text-emerald-300 font-mono-num">
                  <DollarSign className="w-4 h-4" />
                  {profile.dollars}
                </span>
                <button
                  type="button"
                  onClick={handleToggleMoveGuide}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-xs font-bold text-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{t.moveGuideClose}</span>
                </button>
              </div>
            </div>

            {/* Section 1: Combos [1]–[6] & Mk Ranks */}
            <div className="mt-4">
              <h3 className="text-xs font-bold tracking-wider text-sky-300 uppercase mb-2.5">
                {t.moveGuideCombosSection}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {COMBO_CATALOG.map((combo) => {
                  const unlocked = profile.unlockedCombos.includes(combo.id);
                  const rank = profile.attackEvolutions[combo.id] ?? 1;
                  const nextRankSpec = rank < 3 ? COMBO_RANK_UPGRADES[(rank + 1) as 2 | 3] : null;
                  const meetsLv = profile.level >= combo.minLevel;
                  const canAfford = profile.dollars >= combo.unlockCost;
                  const text = t.combos[combo.id];

                  return (
                    <div
                      key={combo.id}
                      className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                        unlocked
                          ? 'bg-[#0e1730] border-sky-400/35'
                          : 'bg-[#070b18] border-white/10'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded bg-slate-800 border border-white/15 text-amber-300">
                            {combo.keyHint}
                          </span>
                          <span
                            className={`text-[11px] font-bold font-mono-num ${
                              unlocked ? 'text-emerald-300' : 'text-slate-400'
                            }`}
                          >
                            {unlocked ? rankRoman(rank) : `${t.requiresLevel} ${combo.minLevel} · $${combo.unlockCost}`}
                          </span>
                        </div>
                        <div className="mt-2 text-sm font-bold text-white">{text.name}</div>
                        <div className="mt-0.5 text-xs text-slate-300">{text.desc}</div>
                      </div>

                      {!unlocked ? (
                        <button
                          type="button"
                          onClick={() => handleBuyCombo(combo.id)}
                          className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                            meetsLv && canAfford
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                          }`}
                        >
                          {meetsLv
                            ? `${t.buyBtn} $${combo.unlockCost}`
                            : `${t.requiresLevel} ${combo.minLevel}`}
                        </button>
                      ) : nextRankSpec ? (
                        <button
                          type="button"
                          onClick={() => handleEvolveCombo(combo.id)}
                          className="w-full py-1.5 px-3 rounded-lg bg-amber-600/90 hover:bg-amber-500 text-xs font-bold text-slate-950 cursor-pointer whitespace-nowrap"
                        >
                          {profile.level >= nextRankSpec.minLevel
                            ? `${t.upgradeToRank} ${rank + 1 === 2 ? 'II' : 'III'} ($${nextRankSpec.cost})`
                            : `${t.requiresLevel} ${nextRankSpec.minLevel}`}
                        </button>
                      ) : (
                        <div className="w-full py-1 text-center rounded bg-emerald-500/15 text-xs font-bold text-emerald-300">
                          {t.maxRankBadge}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Section 2: Vertical Stance, Shield & Specials */}
            <div className="mt-5">
              <h3 className="text-xs font-bold tracking-wider text-amber-300 uppercase mb-2.5">
                {t.moveGuideSpecialsSection}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {t.specialMovesList.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-xl bg-[#090f22] border border-white/10 px-3.5 py-2.5 flex items-start gap-3"
                  >
                    <span className="font-mono-num text-xs font-bold px-2 py-1 rounded bg-slate-800 border border-white/15 text-sky-300 whitespace-nowrap shrink-0">
                      {item.key}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-white">{item.name}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {hud.phase === 'PAUSED' && !moveGuideOpen && !auditModalOpen && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#040611]/85 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0b1124] border border-white/15 p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white uppercase tracking-wider">
              {t.pauseTitle}
            </h2>
            <p className="mt-2 text-xs text-slate-400">
              {t.fighters[hud.player.id].name} ({t.forms[hud.player.form].label}) —{' '}
              {t.forms[hud.player.form].bonus}
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => engineRef.current?.setPaused(false)}
                className="btn-jewel w-full py-3 rounded-xl bg-sky-600 font-display text-sm font-bold tracking-widest uppercase text-white cursor-pointer"
              >
                {t.resumeBtn}
              </button>
              <button
                type="button"
                onClick={() => setMoveGuideOpen(true)}
                className="w-full py-2.5 rounded-xl bg-[#101936] border border-sky-400/35 font-display text-xs font-bold tracking-widest uppercase text-sky-200 hover:bg-sky-900/40 cursor-pointer"
              >
                {t.moveGuideBtn}
              </button>
              <button
                type="button"
                onClick={() => handleStartMatch()}
                className="w-full py-3 rounded-xl bg-slate-800 border border-white/15 font-display text-sm font-bold tracking-widest uppercase text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                {t.restartBtn}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToMenu()}
                className="w-full py-3 rounded-xl bg-transparent border border-white/10 text-sm font-medium text-slate-400 hover:text-white cursor-pointer"
              >
                {t.menuEscBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MATCH OVER MODAL (Next Fight + Inline Quick Upgrade Drawer + Rematch) */}
      {hud.phase === 'MATCH_OVER' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#040611]/88 p-3 sm:p-4">
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#0b1124] border border-white/20 p-5 sm:p-7 text-center shadow-2xl">
            <div className="text-xs font-semibold tracking-[0.28em] text-amber-300 uppercase">
              {t.matchSummaryTitle}
            </div>
            <h2
              className={`font-display mt-2 text-3xl sm:text-4xl font-extrabold uppercase tracking-wider ${
                playerWonMatch ? 'text-sky-300' : 'text-rose-400'
              }`}
            >
              {playerWonMatch ? t.victoryTitle : t.defeatTitle}
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              {t.winnerLabel}:{' '}
              <span className="font-semibold text-white">
                {hud.matchWinnerId ? t.fighters[hud.matchWinnerId].name : ''}
              </span>{' '}
              ({hud.player.roundsWon} : {hud.opponent.roundsWon})
            </p>
            {playerWonMatch && hud.playMode !== 'story' && (
              <p className="mt-1 text-xs font-semibold text-amber-200 font-mono-num">
                {t.nextRivalLabel}: {t.aiTiers[currentAiTier]} · +{getAiEscalationPercent(profile.wins, 1)}% AI
              </p>
            )}

            {/* Rewards: Dollars + XP + Level Up */}
            <div className="mt-4 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-center gap-2">
                {lastMatchReward > 0 && (
                  <div className="rounded-xl bg-emerald-950/60 border border-emerald-400/40 px-3.5 py-2 flex items-center gap-1.5 text-sm font-bold text-emerald-200">
                    <DollarSign className="w-4 h-4 text-emerald-300" />
                    <span>+${lastMatchReward}</span>
                    <span className="text-slate-400 font-mono-num">(${profile.dollars})</span>
                  </div>
                )}
                {lastMatchXp > 0 && (
                  <div className="rounded-xl bg-sky-950/60 border border-sky-400/40 px-3.5 py-2 flex items-center gap-1.5 text-sm font-bold text-sky-200">
                    <Sparkles className="w-4 h-4 text-sky-300" />
                    <span>
                      {t.xpEarnedLabel}: +{lastMatchXp} XP
                    </span>
                  </div>
                )}
              </div>

              {lastLevelUp && (
                <div className="rounded-xl bg-amber-500/20 border border-amber-400/70 px-4 py-2 text-sm font-extrabold text-amber-200">
                  {t.levelUpNotice} {t.levelShort} {lastLevelUp.from} → {t.levelShort} {lastLevelUp.to} ·{' '}
                  {t.evolutionStages[levelInfo.visualTier]}
                </div>
              )}
            </div>

            {lastAutoSaveLabel && (
              <div className="mt-2 text-[11px] text-slate-400">
                {t.autoSavedToast}: {lastAutoSaveLabel}
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-left">
              <div className="rounded-lg bg-[#070b18] border border-white/10 p-3">
                <div className="text-[11px] text-slate-400">{t.statDamage}</div>
                <div className="font-mono-num text-xl font-bold text-white mt-0.5">
                  {hud.stats.damageDealt}
                </div>
              </div>
              <div className="rounded-lg bg-[#070b18] border border-white/10 p-3">
                <div className="text-[11px] text-slate-400">{t.statMaxCombo}</div>
                <div className="font-mono-num text-xl font-bold text-amber-300 mt-0.5">
                  {hud.stats.maxCombo}x
                </div>
              </div>
              <div className="rounded-lg bg-[#070b18] border border-white/10 p-3">
                <div className="text-[11px] text-slate-400">{t.statTransforms}</div>
                <div className="font-mono-num text-xl font-bold text-sky-300 mt-0.5">
                  {hud.stats.transformsUsed}
                </div>
              </div>
              <div className="rounded-lg bg-[#070b18] border border-white/10 p-3">
                <div className="text-[11px] text-slate-400">{t.statBlocks}</div>
                <div className="font-mono-num text-xl font-bold text-slate-200 mt-0.5">
                  {hud.stats.blocksLanded}
                </div>
              </div>
            </div>

            {/* Primary Post-Match Actions */}
            <div className="mt-5 flex flex-wrap gap-2.5 justify-center">
              {playerWonMatch && hud.playMode === 'story' && hud.storyChapter < 10 && (
                <button
                  type="button"
                  onClick={() => handleStartMatch(hud.storyChapter + 1, true)}
                  className="btn-jewel px-6 py-3 rounded-xl bg-amber-500 font-display text-sm font-extrabold tracking-widest uppercase text-slate-950 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {t.nextChapterBtn} ({hud.storyChapter + 1})
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
              {playerWonMatch && hud.playMode !== 'story' && (
                <button
                  type="button"
                  onClick={() => handleStartMatch(undefined, true)}
                  className="btn-jewel px-6 py-3 rounded-xl bg-amber-500 font-display text-sm font-extrabold tracking-widest uppercase text-slate-950 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>{t.nextFightBtn}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => handleStartMatch(undefined, true)}
                className={`px-5 py-3 rounded-xl font-display text-sm font-bold tracking-widest uppercase flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
                  playerWonMatch
                    ? 'bg-sky-700/80 hover:bg-sky-600 text-white border border-sky-400/40'
                    : 'btn-jewel bg-sky-600 text-white'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t.rematchBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setQuickUpgradeOpen((prev) => !prev);
                }}
                className={`px-4 py-3 rounded-xl border font-display text-xs sm:text-sm font-bold tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
                  quickUpgradeOpen
                    ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                    : 'bg-[#0e1834] border-emerald-400/45 text-emerald-300 hover:bg-emerald-950/50'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>{quickUpgradeOpen ? t.hideUpgradeBtn : t.quickUpgradeBtn}</span>
                <span className="font-mono-num text-xs text-amber-300">${profile.dollars}</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToMenu()}
                className="px-5 py-3 rounded-xl bg-slate-800 border border-white/15 font-display text-sm font-bold tracking-widest uppercase text-slate-200 hover:bg-slate-700 cursor-pointer whitespace-nowrap"
              >
                {t.menuEscBtn}
              </button>
            </div>

            {/* Inline Quick Upgrade Drawer (Buy/Evolve Combos & Skills without returning to menu) */}
            {quickUpgradeOpen && (
              <div className="mt-5 rounded-xl bg-[#070b18] border border-sky-400/30 p-3.5 text-left">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setQuickUpgradeTab('combos')}
                      className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer whitespace-nowrap ${
                        quickUpgradeTab === 'combos'
                          ? 'bg-sky-500/25 border border-sky-400/60 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {t.combosTab}
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickUpgradeTab('skills')}
                      className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer whitespace-nowrap ${
                        quickUpgradeTab === 'skills'
                          ? 'bg-amber-500/25 border border-amber-400/60 text-amber-200'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {t.skillsTab} ({profile.unlockedSkills.length}/{SKILL_CATALOG.length})
                    </button>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-bold font-mono-num">
                    <span className="text-amber-300">
                      {t.levelShort} {profile.level}
                    </span>
                    <span className="text-emerald-300">${profile.dollars}</span>
                  </div>
                </div>

                {quickUpgradeTab === 'combos' ? (
                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
                    {COMBO_CATALOG.map((combo) => {
                      const unlocked = profile.unlockedCombos.includes(combo.id);
                      const rank = profile.attackEvolutions[combo.id] ?? 1;
                      const nextRankSpec = rank < 3 ? COMBO_RANK_UPGRADES[(rank + 1) as 2 | 3] : null;
                      const meetsLv = profile.level >= combo.minLevel;
                      const canAfford = profile.dollars >= combo.unlockCost;
                      const text = t.combos[combo.id];

                      return (
                        <div
                          key={combo.id}
                          className={`rounded-lg border p-2 flex flex-col justify-between gap-1.5 ${
                            unlocked
                              ? 'bg-[#0d1630] border-sky-400/35'
                              : 'bg-[#090e1f] border-white/10'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-white truncate">
                                [{combo.keyHint}] {text.name}
                              </span>
                              <span className="text-[10px] font-mono-num font-bold text-amber-300 shrink-0">
                                {unlocked ? rankRoman(rank) : `${t.requiresLevel} ${combo.minLevel}`}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 truncate mt-0.5">{text.desc}</div>
                          </div>

                          {!unlocked ? (
                            <button
                              type="button"
                              onClick={() => handleBuyCombo(combo.id)}
                              className={`w-full py-1 px-2 rounded text-[10px] font-bold font-mono-num cursor-pointer whitespace-nowrap ${
                                meetsLv && canAfford
                                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                              }`}
                            >
                              {meetsLv
                                ? `${t.buyBtn} $${combo.unlockCost}`
                                : `${t.requiresLevel} ${combo.minLevel}`}
                            </button>
                          ) : nextRankSpec ? (
                            <button
                              type="button"
                              onClick={() => handleEvolveCombo(combo.id)}
                              className={`w-full py-1 px-2 rounded text-[10px] font-bold font-mono-num cursor-pointer whitespace-nowrap ${
                                profile.level >= nextRankSpec.minLevel && profile.dollars >= nextRankSpec.cost
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                              }`}
                            >
                              {profile.level >= nextRankSpec.minLevel
                                ? `${t.upgradeToRank} ${rank + 1 === 2 ? 'II' : 'III'} $${nextRankSpec.cost}`
                                : `${t.requiresLevel} ${nextRankSpec.minLevel}`}
                            </button>
                          ) : (
                            <div className="w-full py-0.5 text-center rounded bg-emerald-500/15 text-[10px] font-bold text-emerald-300">
                              {t.maxRankBadge}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
                    {SKILL_CATALOG.map((skill) => {
                      const owned = profile.unlockedSkills.includes(skill.id);
                      const meetsLv = profile.level >= skill.minLevel;
                      const canAfford = profile.dollars >= skill.cost;
                      const sText = t.skills[skill.id];

                      return (
                        <div
                          key={skill.id}
                          className={`rounded-lg border p-2 flex flex-col justify-between gap-1.5 ${
                            owned
                              ? 'bg-emerald-950/35 border-emerald-400/50'
                              : 'bg-[#090e1f] border-white/10'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[11px] font-bold text-white truncate">
                                {sText.name}
                              </span>
                              <span className="text-[9px] font-semibold text-sky-300 shrink-0">
                                {sText.category}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5">
                              {sText.desc}
                            </div>
                          </div>

                          {owned ? (
                            <div className="flex items-center justify-center gap-1 py-0.5 rounded bg-emerald-500/20 text-[10px] font-bold text-emerald-300">
                              <Check className="w-3 h-3" />
                              <span>{t.ownedBadge}</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleBuySkill(skill.id)}
                              className={`w-full py-1 px-2 rounded text-[10px] font-bold font-mono-num cursor-pointer whitespace-nowrap ${
                                meetsLv && canAfford
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                              }`}
                            >
                              {meetsLv
                                ? `${t.buyBtn} $${skill.cost}`
                                : `${t.requiresLevel} ${skill.minLevel} · $${skill.cost}`}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
