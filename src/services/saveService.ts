import { formatSaveDateTime } from '../i18n/translations';
import {
  COMBO_CATALOG,
  COMBO_RANK_UPGRADES,
  DEFAULT_ATTACK_EVOLUTIONS,
  SKILL_CATALOG,
  STARTER_COMBOS,
  computeLevelProgress,
  type ComboId,
  type ComboRank,
  type ComboStyleChoice,
  type DifficultyMode,
  type LanguageCode,
  type PlayMode,
  type PlayerSaveProfile,
  type SkillId,
} from '../types/game';

const SAVES_STORAGE_KEY = 'cyber_cats_saves_v1';
const ACTIVE_NICK_KEY = 'cyber_cats_active_nick_v1';

export function sanitizeNicknameInput(raw: string): string {
  return raw
    .replace(/[<>"'`\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
}

export function normalizeNickKey(nickname: string): string {
  return nickname
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9а-яё\u4e00-\u9fff_-]/g, '')
    .slice(0, 32);
}

export function getLocalTodayYmd(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function createDefaultProfile(
  rawNickname: string,
  language: LanguageCode = 'ru',
  difficulty: DifficultyMode = 'normal',
): PlayerSaveProfile {
  const clean = sanitizeNicknameInput(rawNickname) || 'CyberCat';
  const normalizedKey = normalizeNickKey(clean) || 'cybercat';
  const now = new Date().toISOString();
  return {
    nickname: clean,
    normalizedKey,
    dollars: 0,
    xp: 0,
    level: 1,
    wins: 0,
    losses: 0,
    storyChapter: 1,
    completedChapters: [],
    selectedStoryChapter: 1,
    playMode: 'story',
    unlockedCombos: [...STARTER_COMBOS],
    attackEvolutions: { ...DEFAULT_ATTACK_EVOLUTIONS },
    unlockedSkills: [],
    selectedComboStyle: 'auto',
    difficulty,
    language,
    lastDailyClaimDate: null,
    dailyStreak: 0,
    updatedAt: now,
    saveDisplayLabel: `${clean} · ${formatSaveDateTime(now)}`,
  };
}

function normalizeLoadedProfile(p: Partial<PlayerSaveProfile> & { nickname?: string }): PlayerSaveProfile {
  const validCombos = new Set(COMBO_CATALOG.map((c) => c.id));
  const validSkills = new Set(SKILL_CATALOG.map((s) => s.id));

  const storedCombos = Array.isArray(p.unlockedCombos)
    ? p.unlockedCombos.filter((c): c is ComboId => validCombos.has(c))
    : [];
  const unlockedCombos = Array.from(new Set<ComboId>([...STARTER_COMBOS, ...storedCombos]));

  const attackEvolutions: Record<ComboId, ComboRank> = { ...DEFAULT_ATTACK_EVOLUTIONS };
  if (p.attackEvolutions && typeof p.attackEvolutions === 'object') {
    for (const id of validCombos) {
      const val = p.attackEvolutions[id];
      attackEvolutions[id] = val === 3 ? 3 : val === 2 ? 2 : 1;
    }
  }

  const unlockedSkills = Array.isArray(p.unlockedSkills)
    ? Array.from(new Set<SkillId>(p.unlockedSkills.filter((s): s is SkillId => validSkills.has(s))))
    : [];

  const selectedComboStyle: ComboStyleChoice =
    p.selectedComboStyle === 'auto' ||
    (p.selectedComboStyle && unlockedCombos.includes(p.selectedComboStyle))
      ? p.selectedComboStyle
      : 'auto';

  const wins = Math.max(0, Math.round(p.wins ?? 0));
  const rawXp = typeof p.xp === 'number' && Number.isFinite(p.xp) ? Math.max(0, Math.round(p.xp)) : wins * 160;
  const lvlInfo = computeLevelProgress(rawXp);

  const completedChapters = Array.isArray(p.completedChapters)
    ? Array.from(
        new Set(
          p.completedChapters
            .map((ch) => Math.round(Number(ch)))
            .filter((ch) => Number.isFinite(ch) && ch >= 1 && ch <= 10),
        ),
      ).sort((a, b) => a - b)
    : [];

  const derivedStoryCap = Math.min(
    10,
    Math.max(1, Math.round(p.storyChapter ?? 1), (completedChapters[completedChapters.length - 1] ?? 0) + 1),
  );
  const selectedStoryChapter = Math.max(
    1,
    Math.min(derivedStoryCap, Math.round(p.selectedStoryChapter ?? derivedStoryCap)),
  );

  const playMode: PlayMode = p.playMode === 'duel' ? 'duel' : 'story';

  const updatedAt = p.updatedAt || new Date().toISOString();
  const nickname = sanitizeNicknameInput(p.nickname || '') || 'CyberCat';
  return {
    nickname,
    normalizedKey: normalizeNickKey(nickname) || 'cybercat',
    dollars: Math.max(0, Math.round(p.dollars ?? 0)),
    xp: rawXp,
    level: lvlInfo.level,
    wins,
    losses: Math.max(0, Math.round(p.losses ?? 0)),
    storyChapter: derivedStoryCap,
    completedChapters,
    selectedStoryChapter,
    playMode,
    unlockedCombos,
    attackEvolutions,
    unlockedSkills,
    selectedComboStyle,
    difficulty: p.difficulty === 'easy' || p.difficulty === 'hard' ? p.difficulty : 'normal',
    language: p.language === 'en' || p.language === 'zh' ? p.language : 'ru',
    lastDailyClaimDate: p.lastDailyClaimDate ?? null,
    dailyStreak: Math.max(0, Math.round(p.dailyStreak ?? 0)),
    updatedAt,
    saveDisplayLabel: `${nickname} · ${formatSaveDateTime(updatedAt)}`,
  };
}

export function readLocalSaves(): Record<string, PlayerSaveProfile> {
  try {
    const raw = localStorage.getItem(SAVES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, PlayerSaveProfile>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, PlayerSaveProfile> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === 'object' && v.nickname) {
        const clean = normalizeLoadedProfile(v);
        result[clean.normalizedKey || k] = clean;
      }
    }
    return result;
  } catch {
    return {};
  }
}

function writeLocalSaves(map: Record<string, PlayerSaveProfile>): void {
  try {
    localStorage.setItem(SAVES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors in restricted browser modes
  }
}

export function getSavedActiveNickname(): string {
  try {
    return sanitizeNicknameInput(localStorage.getItem(ACTIVE_NICK_KEY) || '') || 'CyberCat';
  } catch {
    return 'CyberCat';
  }
}

export function setSavedActiveNickname(nickname: string): void {
  try {
    const clean = sanitizeNicknameInput(nickname);
    if (clean) localStorage.setItem(ACTIVE_NICK_KEY, clean);
  } catch {
    // Ignore storage errors
  }
}

export async function loadAllSavesHybrid(): Promise<PlayerSaveProfile[]> {
  const localMap = readLocalSaves();

  try {
    const res = await fetch('/api/saves', { method: 'GET' });
    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean; saves?: PlayerSaveProfile[] };
      if (data.ok && Array.isArray(data.saves)) {
        for (const item of data.saves) {
          const clean = normalizeLoadedProfile(item);
          const existing = localMap[clean.normalizedKey];
          if (
            !existing ||
            new Date(clean.updatedAt).getTime() >= new Date(existing.updatedAt).getTime()
          ) {
            localMap[clean.normalizedKey] = clean;
          }
        }
        writeLocalSaves(localMap);
      }
    }
  } catch {
    // Server offline fallback cleanly returns local saves
  }

  return Object.values(localMap).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export async function saveProfileHybrid(
  profile: PlayerSaveProfile,
): Promise<{ profile: PlayerSaveProfile; syncedToServer: boolean }> {
  const now = new Date().toISOString();
  const prepared = normalizeLoadedProfile({
    ...profile,
    updatedAt: now,
    saveDisplayLabel: `${profile.nickname} · ${formatSaveDateTime(now)}`,
  });

  const localMap = readLocalSaves();
  localMap[prepared.normalizedKey] = prepared;
  writeLocalSaves(localMap);
  setSavedActiveNickname(prepared.nickname);

  try {
    const res = await fetch('/api/saves', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prepared),
    });
    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean; profile?: PlayerSaveProfile };
      if (data.ok && data.profile) {
        const serverProfile = normalizeLoadedProfile(data.profile);
        localMap[serverProfile.normalizedKey] = serverProfile;
        writeLocalSaves(localMap);
        return { profile: serverProfile, syncedToServer: true };
      }
    }
  } catch {
    // Local save remains persisted even if server sync fails
  }

  return { profile: prepared, syncedToServer: false };
}

export async function claimDailyBonusHybrid(
  profile: PlayerSaveProfile,
): Promise<{ profile: PlayerSaveProfile; awarded: number; alreadyClaimed: boolean; syncedToServer: boolean }> {
  try {
    const res = await fetch('/api/daily-bonus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        ok?: boolean;
        awarded?: number;
        alreadyClaimed?: boolean;
        profile?: PlayerSaveProfile;
      };
      if (data.ok && data.profile) {
        const serverProfile = normalizeLoadedProfile(data.profile);
        const localMap = readLocalSaves();
        localMap[serverProfile.normalizedKey] = serverProfile;
        writeLocalSaves(localMap);
        return {
          profile: serverProfile,
          awarded: data.awarded ?? 0,
          alreadyClaimed: Boolean(data.alreadyClaimed),
          syncedToServer: true,
        };
      }
    }
  } catch {
    // Fallback to local daily check
  }

  const today = getLocalTodayYmd(0);
  const yesterday = getLocalTodayYmd(-1);
  if (profile.lastDailyClaimDate === today) {
    return { profile, awarded: 0, alreadyClaimed: true, syncedToServer: false };
  }

  const nextStreak = profile.lastDailyClaimDate === yesterday ? profile.dailyStreak + 1 : 1;
  const awarded = 100 + Math.min(nextStreak - 1, 6) * 25;
  const now = new Date().toISOString();
  const updated = normalizeLoadedProfile({
    ...profile,
    dollars: profile.dollars + awarded,
    lastDailyClaimDate: today,
    dailyStreak: nextStreak,
    updatedAt: now,
    saveDisplayLabel: `${profile.nickname} · ${formatSaveDateTime(now)}`,
  });

  const localMap = readLocalSaves();
  localMap[updated.normalizedKey] = updated;
  writeLocalSaves(localMap);
  return { profile: updated, awarded, alreadyClaimed: false, syncedToServer: false };
}

export async function buyComboHybrid(
  profile: PlayerSaveProfile,
  comboId: ComboId,
): Promise<{
  ok: boolean;
  profile: PlayerSaveProfile;
  alreadyOwned?: boolean;
  reason?: 'insufficient_funds' | 'level_locked' | 'invalid';
  requiredLevel?: number;
  syncedToServer: boolean;
}> {
  const def = COMBO_CATALOG.find((c) => c.id === comboId);
  if (!def) {
    return { ok: false, profile, reason: 'invalid', syncedToServer: false };
  }
  if (profile.unlockedCombos.includes(comboId)) {
    return { ok: true, profile, alreadyOwned: true, syncedToServer: false };
  }
  if (profile.level < def.minLevel) {
    return { ok: false, profile, reason: 'level_locked', requiredLevel: def.minLevel, syncedToServer: false };
  }

  try {
    const res = await fetch('/api/buy-combo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...profile, comboId }),
    });

    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      requiredLevel?: number;
      alreadyOwned?: boolean;
      profile?: PlayerSaveProfile;
    };

    if (res.ok && data.ok && data.profile) {
      const serverProfile = normalizeLoadedProfile(data.profile);
      const localMap = readLocalSaves();
      localMap[serverProfile.normalizedKey] = serverProfile;
      writeLocalSaves(localMap);
      return {
        ok: true,
        profile: serverProfile,
        alreadyOwned: Boolean(data.alreadyOwned),
        syncedToServer: true,
      };
    }

    if (res.status === 400 && data.error === 'level_locked') {
      return {
        ok: false,
        profile,
        reason: 'level_locked',
        requiredLevel: data.requiredLevel ?? def.minLevel,
        syncedToServer: true,
      };
    }
    if (res.status === 400 && data.error === 'insufficient_funds') {
      return { ok: false, profile, reason: 'insufficient_funds', syncedToServer: true };
    }
  } catch {
    // Fallback to local wallet deduction when offline
  }

  if (profile.dollars < def.unlockCost) {
    return { ok: false, profile, reason: 'insufficient_funds', syncedToServer: false };
  }

  const now = new Date().toISOString();
  const updated = normalizeLoadedProfile({
    ...profile,
    dollars: profile.dollars - def.unlockCost,
    unlockedCombos: [...profile.unlockedCombos, comboId],
    updatedAt: now,
    saveDisplayLabel: `${profile.nickname} · ${formatSaveDateTime(now)}`,
  });
  const localMap = readLocalSaves();
  localMap[updated.normalizedKey] = updated;
  writeLocalSaves(localMap);
  return { ok: true, profile: updated, syncedToServer: false };
}

export async function evolveComboHybrid(
  profile: PlayerSaveProfile,
  comboId: ComboId,
): Promise<{
  ok: boolean;
  profile: PlayerSaveProfile;
  newRank?: ComboRank;
  reason?: 'insufficient_funds' | 'level_locked' | 'max_rank' | 'not_owned' | 'invalid';
  requiredLevel?: number;
  requiredCost?: number;
  syncedToServer: boolean;
}> {
  if (!profile.unlockedCombos.includes(comboId)) {
    return { ok: false, profile, reason: 'not_owned', syncedToServer: false };
  }
  const curRank = profile.attackEvolutions[comboId] ?? 1;
  if (curRank >= 3) {
    return { ok: false, profile, reason: 'max_rank', syncedToServer: false };
  }
  const nextRank = (curRank + 1) as 2 | 3;
  const spec = COMBO_RANK_UPGRADES[nextRank];
  if (profile.level < spec.minLevel) {
    return {
      ok: false,
      profile,
      reason: 'level_locked',
      requiredLevel: spec.minLevel,
      syncedToServer: false,
    };
  }

  try {
    const res = await fetch('/api/evolve-combo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...profile, comboId }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      requiredLevel?: number;
      required?: number;
      newRank?: ComboRank;
      profile?: PlayerSaveProfile;
    };
    if (res.ok && data.ok && data.profile) {
      const serverProfile = normalizeLoadedProfile(data.profile);
      const localMap = readLocalSaves();
      localMap[serverProfile.normalizedKey] = serverProfile;
      writeLocalSaves(localMap);
      return { ok: true, profile: serverProfile, newRank: data.newRank ?? nextRank, syncedToServer: true };
    }
    if (res.status === 400 && data.error === 'level_locked') {
      return { ok: false, profile, reason: 'level_locked', requiredLevel: data.requiredLevel ?? spec.minLevel, syncedToServer: true };
    }
    if (res.status === 400 && data.error === 'insufficient_funds') {
      return { ok: false, profile, reason: 'insufficient_funds', requiredCost: spec.cost, syncedToServer: true };
    }
  } catch {
    // Offline fallback
  }

  if (profile.dollars < spec.cost) {
    return { ok: false, profile, reason: 'insufficient_funds', requiredCost: spec.cost, syncedToServer: false };
  }

  const now = new Date().toISOString();
  const updated = normalizeLoadedProfile({
    ...profile,
    dollars: profile.dollars - spec.cost,
    attackEvolutions: {
      ...profile.attackEvolutions,
      [comboId]: nextRank,
    },
    updatedAt: now,
    saveDisplayLabel: `${profile.nickname} · ${formatSaveDateTime(now)}`,
  });
  const localMap = readLocalSaves();
  localMap[updated.normalizedKey] = updated;
  writeLocalSaves(localMap);
  return { ok: true, profile: updated, newRank: nextRank, syncedToServer: false };
}

export async function buySkillHybrid(
  profile: PlayerSaveProfile,
  skillId: SkillId,
): Promise<{
  ok: boolean;
  profile: PlayerSaveProfile;
  alreadyOwned?: boolean;
  reason?: 'insufficient_funds' | 'level_locked' | 'invalid';
  requiredLevel?: number;
  requiredCost?: number;
  syncedToServer: boolean;
}> {
  const def = SKILL_CATALOG.find((s) => s.id === skillId);
  if (!def) {
    return { ok: false, profile, reason: 'invalid', syncedToServer: false };
  }
  if (profile.unlockedSkills.includes(skillId)) {
    return { ok: true, profile, alreadyOwned: true, syncedToServer: false };
  }
  if (profile.level < def.minLevel) {
    return { ok: false, profile, reason: 'level_locked', requiredLevel: def.minLevel, syncedToServer: false };
  }

  try {
    const res = await fetch('/api/buy-skill', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...profile, skillId }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      requiredLevel?: number;
      profile?: PlayerSaveProfile;
    };
    if (res.ok && data.ok && data.profile) {
      const serverProfile = normalizeLoadedProfile(data.profile);
      const localMap = readLocalSaves();
      localMap[serverProfile.normalizedKey] = serverProfile;
      writeLocalSaves(localMap);
      return { ok: true, profile: serverProfile, syncedToServer: true };
    }
    if (res.status === 400 && data.error === 'level_locked') {
      return { ok: false, profile, reason: 'level_locked', requiredLevel: def.minLevel, syncedToServer: true };
    }
    if (res.status === 400 && data.error === 'insufficient_funds') {
      return { ok: false, profile, reason: 'insufficient_funds', requiredCost: def.cost, syncedToServer: true };
    }
  } catch {
    // Offline fallback
  }

  if (profile.dollars < def.cost) {
    return { ok: false, profile, reason: 'insufficient_funds', requiredCost: def.cost, syncedToServer: false };
  }

  const now = new Date().toISOString();
  const updated = normalizeLoadedProfile({
    ...profile,
    dollars: profile.dollars - def.cost,
    unlockedSkills: [...profile.unlockedSkills, skillId],
    updatedAt: now,
    saveDisplayLabel: `${profile.nickname} · ${formatSaveDateTime(now)}`,
  });
  const localMap = readLocalSaves();
  localMap[updated.normalizedKey] = updated;
  writeLocalSaves(localMap);
  return { ok: true, profile: updated, syncedToServer: false };
}
