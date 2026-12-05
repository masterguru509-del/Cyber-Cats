import type {
  AiMood,
  AiTierLevel,
  ComboId,
  DifficultyMode,
  EnemyArchetypeId,
  FighterForm,
  FighterId,
  LanguageCode,
  SkillId,
  StrikeMoveId,
  VisualEvolutionTier,
} from '../types/game';

export interface UiTranslations {
  subtitle: string;
  arenaKicker: string;
  soundOn: string;
  soundOff: string;
  trackWord: string;
  nicknameLabel: string;
  nicknamePlaceholder: string;
  saveNow: string;
  savedListTitle: string;
  loadSave: string;
  continueGame: string;
  noSavesYet: string;
  winsLabel: string;
  dollarsLabel: string;
  levelShort: string;
  xpLabel: string;
  evolutionStageLabel: string;
  evolutionStages: Record<VisualEvolutionTier, string>;
  dailyBonusBtn: string;
  dailyClaimed: string;
  dailyStreak: string;
  modeRing: string;
  modeStoryGame: string;
  storySoonBadge: string;
  storyTeaserTitle: string;
  storyTeaserDesc: string;
  backToRingBtn: string;
  modeStory: string;
  modeDuel: string;
  storyCampaignTitle: string;
  chapterWord: string;
  bossTag: string;
  recLevelWord: string;
  chapters: Record<number, { title: string; briefing: string; enemyName: string }>;
  archetypes: Record<EnemyArchetypeId, string>;
  difficultyTitle: string;
  difficulties: Record<DifficultyMode, { label: string; desc: string }>;
  aiTierPrefix: string;
  aiBonusLabel: string;
  aiTiers: Record<AiTierLevel, string>;
  bossPhaseLabel: string;
  comboStyleTitle: string;
  evolutionTreeTitle: string;
  skillsTab: string;
  combosTab: string;
  comboAuto: string;
  comboAutoDesc: string;
  rankLabel: string;
  upgradeToRank: string;
  maxRankBadge: string;
  requiresLevel: string;
  combos: Record<ComboId, { name: string; desc: string }>;
  strikes: Record<StrikeMoveId, string>;
  skills: Record<SkillId, { name: string; desc: string; category: string }>;
  fighters: Record<
    FighterId,
    { name: string; title: string; pride: string; tagline: string }
  >;
  forms: Record<FighterForm, { label: string; bonus: string }>;
  selectedBadge: string;
  selectBadge: string;
  playBtn: string;
  playStoryBtn: string;
  controlsLegend: string;
  playerTag: string;
  aiTag: string;
  roundWord: string;
  formWord: string;
  coreReadyHint: string;
  comboSeries: string;
  showPanel: string;
  hidePanel: string;
  dashBtn: string;
  meleeBtn: string;
  plasmaBtn: string;
  whipBtn: string;
  blockBtn: string;
  jumpBtn: string;
  crouchBtn: string;
  slipBtn: string;
  autoAttackBtn: string;
  switchForm: string;
  coreWord: string;
  pauseTitle: string;
  resumeBtn: string;
  restartBtn: string;
  menuEscBtn: string;
  matchSummaryTitle: string;
  victoryTitle: string;
  defeatTitle: string;
  winnerLabel: string;
  rewardEarned: string;
  xpEarnedLabel: string;
  levelUpNotice: string;
  autoSavedToast: string;
  statDamage: string;
  statMaxCombo: string;
  statTransforms: string;
  statBlocks: string;
  rematchBtn: string;
  nextChapterBtn: string;
  nextFightBtn: string;
  nextRivalLabel: string;
  quickUpgradeBtn: string;
  hideUpgradeBtn: string;
  watchTrailerBtn: string;
  skipTrailerBtn: string;
  trailerActs: Record<1 | 2 | 3 | 4, { kicker: string; title: string; sub: string }>;
  webglTitle: string;
  webglDesc: string;
  webglReload: string;
  aiMoods: Record<AiMood, string>;
  banners: {
    roundPrefix: string;
    readySub: string;
    fight: string;
    fightSub: string;
    knockout: string;
    takesRound: string;
    timeOver: string;
    hpWin: string;
    counter: string;
    counterSub: string;
    formPrefix: string;
    coreActivated: string;
    newComboUnlocked: string;
    bossPhase2: string;
    bossPhase3: string;
    overheadBreak: string;
    ducked: string;
    guardBreak: string;
    legStagger: string;
    clinchKnee: string;
    clinchKneeSub: string;
    clinchEscape: string;
    clinchEscapeSub: string;
  };
  buyBtn: string;
  ownedBadge: string;
  needMoreDollars: string;
  comboPurchasedMsg: string;
  skillPurchasedMsg: string;
  comboLockedToast: string;
  storyAuditBtn: string;
  storyAuditTitle: string;
  storyAuditSubtitle: string;
  docTabs: {
    franchise: string;
    heroes: string;
    saga: string;
    ring_rules: string;
    evolution: string;
    strikes_combos: string;
    trailers: string;
    audit: string;
  };
  moveGuideBtn: string;
  moveGuideTitle: string;
  moveGuideSubtitle: string;
  moveGuideCombosSection: string;
  moveGuideSpecialsSection: string;
  moveGuideClose: string;
  circleStrike: string;
  circleKick: string;
  circlePlasma: string;
  circleSlip: string;
  circleGuard: string;
  circleJump: string;
  circleCrouch: string;
  circleCore: string;
  circleDash: string;
  circleLowKick: string;
  circleMuayThai: string;
  circleRandomChain: string;
  lowKickBtn: string;
  muayThaiBtn: string;
  randomChainBtn: string;
  postureLabel: string;
  guardBrokenTag: string;
  legStaggerTag: string;
  evadeLabel: string;
  regenActiveLabel: string;
  evadePausedLabel: string;
  ringGirlRoundCardLabel: string;
  skipIntroHint: string;
  joystickLabel: string;
  gamepadShow: string;
  gamepadHide: string;
  specialMovesList: Array<{ key: string; name: string; desc: string }>;
  syncStatus: {
    savedLocalAndServer: string;
    savedLocalOnly: string;
    dailyClaimedMsg: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, UiTranslations> = {
  ru: {
    subtitle: 'Свет против Тьмы',
    arenaKicker: 'Кибер-Ринг Фелис-Прайм · Эволюция Прототипа',
    soundOn: 'Звук вкл',
    soundOff: 'Звук выкл',
    trackWord: 'Трек',
    nicknameLabel: 'Ник игрока',
    nicknamePlaceholder: 'Введите ваш ник',
    saveNow: 'Сохранить',
    savedListTitle: 'Сохранённые бойцы',
    loadSave: 'Загрузить',
    continueGame: 'Продолжить',
    noSavesYet: 'Пока нет сохранённых профилей',
    winsLabel: 'Побед',
    dollarsLabel: 'Баланс',
    levelShort: 'Ур.',
    xpLabel: 'Опыт',
    evolutionStageLabel: 'Облик',
    evolutionStages: {
      1: 'I. Рекрут',
      2: 'II. Хищник Mk I',
      3: 'III. Кибер-Зверь Mk II',
      4: 'IV. Альфа-Прайд Mk III',
      5: 'V. Прототип Омега',
    },
    dailyBonusBtn: 'Бонус дня',
    dailyClaimed: 'Получено сегодня',
    dailyStreak: 'Серия дней',
    modeRing: 'Ринг (Бой)',
    modeStoryGame: 'Сюжетная игра',
    storySoonBadge: 'В разработке · Скоро',
    storyTeaserTitle: 'Сюжетная кампания: Война за Ядро Фелис-Прайм',
    storyTeaserDesc:
      'Полноценная 10-главная сюжетная кампания с катсценами, боссами реактора, диалогами и постепенным открытием приёмов Прототипа готовится к выходу. Сейчас вы можете оттачивать навыки, копить доллары и поднимать уровень на Ринге!',
    backToRingBtn: 'Вернуться на Ринг',
    modeStory: 'Сюжет (10 глав)',
    modeDuel: 'Ринг',
    storyCampaignTitle: 'Война за Ядро Фелис-Прайм',
    chapterWord: 'Глава',
    bossTag: 'БОСС',
    recLevelWord: 'Рек. ур.',
    chapters: {
      1: {
        title: 'Испытание Рекрута',
        enemyName: 'Разведчик Клык',
        briefing: 'Первый дозор у внешнего шлюза. Освой серию E и щит F.',
      },
      2: {
        title: 'Бастион Щитов',
        enemyName: 'Страж Эгида',
        briefing: 'Плотный блок наказывает навал — прыгай (Пробел) и бей сверху!',
      },
      3: {
        title: 'Неоновый Снайпер',
        enemyName: 'Стрелок Вольт',
        briefing: 'Приседай (Ctrl / C), чтобы плазма пролетала над головой.',
      },
      4: {
        title: 'Тень Подсечек',
        enemyName: 'Лоу-Мастер Сай',
        briefing: 'Перепрыгивай (Пробел) рубящие лоу-кики и контратакуй.',
      },
      5: {
        title: 'БОСС: Титан ИКС-5',
        enemyName: 'Корпус-Титан ИКС-5',
        briefing: '3-фазный страж центрального реактора. Готовь Ядро Q!',
      },
      6: {
        title: 'Вихрь Лезвий',
        enemyName: 'Страйкер Дзета',
        briefing: 'Быстрые уклоны врага — лови его хвостом-хлыстом (L).',
      },
      7: {
        title: 'Кибер-Ассасин «Ноль»',
        enemyName: 'Призрак Ноль',
        briefing: 'Скрытный мастер контратак и резких фланговых прорывов.',
      },
      8: {
        title: 'Джаггернаут Заставы',
        enemyName: 'Молот Прайма',
        briefing: 'Тяжёлая броня и сокрушительные апперкоты. Используй уклон V.',
      },
      9: {
        title: 'Авангард Ядра',
        enemyName: 'Серафим-Х9',
        briefing: 'Двойная плазма и воздушные прыжки. Порог перед финалом.',
      },
      10: {
        title: 'ФИНАЛ: Прайм-Альфа',
        enemyName: 'Верховный Омега',
        briefing: '3-фазный владыка Ядра Фелис-Прайм. Полная мощь Прототипа.',
      },
    },
    archetypes: {
      stalker_recruit: 'Рекрут-Сталкер',
      shield_bruiser: 'Щитовик',
      plasma_sniper: 'Плазмо-Снайпер',
      low_sweeper: 'Мастер Подсечек',
      boss_titan: 'Босс · 3 Фазы',
      agile_striker: 'Ловкий Страйкер',
      cyber_assassin: 'Кибер-Ассасин',
      armored_juggernaut: 'Джаггернаут',
      bio_vanguard: 'Био-Авангард',
      boss_omega: 'Финал · 3 Фазы',
    },
    difficultyTitle: 'Сложность на Ринге',
    difficulties: {
      easy: { label: 'Легко', desc: '$50 · Мягкий старт и промахи' },
      normal: { label: 'Нормально', desc: '$100 · Тактический рост силы' },
      hard: { label: 'Хард', desc: '$180 · Уклоны, комбо и прессинг' },
    },
    aiTierPrefix: 'Ранг ИИ',
    aiBonusLabel: 'ИИ',
    aiTiers: {
      1: 'Новичок',
      2: 'Боец',
      3: 'Ветеран',
      4: 'Чемпион',
    },
    bossPhaseLabel: 'Фаза Босса',
    comboStyleTitle: 'Комбо и Эволюция Прототипа',
    evolutionTreeTitle: 'Эволюция и навыки (Prototype)',
    skillsTab: 'Навыки и Мутации (12)',
    combosTab: 'Комбо Mk I–III (13)',
    comboAuto: 'Рандом-серия',
    comboAutoDesc: 'Умное чередование рук и ног: бокс, кикбоксинг, вертушки и муай-тай по E / U / O',
    rankLabel: 'Ранг',
    upgradeToRank: 'Эволюция до Mk',
    maxRankBadge: 'МАКС Mk III',
    requiresLevel: 'Нужен Ур.',
    combos: {
      one_two: { name: '1–2 Двойка', desc: 'Быстрый джеб (High) + кросс (Mid)' },
      jab_cross_hook: { name: '1–2–3 Тройка', desc: 'Джеб → кросс → боковой хук (High)' },
      low_kick_combo: { name: 'Джеб–Лоу-кик–Кросс', desc: 'Чередование: левый джеб → рубящий лоу-кик (Low) → мощный кросс' },
      teep_cross_hook: { name: 'Тип–Кросс–Хук', desc: 'Фронтальный стоп-тип ногой → кросс рукой → боковой хук' },
      muay_thai_elbows: { name: 'Локти Муай-Тай', desc: 'Тройная рубка: горизонтальный + режущий диагональный локоть' },
      uppercut_hook: { name: '1–6–3 Апперкот', desc: 'Джеб → апперкот (Mid) → левый хук' },
      muay_thai_knee: { name: 'Клинч–Колено', desc: 'Тайский захват шеи (плам) + пробивной удар коленом в корпус' },
      slip_counter: { name: 'Уклон–2–3', desc: 'Смещение с линии атаки → контр-двойка' },
      double_roundhouse: { name: 'Дабл Раундхаус', desc: 'Лоу-кик по ноге → мгновенный высокий хай-кик той же траекторией' },
      high_kick_combo: { name: '1–Свич–Хай-кик', desc: 'Джеб → свич-кик в корпус → высокий хай-кик в голову (High)' },
      switch_kick_cross: { name: 'Свич-кик–Кросс–Лоу', desc: 'Чередование ног и рук: передний свич-кик → кросс → рубящий лоу-кик' },
      spin_back_kick_combo: { name: 'Хук–Кросс–Вертушка', desc: 'Боковой хук → кросс → сокрушительный удар ногой с разворота (360°)' },
      question_mark_combo: { name: 'Лоу–Хук–Вопросик', desc: 'Низкий финт ногой → хук рукой → обманный высокий кик сверху (Overhead)' },
    },
    strikes: {
      jab: 'Джеб',
      cross: 'Кросс',
      lead_hook: 'Лев. Хук',
      rear_hook: 'Прав. Хук',
      uppercut: 'Апперкот',
      body_hook: 'По печени',
      slip_counter_cross: 'Контр-кросс',
      overhand: 'Оверхенд',
      spinning_backfist: 'Бэкфист 360°',
      low_kick: 'Лоу-кик',
      body_kick: 'Мидл-кик',
      high_kick: 'Хай-кик',
      switch_kick: 'Свич-кик',
      teep: 'Стоп-Тип',
      side_kick: 'Сайд-кик',
      spin_back_kick: 'Вертушка 360°',
      question_mark_kick: 'Вопросик',
      horiz_elbow: 'Гориз. Локоть',
      diag_elbow: 'Реж. Локоть',
      spin_elbow: 'Локоть 360°',
      driving_knee: 'Колено',
      flying_knee: 'Лет. Колено',
    },
    skills: {
      air_drop_strike: { name: 'Воздушный удар', desc: 'В прыжке [Пробел→E/L]: удар сверху, пробивает присевший блок', category: 'Вертикаль' },
      crouch_low_sweep: { name: 'Подсечка из приседа', desc: 'В приседе [Ctrl/C→E]: молниеносный удар по ногам', category: 'Вертикаль' },
      low_duck_roll: { name: 'Низкий перекат', desc: '[Ctrl/C + Shift]: длинный уклон с широким окном неуязвимости', category: 'Вертикаль' },
      rising_uppercut: { name: 'Апперкот подъёма', desc: 'Из приседа [Ctrl/C→L]: тяжёлый удар снизу вверх', category: 'Вертикаль' },
      iron_chassis: { name: 'Титановый каркас', desc: '+25 к максимальному HP бойца', category: 'Броня' },
      twin_plasma_bolt: { name: 'Двойная плазма Mk II', desc: 'Сдвоенный залп [K] даже в обычной форме Робота', category: 'Атака' },
      claw_tempering: { name: 'Закалка когтей', desc: '+12% к базовому урону всех атак', category: 'Атака' },
      whip_shockwave: { name: 'Резонанс хвоста', desc: '+28% дальность и урон хвоста-хлыста [L]', category: 'Атака' },
      core_siphon: { name: 'Сифон Ядра', desc: '+35% скорость накопления Ядра Инстинкта [Q]', category: 'Броня' },
      meteor_slam: { name: 'Метеор-приземление', desc: 'В воздухе [Пробел→Ctrl/C]: ударная волна при падении', category: 'Вертикаль' },
      reactive_shield: { name: 'Рефлекс-щит [F]', desc: 'Блок [F] отражает 20% урона обратно во врага', category: 'Броня' },
      omega_plating: { name: 'Омега-броня Прототипа', desc: '+35 Max HP и +4 сек длительности Овердрайва [Q]', category: 'Броня' },
    },
    fighters: {
      lumen: {
        name: 'Люмен',
        title: 'Белый Тигр',
        pride: 'Белый Прайд',
        tagline: 'Кибер-боец света. Титановая броня, ледяные когти и плазменный натиск.',
      },
      umbra: {
        name: 'Умбра',
        title: 'Чёрный Барс',
        pride: 'Чёрный Прайд',
        tagline: 'Боец тьмы. Вороненая графитовая броня, алые когти и сокрушительная мощь.',
      },
    },
    forms: {
      robot: { label: 'Робот', bonus: 'Баланс и броня' },
      beast: { label: 'Зверь', bonus: '+35% скорость и ближний бой' },
      hybrid: { label: 'Гибрид', bonus: 'Овердрайв: двойная плазма и урон' },
    },
    selectedBadge: 'Выбран боец',
    selectBadge: 'Выбрать',
    playBtn: 'В Бой на Ринге',
    playStoryBtn: 'Начать Главу',
    controlsLegend:
      'WASD / Стик — шаг · Space — Прыжок · Ctrl/C — Присед · F — Щит · V — Уклон · E — Удар · U — Лоу/Тип · I — Локоть/Колено · O — Рандом · L — Хвост · K — Плазма · Q — Ядро',
    playerTag: 'Игрок',
    aiTag: 'ИИ',
    roundWord: 'Раунд',
    formWord: 'Форма',
    coreReadyHint: 'Ядро готово [Q]',
    comboSeries: 'Серия ударов',
    showPanel: 'Показать геймпад',
    hidePanel: 'Скрыть геймпад',
    dashBtn: 'Рывок [Shift]',
    meleeBtn: 'Удар [E]',
    plasmaBtn: 'Плазма [K]',
    whipBtn: 'Кик + Клинч [L]',
    blockBtn: 'Щит [F]',
    jumpBtn: 'Прыжок [Пробел]',
    crouchBtn: 'Присед [Ctrl / C]',
    slipBtn: 'Уклон [V / C+⇧]',
    autoAttackBtn: 'Авто-комбо [E]',
    switchForm: 'Сменить',
    coreWord: 'Ядро',
    pauseTitle: 'Пауза',
    resumeBtn: 'Продолжить бой',
    restartBtn: 'Начать заново',
    menuEscBtn: 'В меню [Esc]',
    matchSummaryTitle: 'Итог боя на Фелис-Прайм',
    victoryTitle: 'Победа!',
    defeatTitle: 'Поражение',
    winnerLabel: 'Победитель',
    rewardEarned: 'Награда за бой',
    xpEarnedLabel: 'Получено опыта',
    levelUpNotice: 'НОВЫЙ УРОВЕНЬ!',
    autoSavedToast: 'Автосохранение выполнено',
    statDamage: 'Урон',
    statMaxCombo: 'Макс. комбо',
    statTransforms: 'Трансформации',
    statBlocks: 'Щит / Блок',
    rematchBtn: 'Реванш',
    nextChapterBtn: 'Следующая глава',
    nextFightBtn: 'Следующий бой',
    nextRivalLabel: 'Следующий соперник',
    quickUpgradeBtn: 'Быстрая прокачка',
    hideUpgradeBtn: 'Скрыть прокачку',
    watchTrailerBtn: 'Трейлер ивента',
    skipTrailerBtn: 'Пропустить [Space / Esc]',
    trailerActs: {
      1: {
        kicker: 'НОЧЬ БОЛЬШОГО ТУРНИРА · ПРЯМОЙ ЭФИР',
        title: 'АРЕНА ФЕЛИС-ПРАЙМ',
        sub: 'Главное спортивное событие мегаполиса собирает тысячи болельщиков',
      },
      2: {
        kicker: 'ЦЕНТРАЛЬНАЯ ПЛОЩАДЬ · ВСЕ БИЛЕТЫ ПРОДАНЫ',
        title: 'ОЧЕРЕДИ, КОРТЕЖИ И ОХРАНА',
        sub: 'VIP-кортежи прибывают к входу — зрители проходят контроль билетов',
      },
      3: {
        kicker: 'ТИТУЛЬНЫЙ МЕЙН-ИВЕНТ ГОРОДА',
        title: 'ЛЮМЕН ПРОТИВ УМБРЫ',
        sub: 'Свет Белого Прайда против Тьмы Чёрного Барса — вход в святая святых',
      },
      4: {
        kicker: 'ДОБРО ПОЖАЛОВАТЬ НА РИНГ',
        title: 'ШОУ НАЧИНАЕТСЯ',
        sub: 'Трибуны замерли в ожидании первого гонга',
      },
    },
    webglTitle: 'Восстановление 3D-графики',
    webglDesc: 'Контекст WebGL был временно приостановлен. Перезапустите арену.',
    webglReload: 'Обновить арену',
    aiMoods: {
      stalk: 'Выцеливает',
      attack: 'В атаке',
      evade: 'Уклон',
      intimidated: 'Отступает',
    },
    banners: {
      roundPrefix: 'РАУНД',
      readySub: 'ПРИГОТОВИТЬСЯ К БОЮ',
      fight: 'В БОЙ!',
      fightSub: 'ПРЫЖОК [SPACE] · ПРИСЕД [CTRL/C] · ЩИТ [F] · U/I/O — КИКИ И МУАЙ-ТАЙ',
      knockout: 'НОКАУТ!',
      takesRound: 'ЗАБИРАЕТ РАУНД',
      timeOver: 'ВРЕМЯ ВЫШЛО',
      hpWin: 'ПОБЕДА ПО ЗДОРОВЬЮ:',
      counter: 'КОНТРАТАКА!',
      counterSub: 'ХВОСТ-ХЛЫСТ ПРЕРВАЛ АТАКУ',
      formPrefix: 'ФОРМА:',
      coreActivated: 'ЯДРО ИНСТИНКТА АКТИВИРОВАНО',
      newComboUnlocked: 'ОТКРЫТО НОВОЕ КОМБО!',
      bossPhase2: 'БОСС: ФАЗА 2 — ЯРОСТЬ!',
      bossPhase3: 'БОСС: ФАЗА 3 — РЕЗОНАНС ЯДРА!',
      overheadBreak: 'УДАР СВЕРХУ ПРОБИЛ ПРИСЕД!',
      ducked: 'ПОДНЫР ПОД АТАКОЙ!',
      guardBreak: 'СТОЙКА СЛОМЛЕНА!',
      legStagger: 'ПОДСЕЧКА! ШАГ СБИТ',
      clinchKnee: 'МУАЙ-ТАЙ КЛИНЧ!',
      clinchKneeSub: 'ЗАХВАТ ЗА ГОЛОВУ И КОЛЕНО В ЧЕЛЮСТЬ',
      clinchEscape: 'СОПРОТИВЛЕНИЕ!',
      clinchEscapeSub: 'ПРОТИВНИК ВЫРВАЛСЯ ИЗ ЗАХВАТА',
    },
    buyBtn: 'Открыть',
    ownedBadge: 'Открыто',
    needMoreDollars: 'Не хватает $',
    comboPurchasedMsg: 'Приём улучшен:',
    skillPurchasedMsg: 'Навык освоен:',
    comboLockedToast: 'Откройте в меню эволюции или по Tab',
    storyAuditBtn: 'Франшиза и Эволюция (MD)',
    storyAuditTitle: 'Библиотека Франшизы CYBER CATS',
    storyAuditSubtitle:
      'Паспорт мира, 12 героев с именами эволюции (Ур. 1→4) и альт-формами, сага глав, визуальный рост и трейлеры',
    docTabs: {
      franchise: 'Паспорт и Фракции',
      heroes: '12 Героев и Эволюции',
      saga: 'Ринг и Сага (Книги I–IV)',
      ring_rules: 'Ринг, Зрители и Правила',
      evolution: 'Облик каждые 10 ур.',
      strikes_combos: 'Таблица Ударов и Миксов',
      trailers: 'Трейлеры (2 × 30 сек)',
      audit: 'Аудит 9 ролей',
    },
    moveGuideBtn: 'Приёмы [Tab]',
    moveGuideTitle: 'Полный список атак, эволюций и клавиш',
    moveGuideSubtitle:
      'Space — прыжок, Ctrl / C — присед, F — щит, V — уклон, E — комбо, U — лоу-кик/тип, I — локоть/колено, O — рандом-серия муай-тай!',
    moveGuideCombosSection: 'Комбинации ударов [1–0, Z/X/B] · ранги Mk I → Mk III',
    moveGuideSpecialsSection: 'Акробатика, защита и особые приёмы',
    moveGuideClose: 'Закрыть [Tab / Esc]',
    circleStrike: 'Удар',
    circleKick: 'Кик/Клинч',
    circlePlasma: 'Плазма',
    circleSlip: 'Уклон',
    circleGuard: 'Щит',
    circleJump: 'Прыжок',
    circleCrouch: 'Присед',
    circleCore: 'Ядро',
    circleDash: 'Рывок',
    circleLowKick: 'Ноги/Кик',
    circleMuayThai: 'Лок./Кол.',
    circleRandomChain: 'Рандом',
    lowKickBtn: 'Серия ног: Свич / Вертушка / Лоу [U]',
    muayThaiBtn: 'Локоть / Колено [I]',
    randomChainBtn: 'Рандом-серия [O]',
    postureLabel: 'Стойка',
    guardBrokenTag: 'СТОЙКА СЛОМЛЕНА',
    legStaggerTag: 'ХРОМОТА',
    evadeLabel: 'Уворот',
    regenActiveLabel: 'Реген +HP',
    evadePausedLabel: 'Пауза (щит)',
    ringGirlRoundCardLabel: 'Ринг-гёрл · Табличка раунда',
    skipIntroHint: 'Enter / Пробел — пропустить выход',
    joystickLabel: 'Движение',
    gamepadShow: 'Кнопки',
    gamepadHide: 'Скрыть',
    specialMovesList: [
      { key: 'Space / Прыжок', name: 'Прыжок вверх', desc: 'Перепрыгивает лоу-кики и подсечки; в воздухе E бьёт сверху (Overhead)' },
      { key: 'Ctrl / C', name: 'Приседание (Duck)', desc: 'Подныривание под высокие хуки и плазму; с E — низкая подсечка' },
      { key: 'F / Щит', name: 'Щит / Блок', desc: 'Гасит 80% урона, ставит таймер регенерации на паузу и тратит Стойку' },
      { key: 'V / C+Shift', name: 'Боксёрский уклон', desc: 'Уворот с линии атаки; каждый чистый уклон ускоряет 7-сек. реген HP!' },
      { key: '7 сек Уворота', name: 'Плавный реген HP', desc: '7 сек без чистых ударов (ускоряется уклонами) запускают +3.2 HP/сек обоим бойцам' },
      { key: 'U / Лоу-Тип', name: 'Лоу-кик / Стоп-тип', desc: 'Мгновенный рубящий лоу-кик или тип в корпус — сбивает скорость шага врага' },
      { key: 'I / Локоть-Кол.', name: 'Локти и Колено Муай-Тай', desc: 'Ближние режущие локти или клинч-колено: резко сбивают блок и стойку' },
      { key: 'O / Рандом', name: 'Рандом-серия (Бокс+Тай)', desc: 'Выдаёт случайную не повторяющуюся серию из бокса, кикбоксинга и муай-тай' },
      { key: 'E / Удар', name: 'Удар / Комбо по стойке', desc: 'Выполняет выбранное комбо или умное чередование по вашей дистанции' },
      { key: 'K / Плазма', name: 'Плазменный выстрел', desc: 'Дальний выстрел (в Гибриде или с навыком Mk II — двойной залп)' },
      { key: 'L / Кик + Клинч', name: 'Кик → Захват головы и Колено', desc: 'Обычный удар ногой; при попадании хватает врага за голову на колено Муай-Тай (1-й раз в раунде 100%, далее — сопротивление врага)' },
      { key: 'Q / Ядро', name: 'Ядро Инстинкта', desc: 'При 100%: трансформация Зверь / Гибрид с усилением скорости и урона' },
    ],
    syncStatus: {
      savedLocalAndServer: 'Сохранено локально и на сервере',
      savedLocalOnly: 'Сохранено локально в браузере',
      dailyClaimedMsg: 'Ежедневный бонус начислен:',
    },
  },
  en: {
    subtitle: 'Light vs Dark',
    arenaKicker: 'Felis-Prime Cyber Ring · Prototype Evolution',
    soundOn: 'Sound On',
    soundOff: 'Muted',
    trackWord: 'Track',
    nicknameLabel: 'Player Nickname',
    nicknamePlaceholder: 'Enter nickname',
    saveNow: 'Save',
    savedListTitle: 'Saved Profiles',
    loadSave: 'Load',
    continueGame: 'Continue',
    noSavesYet: 'No saved profiles yet',
    winsLabel: 'Wins',
    dollarsLabel: 'Cash',
    levelShort: 'Lv.',
    xpLabel: 'XP',
    evolutionStageLabel: 'Form Tier',
    evolutionStages: {
      1: 'I. Recruit',
      2: 'II. Predator Mk I',
      3: 'III. Cyber-Beast Mk II',
      4: 'IV. Alpha Pride Mk III',
      5: 'V. Omega Prototype',
    },
    dailyBonusBtn: 'Daily Bonus',
    dailyClaimed: 'Claimed Today',
    dailyStreak: 'Streak',
    modeRing: 'Ring Arena',
    modeStoryGame: 'Story Mode',
    storySoonBadge: 'Coming Soon',
    storyTeaserTitle: 'Story Campaign: War for Felis-Prime',
    storyTeaserDesc:
      'A full 10-chapter narrative campaign with reactor bosses, cutscenes, and progressive Prototype unlocks is in development. Train your skills, earn dollars, and evolve your fighter in the Ring right now!',
    backToRingBtn: 'Back to Ring Arena',
    modeStory: 'Story (10 Ch.)',
    modeDuel: 'Ring',
    storyCampaignTitle: 'War for the Felis-Prime Core',
    chapterWord: 'Ch.',
    bossTag: 'BOSS',
    recLevelWord: 'Rec. Lv.',
    chapters: {
      1: { title: 'Recruit Trial', enemyName: 'Scout Fang', briefing: 'Outer gate patrol. Master E combos & F guard.' },
      2: { title: 'Bastion Guard', enemyName: 'Warden Aegis', briefing: 'Heavy turtle guard — Jump (Space) + Strike breaks low/guard!' },
      3: { title: 'Neon Marksman', enemyName: 'Sniper Volt', briefing: 'Hold Crouch (Ctrl / C) to duck under chest-high plasma.' },
      4: { title: 'Sweep Shadow', enemyName: 'Low-Master Sai', briefing: 'Jump (Space) cleanly over low sweeps and counter!' },
      5: { title: 'BOSS: Titan X-5', enemyName: 'Core Titan X-5', briefing: '3-phase reactor guardian. Save Instinct Core Q!' },
      6: { title: 'Blade Vortex', enemyName: 'Striker Zeta', briefing: 'Evasive brawler — intercept mid-swing with Tail L.' },
      7: { title: 'Cyber Assassin Zero', enemyName: 'Phantom Zero', briefing: 'High-speed counter specialist with slip chains.' },
      8: { title: 'Gate Juggernaut', enemyName: 'Prime Hammer', briefing: 'Massive armor & uppercuts. Use V slip wisely.' },
      9: { title: 'Core Vanguard', enemyName: 'Seraphim-X9', briefing: 'Twin plasma & aerial hops. Final gate guardian.' },
      10: { title: 'FINALE: Prime Alpha', enemyName: 'Supreme Omega', briefing: '3-phase sovereign of Felis-Prime. Peak Prototype test.' },
    },
    archetypes: {
      stalker_recruit: 'Stalker Recruit',
      shield_bruiser: 'Shield Bruiser',
      plasma_sniper: 'Plasma Sniper',
      low_sweeper: 'Sweep Specialist',
      boss_titan: 'Boss · 3 Phases',
      agile_striker: 'Agile Striker',
      cyber_assassin: 'Cyber Assassin',
      armored_juggernaut: 'Juggernaut',
      bio_vanguard: 'Bio Vanguard',
      boss_omega: 'Finale · 3 Phases',
    },
    difficultyTitle: 'Ring Difficulty',
    difficulties: {
      easy: { label: 'Easy', desc: '$50 · Gentle pace & openings' },
      normal: { label: 'Normal', desc: '$100 · Fair tactical growth' },
      hard: { label: 'Hard', desc: '$180 · Slips, combos & pressure' },
    },
    aiTierPrefix: 'AI Rank',
    aiBonusLabel: 'AI',
    aiTiers: { 1: 'Rookie', 2: 'Fighter', 3: 'Veteran', 4: 'Champion' },
    bossPhaseLabel: 'Boss Phase',
    comboStyleTitle: 'Combos & Prototype Evolution',
    evolutionTreeTitle: 'Evolution & Skills (Prototype)',
    skillsTab: 'Skills & Mutations (12)',
    combosTab: 'Combos Mk I–III (13)',
    comboAuto: 'Random Series',
    comboAutoDesc: 'Smart hand-to-kick alternation across Boxing, Spinning Kicks & Muay Thai on E / U / O',
    rankLabel: 'Rank',
    upgradeToRank: 'Evolve to Mk',
    maxRankBadge: 'MAX Mk III',
    requiresLevel: 'Req. Lv.',
    combos: {
      one_two: { name: '1–2 Jab-Cross', desc: 'Snappy high jab + mid cross' },
      jab_cross_hook: { name: '1–2–3 Triple', desc: 'Jab → cross → lead hook' },
      low_kick_combo: { name: 'Jab–Low Kick–Cross', desc: 'Hand-leg alternation: jab → chopping low kick → cross' },
      teep_cross_hook: { name: 'Teep–Cross–Hook', desc: 'Front push kick (teep) → cross → lead hook' },
      muay_thai_elbows: { name: 'Muay Thai Elbows', desc: '3-hit slicing horizontal & diagonal elbow barrage' },
      uppercut_hook: { name: '1–6–3 Uppercut', desc: 'Jab → rear uppercut → lead hook' },
      muay_thai_knee: { name: 'Clinch–Knee', desc: 'Thai plum collar tie + driving mid knee strike' },
      slip_counter: { name: 'Slip–2–3 Counter', desc: 'Head slip off center → counter 2–3' },
      double_roundhouse: { name: 'Double Roundhouse', desc: 'Low leg kick → instant high roundhouse kick' },
      high_kick_combo: { name: '1–Switch–High Kick', desc: 'Jab → switch body kick → head high kick' },
      switch_kick_cross: { name: 'Switch Kick–Cross–Low', desc: 'Kick-hand-kick rhythm: switch body kick → cross → low kick' },
      spin_back_kick_combo: { name: 'Hook–Cross–Spin Kick', desc: 'Lead hook → cross → 360° spinning back kick' },
      question_mark_combo: { name: 'Low–Hook–Question Kick', desc: 'Low kick feint → lead hook → arcing question-mark high kick' },
    },
    strikes: {
      jab: 'Jab',
      cross: 'Cross',
      lead_hook: 'Lead Hook',
      rear_hook: 'Rear Hook',
      uppercut: 'Uppercut',
      body_hook: 'Liver Hook',
      slip_counter_cross: 'Slip Cross',
      overhand: 'Overhand',
      spinning_backfist: 'Backfist 360°',
      low_kick: 'Low Kick',
      body_kick: 'Body Kick',
      high_kick: 'High Kick',
      switch_kick: 'Switch Kick',
      teep: 'Teep',
      side_kick: 'Side Kick',
      spin_back_kick: 'Spin Kick 360°',
      question_mark_kick: 'Q-Mark Kick',
      horiz_elbow: 'Horiz Elbow',
      diag_elbow: 'Diag Elbow',
      spin_elbow: 'Spin Elbow 360°',
      driving_knee: 'Knee',
      flying_knee: 'Flying Knee',
    },
    skills: {
      air_drop_strike: { name: 'Air Drop Strike', desc: 'Mid-air [Space→E/L]: overhead slam crushes crouch guard', category: 'Vertical' },
      crouch_low_sweep: { name: 'Crouch Low Sweep', desc: 'While crouched [Ctrl/C→E]: fast leg sweep', category: 'Vertical' },
      low_duck_roll: { name: 'Low Duck-Roll', desc: '[Ctrl/C + Shift]: low evasive roll with wide i-frames', category: 'Vertical' },
      rising_uppercut: { name: 'Rising Uppercut', desc: 'From crouch [Ctrl/C→L]: heavy anti-air launcher', category: 'Vertical' },
      iron_chassis: { name: 'Titanium Chassis', desc: '+25 Max HP permanent reinforcement', category: 'Armor' },
      twin_plasma_bolt: { name: 'Twin Plasma Mk II', desc: 'Fires staggered twin shot [K] even in Robot form', category: 'Offense' },
      claw_tempering: { name: 'Claw Tempering', desc: '+12% base melee & weapon damage', category: 'Offense' },
      whip_shockwave: { name: 'Tail Resonance', desc: '+28% Tail Whip range and counter power [L]', category: 'Offense' },
      core_siphon: { name: 'Core Siphon', desc: '+35% faster Instinct Core charge [Q]', category: 'Armor' },
      meteor_slam: { name: 'Meteor Slam', desc: 'Mid-air [Space→Ctrl/C]: diving impact shockwave', category: 'Vertical' },
      reactive_shield: { name: 'Reactive Shield [F]', desc: 'Blocking with [F] reflects 20% shock damage', category: 'Armor' },
      omega_plating: { name: 'Omega Prototype Plating', desc: '+35 Max HP & +4s Instinct Overdrive duration', category: 'Armor' },
    },
    fighters: {
      lumen: { name: 'Lumen', title: 'White Tiger', pride: 'White Pride', tagline: 'Light cyber fighter. Titanium armor, ice claws, and plasma strike.' },
      umbra: { name: 'Umbra', title: 'Black Leopard', pride: 'Black Pride', tagline: 'Shadow brawler. Gunmetal graphite armor, crimson claws, and raw power.' },
    },
    forms: {
      robot: { label: 'Robot', bonus: 'Balanced armor' },
      beast: { label: 'Beast', bonus: '+35% speed & melee power' },
      hybrid: { label: 'Hybrid', bonus: 'Overdrive: dual plasma & damage' },
    },
    selectedBadge: 'Selected',
    selectBadge: 'Select',
    playBtn: 'Fight in the Ring',
    playStoryBtn: 'Launch Chapter',
    controlsLegend:
      'WASD / Stick — Move · Space — Jump · Ctrl/C — Crouch · F — Shield · V — Slip · E — Strike · U — Low/Teep · I — Elbow/Knee · O — Random · L — Tail · K — Plasma · Q — Core',
    playerTag: 'Player',
    aiTag: 'AI',
    roundWord: 'Round',
    formWord: 'Form',
    coreReadyHint: 'Core Ready [Q]',
    comboSeries: 'Combo Hit',
    showPanel: 'Show Gamepad',
    hidePanel: 'Hide Gamepad',
    dashBtn: 'Dash [Shift]',
    meleeBtn: 'Strike [E]',
    plasmaBtn: 'Plasma [K]',
    whipBtn: 'Kick + Clinch [L]',
    blockBtn: 'Shield [F]',
    jumpBtn: 'Jump [Space]',
    crouchBtn: 'Crouch [Ctrl / C]',
    slipBtn: 'Slip [V / C+⇧]',
    autoAttackBtn: 'Auto Combo [E]',
    switchForm: 'Switch',
    coreWord: 'Core',
    pauseTitle: 'Paused',
    resumeBtn: 'Resume Fight',
    restartBtn: 'Restart Match',
    menuEscBtn: 'Menu [Esc]',
    matchSummaryTitle: 'Felis-Prime Match Results',
    victoryTitle: 'Victory!',
    defeatTitle: 'Defeat',
    winnerLabel: 'Winner',
    rewardEarned: 'Match Payout',
    xpEarnedLabel: 'XP Earned',
    levelUpNotice: 'LEVEL UP!',
    autoSavedToast: 'Auto-saved profile',
    statDamage: 'Damage',
    statMaxCombo: 'Max Combo',
    statTransforms: 'Transforms',
    statBlocks: 'Blocks',
    rematchBtn: 'Rematch',
    nextChapterBtn: 'Next Chapter',
    nextFightBtn: 'Next Bout',
    nextRivalLabel: 'Next Challenger',
    quickUpgradeBtn: 'Quick Upgrade',
    hideUpgradeBtn: 'Hide Upgrades',
    watchTrailerBtn: 'Event Trailer',
    skipTrailerBtn: 'Skip [Space / Esc]',
    trailerActs: {
      1: {
        kicker: 'CHAMPIONSHIP FIGHT NIGHT · LIVE CITYWIDE',
        title: 'FELIS PRIME ARENA',
        sub: 'The skyline lights up for the biggest martial-arts spectacle in the city',
      },
      2: {
        kicker: 'MAIN PLAZA · SOLD-OUT ARENA',
        title: 'CARS, TICKET LINES & SECURITY',
        sub: 'Fans queue past the ticket kiosks and bouncers as arrivals pull up to the curb',
      },
      3: {
        kicker: 'THE CITY MAIN EVENT',
        title: 'LUMEN VS UMBRA',
        sub: 'White Pride precision collides with Black Leopard fury inside the grand hall',
      },
      4: {
        kicker: 'WELCOME TO THE RING',
        title: 'IT IS FIGHT TIME',
        sub: 'Packed stands, roaring fans, and the spotlight on center canvas',
      },
    },
    webglTitle: 'Restoring 3D Graphics',
    webglDesc: 'WebGL context was temporarily suspended. Reload the arena.',
    webglReload: 'Reload Arena',
    aiMoods: { stalk: 'Aiming', attack: 'Attacking', evade: 'Evading', intimidated: 'Retreating' },
    banners: {
      roundPrefix: 'ROUND',
      readySub: 'GET READY TO BOX',
      fight: 'FIGHT!',
      fightSub: 'JUMP [SPACE] · CROUCH [CTRL/C] · SHIELD [F] · U/I/O — KICK & MUAY THAI',
      knockout: 'KNOCKOUT!',
      takesRound: 'TAKES THE ROUND',
      timeOver: 'TIME OVER',
      hpWin: 'DECISION WIN:',
      counter: 'COUNTER!',
      counterSub: 'TAIL WHIP INTERCEPTED',
      formPrefix: 'FORM:',
      coreActivated: 'INSTINCT CORE ACTIVATED',
      newComboUnlocked: 'NEW COMBO UNLOCKED!',
      bossPhase2: 'BOSS PHASE 2 — ENRAGED!',
      bossPhase3: 'BOSS PHASE 3 — CORE OVERDRIVE!',
      overheadBreak: 'OVERHEAD GUARD CRUSH!',
      ducked: 'CLEAN DUCK!',
      guardBreak: 'GUARD BROKEN!',
      legStagger: 'LOW KICK STAGGER!',
      clinchKnee: 'MUAY THAI CLINCH!',
      clinchKneeSub: 'HEAD GRAB INTO KNEE STRIKE',
      clinchEscape: 'RESISTED!',
      clinchEscapeSub: 'OPPONENT BROKE THE CLINCH',
    },
    buyBtn: 'Unlock',
    ownedBadge: 'Owned',
    needMoreDollars: 'Not enough $',
    comboPurchasedMsg: 'Evolved:',
    skillPurchasedMsg: 'Mutation Unlocked:',
    comboLockedToast: 'Unlock in Menu Evolution Tree or [Tab]',
    storyAuditBtn: 'Franchise & Lore (MD)',
    storyAuditTitle: 'CYBER CATS Franchise & Evolution Bible',
    storyAuditSubtitle:
      'World passport, 6 clans, 12 Cyber Cats with 4-tier evolution names & alt-forms, Ring & Saga rules, visuals and trailers',
    docTabs: {
      franchise: 'World & Factions',
      heroes: '12 Heroes & Evolutions',
      saga: 'Ring & Story Saga',
      ring_rules: 'Ring, Crowd & Rules',
      evolution: 'Visuals (Every 10 Lv.)',
      strikes_combos: 'Strikes & Combo Mixer',
      trailers: 'Trailers (2 × 30s)',
      audit: '9-Role Audit',
    },
    moveGuideBtn: 'Moves [Tab]',
    moveGuideTitle: 'Complete Move List & Controls',
    moveGuideSubtitle: 'Space = Jump, Ctrl/C = Crouch, F = Shield, V = Slip, E = Strike, U = Low Kick/Teep, I = Elbow/Knee, O = Random Muay Thai Chain!',
    moveGuideCombosSection: 'Strike Combos [1–0, Z/X/B] · Mk I → Mk III',
    moveGuideSpecialsSection: 'Vertical Stance, Shield & Specials',
    moveGuideClose: 'Close [Tab / Esc]',
    circleStrike: 'Strike',
    circleKick: 'Kick/Clinch',
    circlePlasma: 'Plasma',
    circleSlip: 'Slip',
    circleGuard: 'Shield',
    circleJump: 'Jump',
    circleCrouch: 'Crouch',
    circleCore: 'Core',
    circleDash: 'Dash',
    circleLowKick: 'Kicks',
    circleMuayThai: 'Elb/Knee',
    circleRandomChain: 'Random',
    lowKickBtn: 'Kicks: Switch / Spin / Low [U]',
    muayThaiBtn: 'Elbow / Knee [I]',
    randomChainBtn: 'Random Series [O]',
    postureLabel: 'Posture',
    guardBrokenTag: 'GUARD BROKEN',
    legStaggerTag: 'LEG STAGGER',
    evadeLabel: 'Evade',
    regenActiveLabel: 'Regen +HP',
    evadePausedLabel: 'Paused (Guard)',
    ringGirlRoundCardLabel: 'Ring Girl · Round Card',
    skipIntroHint: 'Enter / Space to skip walkout',
    joystickLabel: 'Move',
    gamepadShow: 'Pad',
    gamepadHide: 'Hide',
    specialMovesList: [
      { key: 'Space / Jump', name: 'Jump Up', desc: 'Leaps over low kicks; mid-air E performs Overhead Drop Strike' },
      { key: 'Ctrl / C', name: 'Crouch / Duck', desc: 'Ducks under high hooks and plasma shots; tap E for low sweep' },
      { key: 'F / Shield', name: 'Peek-a-Boo Shield', desc: 'Blocks 80% damage & pauses 7s evade timer without resetting it' },
      { key: 'V / C+Shift', name: 'Boxing Slip', desc: 'Side slip or crouch roll; clean dodges accelerate the 7s HP regen meter' },
      { key: '7s Clean Evade', name: 'Smooth HP Regen', desc: '7s without clean hits (boosted by active dodges) restores +3.2 HP/s for both fighters' },
      { key: 'U / Low-Teep', name: 'Low Kick / Teep', desc: 'Chopping low kick or push teep — slows enemy footwork' },
      { key: 'I / Elb-Knee', name: 'Muay Thai Elbows & Knee', desc: 'Slicing elbows or Thai plum clinch knee with heavy posture shred' },
      { key: 'O / Random', name: 'Random Muay Thai Series', desc: 'Fires a smart non-repeating Boxing, Kickboxing or Muay Thai chain' },
      { key: 'E / Strike', name: 'Auto-Combo Chain', desc: 'Rotates unlocked combos based on current stance & distance' },
      { key: 'K / Plasma', name: 'Plasma Shot', desc: 'Ranged blast (twin shot in Hybrid or Twin Plasma Mk II)' },
      { key: 'L / Kick + Clinch', name: 'Kick → Plum Knee to Head', desc: 'Landing a kick grabs the opponent head into a Muay Thai knee (100% 1st time per round, contested afterward)' },
      { key: 'Q / Core', name: 'Instinct Core', desc: 'At 100%: transforms into Beast & Hybrid Overdrive' },
    ],
    syncStatus: {
      savedLocalAndServer: 'Saved locally & on server',
      savedLocalOnly: 'Saved locally in browser',
      dailyClaimedMsg: 'Daily bonus claimed:',
    },
  },
  zh: {
    subtitle: '光明对决黑暗',
    arenaKicker: '费利斯主星赛博擂台 · 原型进化版',
    soundOn: '开启音效',
    soundOff: '静音',
    trackWord: '音轨',
    nicknameLabel: '玩家昵称',
    nicknamePlaceholder: '输入昵称',
    saveNow: '保存',
    savedListTitle: '已保存档案',
    loadSave: '读取',
    continueGame: '继续游戏',
    noSavesYet: '暂无保存记录',
    winsLabel: '胜场',
    dollarsLabel: '资金',
    levelShort: 'Lv.',
    xpLabel: '经验',
    evolutionStageLabel: '进化形态',
    evolutionStages: {
      1: 'I. 新兵',
      2: 'II. 掠食者 Mk I',
      3: 'III. 赛博巨兽 Mk II',
      4: 'IV. 阿尔法 Mk III',
      5: 'V. 欧米茄原型体',
    },
    dailyBonusBtn: '每日奖励',
    dailyClaimed: '今日已领',
    dailyStreak: '连续天数',
    modeRing: '赛博擂台',
    modeStoryGame: '剧情模式',
    storySoonBadge: '即将推出 · 敬请期待',
    storyTeaserTitle: '剧情战役：费利斯核心之战',
    storyTeaserDesc:
      '包含十个章节、反应堆首领战与原型进化剧情的完整故事模式正在制作中。现在可以先在擂台模式升级、攒金币并磨练操作！',
    backToRingBtn: '返回赛博擂台',
    modeStory: '剧情战役 (10章)',
    modeDuel: '擂台',
    storyCampaignTitle: '费利斯核心之战',
    chapterWord: '第',
    bossTag: '首领',
    recLevelWord: '推荐等级',
    chapters: {
      1: { title: '新兵试炼', enemyName: '侦察兵利齿', briefing: '外围闸门巡逻战，熟悉 E 连招与 F 护盾。' },
      2: { title: '铁盾壁垒', enemyName: '守卫埃癸斯', briefing: '重防型敌人，使用 Space 跳跃下砸破防！' },
      3: { title: '霓虹狙击手', enemyName: '射手伏特', briefing: '按住 Ctrl 或 C 蹲伏，躲避胸口高度等离子弹！' },
      4: { title: '扫腿暗影', enemyName: '低扫大师赛', briefing: '用 Space 跳过低扫腿并空中反击。' },
      5: { title: 'BOSS：泰坦 X-5', enemyName: '核心泰坦 X-5', briefing: '三阶段反应堆首领，蓄满核心 Q 迎战！' },
      6: { title: '利刃旋风', enemyName: '疾风泽塔', briefing: '高速闪避战士，用尾鞭 L 打断其攻势。' },
      7: { title: '赛博刺客·零', enemyName: '幻影零号', briefing: '高速侧闪反击专家，小心高低位切换。' },
      8: { title: '要塞主宰', enemyName: '重锤霸主', briefing: '高血量重装与重勾拳，善用 V 闪躲周旋。' },
      9: { title: '核心先锋', enemyName: '炽天使-X9', briefing: '双发等离子与空中压制，决战前最后一关。' },
      10: { title: '终章：主星阿尔法', enemyName: '至尊欧米茄', briefing: '三阶段终极首领，检验全部原型体进化力量。' },
    },
    archetypes: {
      stalker_recruit: '新兵潜行者',
      shield_bruiser: '重盾格斗家',
      plasma_sniper: '等离子狙击手',
      low_sweeper: '低扫专家',
      boss_titan: '首领 · 三阶段',
      agile_striker: '敏捷突击手',
      cyber_assassin: '赛博刺客',
      armored_juggernaut: '重装主宰',
      bio_vanguard: '生物先锋',
      boss_omega: '终章首领 · 三阶段',
    },
    difficultyTitle: '擂台难度',
    difficulties: {
      easy: { label: '简单', desc: '$50 · 柔和开局且破绽多' },
      normal: { label: '普通', desc: '$100 · 战术成长平衡' },
      hard: { label: '困难', desc: '$180 · 高压闪避与连招' },
    },
    aiTierPrefix: 'AI 段位',
    aiBonusLabel: 'AI',
    aiTiers: { 1: '新秀', 2: '格斗家', 3: '老兵', 4: '冠军' },
    bossPhaseLabel: '首领阶段',
    comboStyleTitle: '连招与原型进化树',
    evolutionTreeTitle: '技能进化树 (Prototype)',
    skillsTab: '异能与进化 (12)',
    combosTab: '连招 Mk I–III (13)',
    comboAuto: '随机连击',
    comboAutoDesc: '按 E / U / O 智能手脚交替打出拳击、回旋踢、扫踢与泰拳连招',
    rankLabel: '阶位',
    upgradeToRank: '进化至 Mk',
    maxRankBadge: '满阶 Mk III',
    requiresLevel: '需等级',
    combos: {
      one_two: { name: '1–2 直拳组合', desc: '高位刺拳 + 中位重直拳' },
      jab_cross_hook: { name: '1–2–3 三连击', desc: '刺拳 → 直拳 → 摆拳' },
      low_kick_combo: { name: '刺拳–低扫–直拳', desc: '手脚交替：刺拳 → 低扫腿 → 后手直拳' },
      teep_cross_hook: { name: '正蹬–直拳–摆拳', desc: '泰拳正蹬控距 → 重直拳 → 摆拳' },
      muay_thai_elbows: { name: '泰拳三连肘击', desc: '横向砸肘 + 纵斜切肘高频连击' },
      uppercut_hook: { name: '1–6–3 上勾摆拳', desc: '刺拳 → 上勾拳 → 前摆拳' },
      muay_thai_knee: { name: '箍颈顶膝', desc: '泰式双箍颈抓握 + 爆发顶膝击打腹部' },
      slip_counter: { name: '闪躲–2–3 反击', desc: '头部侧闪 → 反击组合拳' },
      double_roundhouse: { name: '双段扫踢', desc: '低位扫腿 → 同侧连贯高位爆头扫踢' },
      high_kick_combo: { name: '1–换腿踢–高扫', desc: '刺拳 → 换腿中扫 → 爆头高扫腿' },
      switch_kick_cross: { name: '换腿踢–直拳–低扫', desc: '腿拳腿交替：换腿中段扫踢 → 直拳 → 低扫腿' },
      spin_back_kick_combo: { name: '摆拳–直拳–回旋踢', desc: '摆拳 → 直拳 → 360° 强力转身侧踹踢' },
      question_mark_combo: { name: '低扫–摆拳–问号踢', desc: '低扫假动作 → 摆拳 → 弧线问号高扫下砸' },
    },
    strikes: {
      jab: '刺拳',
      cross: '直拳',
      lead_hook: '前摆拳',
      rear_hook: '后摆拳',
      uppercut: '上勾拳',
      body_hook: '击肋钩拳',
      slip_counter_cross: '侧闪反击',
      overhand: '过顶重拳',
      spinning_backfist: '转身鞭拳',
      low_kick: '低扫腿',
      body_kick: '中段扫踢',
      high_kick: '高扫爆头',
      switch_kick: '换腿扫踢',
      teep: '泰拳正蹬',
      side_kick: '侧踹腿',
      spin_back_kick: '360°回旋踢',
      question_mark_kick: '问号踢',
      horiz_elbow: '平肘砸击',
      diag_elbow: '斜切肘击',
      spin_elbow: '转身肘 360°',
      driving_knee: '突进顶膝',
      flying_knee: '腾空飞膝',
    },
    skills: {
      air_drop_strike: { name: '空中下砸', desc: '空中 [Space→E/L]：头顶重击破蹲防', category: '立体机动' },
      crouch_low_sweep: { name: '蹲姿低扫', desc: '蹲伏 [Ctrl/C→E]：贴地扫腿', category: '立体机动' },
      low_duck_roll: { name: '低姿翻滚闪避', desc: '[Ctrl/C + Shift]：低身位长无敌帧翻滚', category: '立体机动' },
      rising_uppercut: { name: '升龙重勾', desc: '蹲起 [Ctrl/C→L]：强力对空上勾拳', category: '立体机动' },
      iron_chassis: { name: '钛金骨架', desc: '永久提升 +25 最大生命值', category: '装甲' },
      twin_plasma_bolt: { name: '双联等离子 Mk II', desc: '机甲态即可发射双发等离子 [K]', category: '攻击' },
      claw_tempering: { name: '利爪淬火', desc: '全部近战基础伤害永久 +12%', category: '攻击' },
      whip_shockwave: { name: '尾鞭共振', desc: '尾鞭 [L] 攻击距离与伤害 +28%', category: '攻击' },
      core_siphon: { name: '核心虹吸', desc: '本能核心 [Q] 充能速度 +35%', category: '装甲' },
      meteor_slam: { name: '流星坠击', desc: '空中 [Space→Ctrl/C]：高速俯冲震荡波', category: '立体机动' },
      reactive_shield: { name: '反伤护盾 [F]', desc: '持盾格挡反弹 20% 震荡伤害', category: '装甲' },
      omega_plating: { name: '欧米茄原型装甲', desc: '+35 最大生命值且超载延长 +4 秒', category: '装甲' },
    },
    fighters: {
      lumen: { name: '流明', title: '白虎战神', pride: '白狮军团', tagline: '光明赛博格斗士。钛金装甲、寒冰利爪与等离子冲击。' },
      umbra: { name: '暗影', title: '黑豹霸主', pride: '黑豹军团', tagline: '暗夜狂战士。枪灰重甲、绯红利爪与毁灭重拳。' },
    },
    forms: {
      robot: { label: '机甲态', bonus: '攻防均衡' },
      beast: { label: '野兽态', bonus: '+35% 速度与近战伤害' },
      hybrid: { label: '融合态', bonus: '超载：双发等离子与爆发伤害' },
    },
    selectedBadge: '已选择',
    selectBadge: '选择',
    playBtn: '开始擂台决斗',
    playStoryBtn: '进入章节',
    controlsLegend:
      'WASD / 摇杆 — 移动 · Space — 跳跃 · Ctrl/C — 下蹲 · F — 护盾 · V — 闪躲 · E — 出拳 · U — 低扫/正蹬 · I — 肘膝 · O — 随机连招 · L — 尾鞭 · K — 等离子 · Q — 核心',
    playerTag: '玩家',
    aiTag: '电脑',
    roundWord: '回合',
    formWord: '形态',
    coreReadyHint: '核心就绪 [Q]',
    comboSeries: '连击',
    showPanel: '显示手柄',
    hidePanel: '隐藏手柄',
    dashBtn: '冲刺 [Shift]',
    meleeBtn: '出拳 [E]',
    plasmaBtn: '等离子 [K]',
    whipBtn: '踢击+箍颈 [L]',
    blockBtn: '护盾 [F]',
    jumpBtn: '跳跃 [Space]',
    crouchBtn: '下蹲 [Ctrl / C]',
    slipBtn: '闪躲 [V / C+⇧]',
    autoAttackBtn: '自动连招 [E]',
    switchForm: '切换',
    coreWord: '核心',
    pauseTitle: '游戏暂停',
    resumeBtn: '继续战斗',
    restartBtn: '重新开始',
    menuEscBtn: '返回菜单 [Esc]',
    matchSummaryTitle: '费利斯主星决斗战报',
    victoryTitle: '胜利！',
    defeatTitle: '惜败',
    winnerLabel: '胜者',
    rewardEarned: '本场奖金',
    xpEarnedLabel: '获得经验',
    levelUpNotice: '等级提升！',
    autoSavedToast: '已自动保存档案',
    statDamage: '总伤害',
    statMaxCombo: '最高连击',
    statTransforms: '形态切换',
    statBlocks: '护盾格挡',
    rematchBtn: '再战一局',
    nextChapterBtn: '下一章节',
    nextFightBtn: '下一场战斗',
    nextRivalLabel: '下一位对手',
    quickUpgradeBtn: '快速升级',
    hideUpgradeBtn: '收起升级',
    watchTrailerBtn: '赛事预告片',
    skipTrailerBtn: '跳过 [Space / Esc]',
    trailerActs: {
      1: {
        kicker: '全城瞩目之夜 · 巅峰冠军赛',
        title: '费利斯主星竞技场',
        sub: '霓虹都会的心脏地带已为全城最盛大的格斗盛事点亮',
      },
      2: {
        kicker: '场馆外广场 · 门票全数售罄',
        title: '车队抵达 · 安保与检票长龙',
        sub: '观众有序排队检票入场，贵宾车队沿街停靠在霓虹广场前',
      },
      3: {
        kicker: '都市头条主赛巨献',
        title: '流明 对决 暗影',
        sub: '白狮光明之力迎战黑豹暗影霸主——镜头直入主馆大厅',
      },
      4: {
        kicker: '欢迎来到中心擂台',
        title: '大赛即将打响',
        sub: '全场座无虚席，聚光灯锁定擂台中央',
      },
    },
    webglTitle: '恢复 3D 渲染',
    webglDesc: 'WebGL 上下文已暂停，请刷新竞技场。',
    webglReload: '刷新界面',
    aiMoods: { stalk: '瞄准中', attack: '猛攻', evade: '闪避', intimidated: '退缩' },
    banners: {
      roundPrefix: '第',
      readySub: '准备迎战',
      fight: '开战！',
      fightSub: 'Space 跳跃 · Ctrl/C 下蹲 · F 护盾 · U/I/O 泰拳踢击连招',
      knockout: '击倒 KO！',
      takesRound: '拿下本回合',
      timeOver: '时间到',
      hpWin: '判定获胜：',
      counter: '完美反击！',
      counterSub: '尾鞭打断对手攻势',
      formPrefix: '形态：',
      coreActivated: '本能核心已激活',
      newComboUnlocked: '解锁全新连招！',
      bossPhase2: '首领进入第二阶段 — 狂暴！',
      bossPhase3: '首领进入第三阶段 — 核心过载！',
      overheadBreak: '高空重击破防！',
      ducked: '低身躲过攻击！',
      guardBreak: '架势崩溃破防！',
      legStagger: '低扫重创！移速下降',
      clinchKnee: '泰拳箍颈顶膝！',
      clinchKneeSub: '双手扣头拉下 · 强力膝击命中头部',
      clinchEscape: '激烈挣脱！',
      clinchEscapeSub: '对手反抗推开并摆脱箍颈',
    },
    buyBtn: '解锁',
    ownedBadge: '已解锁',
    needMoreDollars: '资金不足',
    comboPurchasedMsg: '招式已进化:',
    skillPurchasedMsg: '能力已解锁:',
    comboLockedToast: '请在进化菜单或按 Tab 解锁',
    storyAuditBtn: '世界观与英雄进化 (MD)',
    storyAuditTitle: 'CYBER CATS 世界观与英雄图鉴文档',
    storyAuditSubtitle:
      '包含阵营世界设定、12位英雄4阶命名进化与变形形态、擂台规则与剧情长篇、每10级外观增长及30秒预告脚本',
    docTabs: {
      franchise: '世界观与阵营',
      heroes: '12英雄与4阶进化',
      saga: '擂台与剧情四部曲',
      ring_rules: '擂台观众与规则',
      evolution: '每10级外观进化',
      strikes_combos: '全招式与混合矩阵',
      trailers: '双模式30秒预告',
      audit: '9角色策划审计',
    },
    moveGuideBtn: '招式表 [Tab]',
    moveGuideTitle: '完整招式表与操作说明',
    moveGuideSubtitle: 'Space 跳跃，Ctrl/C 下蹲，F 护盾，V 闪躲，E 出拳，U 低扫/正蹬，I 泰拳肘膝，O 随机连招。可进化至 Mk III！',
    moveGuideCombosSection: '连招技能 [1–0, Z/X/B] · Mk I → Mk III',
    moveGuideSpecialsSection: '立体身法、防御与特殊技',
    moveGuideClose: '关闭 [Tab / Esc]',
    circleStrike: '出拳',
    circleKick: '踢击箍颈',
    circlePlasma: '等离子',
    circleSlip: '闪躲',
    circleGuard: '护盾',
    circleJump: '跳跃',
    circleCrouch: '下蹲',
    circleCore: '核心',
    circleDash: '冲刺',
    circleLowKick: '腿法踢击',
    circleMuayThai: '肘膝技',
    circleRandomChain: '随机连',
    lowKickBtn: '腿法切换：换腿踢 / 回旋踢 / 低扫 [U]',
    muayThaiBtn: '泰拳肘击 / 顶膝 [I]',
    randomChainBtn: '随机泰拳连击 [O]',
    postureLabel: '架势',
    guardBrokenTag: '破防硬直',
    legStaggerTag: '腿部受创',
    evadeLabel: '闪避',
    regenActiveLabel: '回血 +HP',
    evadePausedLabel: '暂停(护盾)',
    ringGirlRoundCardLabel: '举牌猫女郎 · 回合展示',
    skipIntroHint: '按 Enter / Space 跳过举牌巡场',
    joystickLabel: '移动',
    gamepadShow: '按键',
    gamepadHide: '隐藏',
    specialMovesList: [
      { key: 'Space / 跳跃', name: '垂直跳跃', desc: '跃过低扫腿；空中按 E 发动下砸破蹲防' },
      { key: 'Ctrl / C', name: '下蹲闪避', desc: '下蹲躲过摆拳与等离子；按 E 发动低扫腿' },
      { key: 'F / 护盾', name: '能量护盾防御', desc: '格挡减免 80% 伤害并暂停7秒闪避计时（不会清零）' },
      { key: 'V / C+Shift', name: '拳击侧闪', desc: '带无敌帧的侧向闪躲；成功闪避可加速7秒回血条充能' },
      { key: '7秒无伤闪避', name: '持续平滑回血', desc: '连续7秒未受实质命中（主动闪避加速）将为双方每秒恢复 +3.2 HP' },
      { key: 'U / 低扫蹬', name: '低扫 / 正蹬', desc: '快速低扫腿或控距正蹬，命中可降低对手步速' },
      { key: 'I / 肘膝技', name: '泰拳肘击与顶膝', desc: '贴身斜切肘击或箍颈顶膝，大幅削减对手架势防御' },
      { key: 'O / 随机连', name: '随机泰拳连击', desc: '智能不重复打出拳击、踢拳与泰拳随机组合' },
      { key: 'E / 出拳', name: '自动连招', desc: '依身位与距离施放拳击或已解锁连招' },
      { key: 'K / 等离子', name: '等离子炮', desc: '远程能量弹（融合态或双联技可双发）' },
      { key: 'L / 踢击箍颈', name: '踢击→箍颈顶膝', desc: '常规踢击命中后顺势抱头顶膝（每回合首次100%成功，后续对手会反抗挣脱）' },
      { key: 'Q / 核心', name: '本能核心觉醒', desc: '蓄满变身野兽态与融合态增强战力' },
    ],
    syncStatus: {
      savedLocalAndServer: '已同步保存至本地与服务器',
      savedLocalOnly: '已保存至浏览器本地',
      dailyClaimedMsg: '已领取每日奖金：',
    },
  },
};

export function formatSaveDateTime(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = pad(d.getDate());
  const month = pad(d.getMonth() + 1);
  const year = d.getFullYear();
  const hours = pad(d.getHours());
  const mins = pad(d.getMinutes());
  return `${day}.${month}.${year} ${hours}:${mins}`;
}
