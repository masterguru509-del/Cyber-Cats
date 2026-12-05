import express from 'express';
import fs from 'fs';
import path from 'path';
import type {
  ComboId,
  ComboRank,
  ComboStyleChoice,
  DifficultyMode,
  LanguageCode,
  PlayMode,
  PlayerSaveProfile,
  SkillId,
} from './src/types/game.js';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const SAVES_FILE = path.resolve(DATA_DIR, 'saves.json');

const MAX_PLAYER_LEVEL = 50;

const ALLOWED_COMBOS: ComboId[] = [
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
];

const STARTER_COMBOS: ComboId[] = [
  'one_two',
  'jab_cross_hook',
  'low_kick_combo',
  'teep_cross_hook',
  'muay_thai_elbows',
  'switch_kick_cross',
  'spin_back_kick_combo',
];

const COMBO_REQUIREMENTS: Record<ComboId, { cost: number; minLevel: number }> = {
  one_two: { cost: 0, minLevel: 1 },
  jab_cross_hook: { cost: 0, minLevel: 1 },
  low_kick_combo: { cost: 0, minLevel: 1 },
  teep_cross_hook: { cost: 0, minLevel: 1 },
  muay_thai_elbows: { cost: 0, minLevel: 1 },
  switch_kick_cross: { cost: 0, minLevel: 1 },
  spin_back_kick_combo: { cost: 0, minLevel: 1 },
  uppercut_hook: { cost: 80, minLevel: 3 },
  question_mark_combo: { cost: 85, minLevel: 3 },
  muay_thai_knee: { cost: 100, minLevel: 4 },
  slip_counter: { cost: 120, minLevel: 5 },
  double_roundhouse: { cost: 145, minLevel: 6 },
  high_kick_combo: { cost: 160, minLevel: 7 },
};

const RANK_UPGRADE_REQUIREMENTS: Record<2 | 3, { cost: number; minLevel: number }> = {
  2: { cost: 90, minLevel: 4 },
  3: { cost: 190, minLevel: 10 },
};

const SKILL_REQUIREMENTS: Record<SkillId, { cost: number; minLevel: number }> = {
  air_drop_strike: { cost: 60, minLevel: 2 },
  crouch_low_sweep: { cost: 60, minLevel: 2 },
  low_duck_roll: { cost: 75, minLevel: 3 },
  rising_uppercut: { cost: 95, minLevel: 4 },
  iron_chassis: { cost: 110, minLevel: 5 },
  twin_plasma_bolt: { cost: 130, minLevel: 6 },
  claw_tempering: { cost: 145, minLevel: 7 },
  whip_shockwave: { cost: 160, minLevel: 8 },
  core_siphon: { cost: 175, minLevel: 9 },
  meteor_slam: { cost: 220, minLevel: 12 },
  reactive_shield: { cost: 240, minLevel: 14 },
  omega_plating: { cost: 340, minLevel: 20 },
};

const ALLOWED_SKILLS = Object.keys(SKILL_REQUIREMENTS) as SkillId[];
const ALLOWED_DIFFICULTIES: DifficultyMode[] = ['easy', 'normal', 'hard'];
const ALLOWED_LANGUAGES: LanguageCode[] = ['ru', 'en', 'zh'];

function computeLevelFromXp(rawXp: number): number {
  let totalXp = Math.max(0, Math.round(rawXp));
  let level = 1;
  let consumed = 0;
  while (level < MAX_PLAYER_LEVEL) {
    const req = Math.round(90 + 45 * level + 8 * Math.pow(level, 1.65));
    if (totalXp - consumed < req) return level;
    consumed += req;
    level++;
  }
  return MAX_PLAYER_LEVEL;
}

function ensureSafeStoragePath(): void {
  if (!SAVES_FILE.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Unsafe storage path');
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readSavesStore(): Record<string, PlayerSaveProfile> {
  ensureSafeStoragePath();
  if (!fs.existsSync(SAVES_FILE)) {
    return {};
  }
  try {
    const raw = fs.readFileSync(SAVES_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Record<string, PlayerSaveProfile>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed;
  } catch {
    return {};
  }
}

function writeSavesStore(store: Record<string, PlayerSaveProfile>): void {
  ensureSafeStoragePath();
  const tmpFile = path.resolve(DATA_DIR, 'saves.tmp.json');
  if (!tmpFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Unsafe temp storage path');
  }
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmpFile, SAVES_FILE);
}

function sanitizeNickname(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[<>"'`\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
}

function normalizeNicknameKey(nickname: string): string {
  return nickname
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9а-яё\u4e00-\u9fff_-]/g, '')
    .slice(0, 32);
}

function formatDateTimeLabel(isoDate: string): string {
  const d = new Date(isoDate);
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(safe.getDate())}.${pad(safe.getMonth() + 1)}.${safe.getFullYear()} ${pad(safe.getHours())}:${pad(safe.getMinutes())}`;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeProfilePayload(
  payload: Record<string, unknown>,
  existing?: PlayerSaveProfile,
): PlayerSaveProfile | null {
  const nickname = sanitizeNickname(payload.nickname ?? existing?.nickname);
  if (!nickname) return null;
  const normalizedKey = normalizeNicknameKey(nickname);
  if (!normalizedKey) return null;

  const wins = clampInt(payload.wins, 0, 100_000, existing?.wins ?? 0);
  const losses = clampInt(payload.losses, 0, 100_000, existing?.losses ?? 0);
  const dollars = clampInt(payload.dollars, 0, 10_000_000, existing?.dollars ?? 0);

  const fallbackXp = typeof existing?.xp === 'number' ? existing.xp : wins * 160;
  const rawXp = clampInt(payload.xp, 0, 5_000_000, fallbackXp);
  const xp = Math.max(existing?.xp ?? 0, rawXp);
  const level = computeLevelFromXp(xp);

  const incomingCombos = Array.isArray(payload.unlockedCombos)
    ? payload.unlockedCombos.filter((c): c is ComboId => ALLOWED_COMBOS.includes(c as ComboId))
    : existing?.unlockedCombos ?? [];
  const mergedCombos = Array.from(
    new Set<ComboId>([...STARTER_COMBOS, ...(existing?.unlockedCombos ?? []), ...incomingCombos]),
  );

  const attackEvolutions: Record<ComboId, ComboRank> = {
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
  const incomingEvos =
    payload.attackEvolutions && typeof payload.attackEvolutions === 'object'
      ? (payload.attackEvolutions as Record<string, unknown>)
      : {};
  const existingEvos = existing?.attackEvolutions ?? {};
  for (const id of ALLOWED_COMBOS) {
    const a = Number((existingEvos as Record<string, unknown>)[id] ?? 1);
    const b = Number(incomingEvos[id] ?? 1);
    const best = Math.max(a, b);
    attackEvolutions[id] = best >= 3 ? 3 : best >= 2 ? 2 : 1;
  }

  const incomingSkills = Array.isArray(payload.unlockedSkills)
    ? payload.unlockedSkills.filter((s): s is SkillId => ALLOWED_SKILLS.includes(s as SkillId))
    : [];
  const unlockedSkills = Array.from(
    new Set<SkillId>([...(existing?.unlockedSkills ?? []), ...incomingSkills]),
  );

  const incomingCompleted = Array.isArray(payload.completedChapters)
    ? payload.completedChapters
        .map((c) => clampInt(c, 1, 10, 0))
        .filter((c) => c >= 1 && c <= 10)
    : [];
  const completedChapters = Array.from(
    new Set<number>([...(existing?.completedChapters ?? []), ...incomingCompleted]),
  ).sort((a, b) => a - b);

  const maxStoryFromCompleted = Math.min(10, (completedChapters[completedChapters.length - 1] ?? 0) + 1);
  const storyChapter = Math.max(
    1,
    Math.min(10, Math.max(existing?.storyChapter ?? 1, clampInt(payload.storyChapter, 1, 10, 1), maxStoryFromCompleted)),
  );
  const selectedStoryChapter = clampInt(
    payload.selectedStoryChapter,
    1,
    storyChapter,
    existing?.selectedStoryChapter ?? storyChapter,
  );
  const playMode: PlayMode =
    payload.playMode === 'duel'
      ? 'duel'
      : payload.playMode === 'story'
        ? 'story'
        : existing?.playMode ?? 'story';

  const rawStyle = payload.selectedComboStyle as ComboStyleChoice | undefined;
  const selectedComboStyle: ComboStyleChoice =
    rawStyle === 'auto' || (rawStyle && mergedCombos.includes(rawStyle))
      ? rawStyle
      : existing?.selectedComboStyle ?? 'auto';

  const difficulty: DifficultyMode = ALLOWED_DIFFICULTIES.includes(
    payload.difficulty as DifficultyMode,
  )
    ? (payload.difficulty as DifficultyMode)
    : existing?.difficulty ?? 'normal';

  const language: LanguageCode = ALLOWED_LANGUAGES.includes(payload.language as LanguageCode)
    ? (payload.language as LanguageCode)
    : existing?.language ?? 'ru';

  const lastDailyClaimDate =
    typeof payload.lastDailyClaimDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(payload.lastDailyClaimDate)
      ? payload.lastDailyClaimDate
      : existing?.lastDailyClaimDate ?? null;

  const dailyStreak = clampInt(payload.dailyStreak, 0, 3650, existing?.dailyStreak ?? 0);
  const updatedAt = new Date().toISOString();
  const saveDisplayLabel = `${nickname} · ${formatDateTimeLabel(updatedAt)}`;

  return {
    nickname,
    normalizedKey,
    dollars,
    xp,
    level,
    wins,
    losses,
    storyChapter,
    completedChapters,
    selectedStoryChapter,
    playMode,
    unlockedCombos: mergedCombos,
    attackEvolutions,
    unlockedSkills,
    selectedComboStyle,
    difficulty,
    language,
    lastDailyClaimDate,
    dailyStreak,
    updatedAt,
    saveDisplayLabel,
  };
}

function getDateYmd(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function bootstrap() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/saves', (_req, res) => {
    const store = readSavesStore();
    const list = Object.values(store)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 50);
    res.json({ ok: true, saves: list });
  });

  app.get('/api/saves/:key', (req, res) => {
    const safeKey = normalizeNicknameKey(String(req.params.key || ''));
    if (!safeKey) {
      res.status(400).json({ ok: false, error: 'Invalid profile key' });
      return;
    }
    const store = readSavesStore();
    const found = store[safeKey];
    if (!found) {
      res.status(404).json({ ok: false, error: 'Profile not found' });
      return;
    }
    res.json({ ok: true, profile: found });
  });

  app.post('/api/saves', (req, res) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ ok: false, error: 'Invalid payload' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const nickname = sanitizeNickname(body.nickname);
    const key = normalizeNicknameKey(nickname);
    if (!nickname || !key) {
      res.status(400).json({ ok: false, error: 'Nickname is required' });
      return;
    }

    const store = readSavesStore();
    const sanitized = sanitizeProfilePayload(body, store[key]);
    if (!sanitized) {
      res.status(400).json({ ok: false, error: 'Invalid profile data' });
      return;
    }

    store[key] = sanitized;
    writeSavesStore(store);
    res.json({ ok: true, profile: sanitized });
  });

  app.post('/api/daily-bonus', (req, res) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ ok: false, error: 'Invalid payload' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const nickname = sanitizeNickname(body.nickname);
    const key = normalizeNicknameKey(nickname);
    if (!nickname || !key) {
      res.status(400).json({ ok: false, error: 'Nickname is required' });
      return;
    }

    const store = readSavesStore();
    const baseProfile = store[key] ?? sanitizeProfilePayload(body);

    if (!baseProfile) {
      res.status(400).json({ ok: false, error: 'Invalid profile' });
      return;
    }

    const today = getDateYmd(0);
    const yesterday = getDateYmd(-1);

    if (baseProfile.lastDailyClaimDate === today) {
      res.json({ ok: true, alreadyClaimed: true, awarded: 0, profile: baseProfile });
      return;
    }

    const nextStreak =
      baseProfile.lastDailyClaimDate === yesterday ? baseProfile.dailyStreak + 1 : 1;
    const awarded = 100 + Math.min(nextStreak - 1, 6) * 25;
    const updatedAt = new Date().toISOString();

    const updated: PlayerSaveProfile = {
      ...baseProfile,
      dollars: Math.min(10_000_000, baseProfile.dollars + awarded),
      lastDailyClaimDate: today,
      dailyStreak: nextStreak,
      updatedAt,
      saveDisplayLabel: `${baseProfile.nickname} · ${formatDateTimeLabel(updatedAt)}`,
    };

    store[key] = updated;
    writeSavesStore(store);
    res.json({ ok: true, alreadyClaimed: false, awarded, profile: updated });
  });

  app.post('/api/buy-combo', (req, res) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ ok: false, error: 'Invalid payload' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const nickname = sanitizeNickname(body.nickname);
    const key = normalizeNicknameKey(nickname);
    const comboId = body.comboId as ComboId;
    if (!nickname || !key || !ALLOWED_COMBOS.includes(comboId)) {
      res.status(400).json({ ok: false, error: 'Invalid combo or nickname' });
      return;
    }

    const store = readSavesStore();
    const baseProfile = store[key] ?? sanitizeProfilePayload(body);

    if (!baseProfile) {
      res.status(400).json({ ok: false, error: 'Invalid profile' });
      return;
    }

    if (baseProfile.unlockedCombos.includes(comboId)) {
      res.json({ ok: true, alreadyOwned: true, purchased: false, profile: baseProfile });
      return;
    }

    const reqInfo = COMBO_REQUIREMENTS[comboId];
    if (baseProfile.level < reqInfo.minLevel) {
      res.status(400).json({
        ok: false,
        error: 'level_locked',
        requiredLevel: reqInfo.minLevel,
        profile: baseProfile,
      });
      return;
    }

    if (baseProfile.dollars < reqInfo.cost) {
      res.status(400).json({
        ok: false,
        error: 'insufficient_funds',
        required: reqInfo.cost,
        profile: baseProfile,
      });
      return;
    }

    const updatedAt = new Date().toISOString();
    const updated: PlayerSaveProfile = {
      ...baseProfile,
      dollars: baseProfile.dollars - reqInfo.cost,
      unlockedCombos: Array.from(new Set<ComboId>([...baseProfile.unlockedCombos, comboId])),
      updatedAt,
      saveDisplayLabel: `${baseProfile.nickname} · ${formatDateTimeLabel(updatedAt)}`,
    };

    store[key] = updated;
    writeSavesStore(store);
    res.json({ ok: true, purchased: true, cost: reqInfo.cost, comboId, profile: updated });
  });

  app.post('/api/evolve-combo', (req, res) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ ok: false, error: 'Invalid payload' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const nickname = sanitizeNickname(body.nickname);
    const key = normalizeNicknameKey(nickname);
    const comboId = body.comboId as ComboId;
    if (!nickname || !key || !ALLOWED_COMBOS.includes(comboId)) {
      res.status(400).json({ ok: false, error: 'Invalid combo or nickname' });
      return;
    }

    const store = readSavesStore();
    const baseProfile = store[key] ?? sanitizeProfilePayload(body);
    if (!baseProfile) {
      res.status(400).json({ ok: false, error: 'Invalid profile' });
      return;
    }

    if (!baseProfile.unlockedCombos.includes(comboId)) {
      res.status(400).json({ ok: false, error: 'not_owned', profile: baseProfile });
      return;
    }

    const curRank = baseProfile.attackEvolutions?.[comboId] ?? 1;
    if (curRank >= 3) {
      res.status(400).json({ ok: false, error: 'max_rank', profile: baseProfile });
      return;
    }

    const nextRank = (curRank + 1) as 2 | 3;
    const spec = RANK_UPGRADE_REQUIREMENTS[nextRank];
    if (baseProfile.level < spec.minLevel) {
      res.status(400).json({
        ok: false,
        error: 'level_locked',
        requiredLevel: spec.minLevel,
        profile: baseProfile,
      });
      return;
    }

    if (baseProfile.dollars < spec.cost) {
      res.status(400).json({
        ok: false,
        error: 'insufficient_funds',
        required: spec.cost,
        profile: baseProfile,
      });
      return;
    }

    const updatedAt = new Date().toISOString();
    const updated: PlayerSaveProfile = {
      ...baseProfile,
      dollars: baseProfile.dollars - spec.cost,
      attackEvolutions: {
        ...baseProfile.attackEvolutions,
        [comboId]: nextRank,
      },
      updatedAt,
      saveDisplayLabel: `${baseProfile.nickname} · ${formatDateTimeLabel(updatedAt)}`,
    };

    store[key] = updated;
    writeSavesStore(store);
    res.json({ ok: true, newRank: nextRank, cost: spec.cost, comboId, profile: updated });
  });

  app.post('/api/buy-skill', (req, res) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ ok: false, error: 'Invalid payload' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const nickname = sanitizeNickname(body.nickname);
    const key = normalizeNicknameKey(nickname);
    const skillId = body.skillId as SkillId;
    if (!nickname || !key || !ALLOWED_SKILLS.includes(skillId)) {
      res.status(400).json({ ok: false, error: 'Invalid skill or nickname' });
      return;
    }

    const store = readSavesStore();
    const baseProfile = store[key] ?? sanitizeProfilePayload(body);
    if (!baseProfile) {
      res.status(400).json({ ok: false, error: 'Invalid profile' });
      return;
    }

    if (baseProfile.unlockedSkills.includes(skillId)) {
      res.json({ ok: true, alreadyOwned: true, profile: baseProfile });
      return;
    }

    const spec = SKILL_REQUIREMENTS[skillId];
    if (baseProfile.level < spec.minLevel) {
      res.status(400).json({
        ok: false,
        error: 'level_locked',
        requiredLevel: spec.minLevel,
        profile: baseProfile,
      });
      return;
    }

    if (baseProfile.dollars < spec.cost) {
      res.status(400).json({
        ok: false,
        error: 'insufficient_funds',
        required: spec.cost,
        profile: baseProfile,
      });
      return;
    }

    const updatedAt = new Date().toISOString();
    const updated: PlayerSaveProfile = {
      ...baseProfile,
      dollars: baseProfile.dollars - spec.cost,
      unlockedSkills: Array.from(new Set<SkillId>([...baseProfile.unlockedSkills, skillId])),
      updatedAt,
      saveDisplayLabel: `${baseProfile.nickname} · ${formatDateTimeLabel(updatedAt)}`,
    };

    store[key] = updated;
    writeSavesStore(store);
    res.json({ ok: true, purchased: true, cost: spec.cost, skillId, profile: updated });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cyber Cats server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
