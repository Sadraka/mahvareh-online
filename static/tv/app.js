// Mahvareh Online — TV version (smart TVs, D-pad / remote only).
// Fully static, no backend, no Telegram. Same data as the phone app:
// data.js (FEEDS + parseM3u + buildFeedRows + filters) is shared, and
// the playlists are fetched directly in the browser (iptv-org,
// Persiana, darknama M3Us — all send CORS *). Playback is direct
// from the TV to the origin CDN via hls.js (or native HLS where the
// TV browser supports it). Favorites live in localStorage, same key
// as the phone app (msat_favs_v1), so favorites carry over on the
// same browser. The ONE analytics event is 'app_open' (same
// per-browser id, msat_user) — the only stat the app collects.
//
// Navigation is remote-only: Arrow keys move a visible focus ring,
// OK/Enter activates, Back/Escape exits the player. There is no
// mouse or touch assumption anywhere. The search field is part of
// the D-pad flow (chips -> search -> grid); focusing it opens the
// TV's on-screen keyboard, and typing searches ALL feeds.

// --- Anonymous usage analytics (Cloudflare only) ---
// Exactly ONE event: 'app_open', once per tab. Same as the phone app.
const EVENT_ALLOWLIST = new Set(['app_open']);
const SESSION_KEY = 'msat_user';
let sessionId = '';
try { sessionId = localStorage.getItem(SESSION_KEY) || ''; } catch (e) { sessionId = ''; }
if (!sessionId) {
  try {
    sessionId = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : ('s' + Math.random().toString(36).slice(2) + Date.now().toString(36));
  } catch (e) {
    sessionId = 's' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
  try { localStorage.setItem(SESSION_KEY, sessionId); } catch (e) { /* in-memory only */ }
}

function sendEvent(name) {
  try {
    if (!EVENT_ALLOWLIST.has(name)) return;
    const body = { event: name, session: sessionId };
    fetch('https://mahvareh-online.reza-shakeri.workers.dev/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
    }).catch(() => {});
  } catch (e) { /* analytics must never break the app */ }
}

// I18N: same strings as the phone app for the shared keys, plus the
// TV-only keys (back, hint). Default language is Persian.
const I18N = {
  fa: {
    brandTitle: 'ماهواره آنلاین',
    brandSub: 'پخش زنده‌ی شبکه‌های ماهواره‌ای، بدون دیش',
    statusPick: 'یه شبکه رو انتخاب کن',
    favChip: '⭐ علاقه‌مندی‌ها',
    searching: 'در حال جستجو…',
    fasLabel: '🇮🇷 ایران',
    loading: 'در حال بارگذاری شبکه‌ها…',
    noChannels: 'شبکه‌ای پیدا نشد.',
    noFav: 'هنوز شبکه‌ای رو به علاقه‌مندی‌ها اضافه نکردی.',
    loadFail: 'خطا در بارگذاری شبکه‌ها — دوباره امتحان کن.',
    playing: 'در حال پخش…',
    nowPlaying: 'در حال پخش: ',
    playFail: 'پخش نشد — بعضی شبکه‌ها با فیلترشکن پخش می‌شن، بعضی‌ها بدون اون. یه بار با فیلترشکن روشن امتحان کن، اگه نشد یه شبکه‌ی دیگه رو امتحان کن.',
    playFailShort: 'پخش نشد — یه بار با فیلترشکن روشن امتحان کن.',
    empty: 'چیزی پیدا نشد.',
    favLabel: 'علاقه‌مندی',
    tryOther: 'منبع دیگه رو امتحان کن',
    altNone: 'منبع دیگه‌ای برای این شبکه پیدا نشد.',
    back: 'بازگشت',
    qualityAuto: 'خودکار',
    continueTitle: 'ادامه‌ی تماشا',
    sleepLabel: 'تایمر خواب',
    fullscreenLabel: 'تمام‌صفحه',
    sleepOff: 'خاموش',
    sleepDone: 'تایمر خواب تموم شد — پخش متوقف شد.',
    radioLabel: '📻 رادیو',
    epgNow: 'الان',
    epgNext: 'بعدی',
    hint: 'جهت‌ها: حرکت · OK: پخش · راست: منو · بازگشت: خروج',
    searchPh: 'جستجوی شبکه…',
    searchNav: 'جستجو',
    searchResults: 'نتایج جستجو',
    searchClear: 'پاک کردن',
    retryLabel: 'تلاش مجدد',
    altShort: 'منبع جایگزین',
    aspectFit: 'عادی',
    aspectZoom: 'زوم',
    aspectFill: 'کشیده',
    aspectLabel: 'نسبت تصویر',
    playLabel: 'پخش',
    pauseLabel: 'توقف',
    radioLive: 'پخش زنده رادیو',
    countriesNav: 'کشورها',
    connecting: 'در حال اتصال به پخش…',
    buffering: 'در حال بافر…',
    hintItems: [['▲▼◄►', 'حرکت'], ['OK', 'پخش'], ['►', 'منو'], ['Back', 'خروج']],
  },
  en: {
    brandTitle: 'Mahvareh Online',
    brandSub: 'Live satellite TV channels, no dish',
    statusPick: 'Pick a channel',
    favChip: '⭐ Favorites',
    searching: 'Searching…',
    fasLabel: '🇮🇷 Iran',
    loading: 'Loading channels…',
    noChannels: 'No channels found.',
    noFav: 'You haven’t added any favorites yet.',
    loadFail: 'Failed to load channels — try again.',
    playing: 'Playing…',
    nowPlaying: 'Now playing: ',
    playFail: 'Couldn’t play — some channels need a VPN, others don’t. Try once with your VPN on; if it still doesn’t play, try another channel.',
    playFailShort: 'Couldn’t play — try once with your VPN on.',
    empty: 'Nothing found.',
    favLabel: 'Favorite',
    tryOther: 'Try another source',
    altNone: 'No other source found for this channel.',
    back: 'Back',
    qualityAuto: 'Auto',
    continueTitle: 'Continue watching',
    sleepLabel: 'Sleep timer',
    fullscreenLabel: 'Fullscreen',
    sleepOff: 'Off',
    sleepDone: 'Sleep timer finished — playback stopped.',
    radioLabel: '📻 Radio',
    epgNow: 'Now',
    epgNext: 'Next',
    hint: 'Arrows: move · OK: play · Left: menu · Back: exit',
    searchPh: 'Search channels…',
    searchNav: 'Search',
    searchResults: 'Search results',
    searchClear: 'Clear',
    retryLabel: 'Retry',
    altShort: 'Other source',
    aspectFit: 'Fit',
    aspectZoom: 'Zoom',
    aspectFill: 'Fill',
    aspectLabel: 'Aspect ratio',
    playLabel: 'Play',
    pauseLabel: 'Pause',
    radioLive: 'Live Radio',
    countriesNav: 'Countries',
    connecting: 'Connecting to stream…',
    buffering: 'Buffering…',
    hintItems: [['▲▼◄►', 'Move'], ['OK', 'Play'], ['◄', 'Menu'], ['Back', 'Exit']],
  },
  zh: {
    brandTitle: '卫星在线',
    brandSub: '卫星电视频道直播，无需卫星锅',
    statusPick: '选择一个频道',
    favChip: '⭐ 收藏',
    searching: '正在搜索…',
    fasLabel: '🇮🇷 伊朗',
    loading: '正在加载频道…',
    noChannels: '未找到频道。',
    noFav: '你还没有收藏任何频道。',
    loadFail: '加载频道失败——请重试。',
    playing: '正在播放…',
    nowPlaying: '正在播放：',
    playFail: '无法播放——有些频道需要 VPN，有些不需要。请开启 VPN 再试一次，如果还是不行，请试试其他频道。',
    playFailShort: '无法播放——请开启 VPN 再试一次。',
    empty: '未找到内容。',
    favLabel: '收藏',
    tryOther: '试试其他来源',
    altNone: '没有找到该频道的其他来源。',
    back: '返回',
    qualityAuto: '自动',
    continueTitle: '继续观看',
    sleepLabel: '睡眠定时',
    fullscreenLabel: '全屏',
    sleepOff: '关闭',
    sleepDone: '睡眠定时结束——已停止播放。',
    radioLabel: '📻 广播',
    epgNow: '正在播出',
    epgNext: '接下来',
    hint: '方向键：移动 · 确定：播放 · 左键：菜单 · 返回：退出',
    searchPh: '搜索频道…',
    searchNav: '搜索',
    searchResults: '搜索结果',
    searchClear: '清除',
    retryLabel: '重试',
    altShort: '切换来源',
    aspectFit: '适应',
    aspectZoom: '放大',
    aspectFill: '拉伸',
    aspectLabel: '画面比例',
    playLabel: '播放',
    pauseLabel: '暂停',
    radioLive: '广播直播',
    countriesNav: '国家与地区',
    connecting: '正在连接直播…',
    buffering: '正在缓冲…',
    hintItems: [['▲▼◄►', '移动'], ['OK', '播放'], ['◄', '菜单'], ['Back', '退出']],
  },
  ar: {
    brandTitle: 'البث الفضائي عبر الإنترنت',
    brandSub: 'قنوات فضائية مباشرة، بدون طبق',
    statusPick: 'اختر قناة',
    favChip: '⭐ المفضلة',
    searching: 'جارٍ البحث…',
    fasLabel: '🇮🇷 إيران',
    loading: 'جارٍ تحميل القنوات…',
    noChannels: 'لم يتم العثور على قنوات.',
    noFav: 'لم تضف أي قناة إلى المفضلة بعد.',
    loadFail: 'تعذّر تحميل القنوات — حاول مجدداً.',
    playing: 'جارٍ التشغيل…',
    nowPlaying: 'يُعرض الآن: ',
    playFail: 'تعذّر التشغيل — بعض القنوات تحتاج VPN وبعضها لا. جرّب مرة مع تشغيل VPN، وإن لم يعمل جرّب قناة أخرى.',
    playFailShort: 'تعذّر التشغيل — جرّب مرة مع تشغيل VPN.',
    empty: 'لم يتم العثور على شيء.',
    favLabel: 'مفضلة',
    tryOther: 'جرّب مصدرًا آخر',
    altNone: 'لم يتم العثور على مصدر آخر لهذه القناة.',
    back: 'رجوع',
    qualityAuto: 'تلقائي',
    continueTitle: 'متابعة المشاهدة',
    sleepLabel: 'مؤقت النوم',
    fullscreenLabel: 'ملء الشاشة',
    sleepOff: 'إيقاف',
    sleepDone: 'انتهى مؤقت النوم — توقف التشغيل.',
    radioLabel: '📻 راديو',
    epgNow: 'الآن',
    epgNext: 'التالي',
    hint: 'الأسهم: للتنقل · موافق: للتشغيل · يمين: القائمة · رجوع: للخروج',
    searchPh: 'ابحث عن قناة…',
    searchNav: 'بحث',
    searchResults: 'نتائج البحث',
    searchClear: 'مسح',
    retryLabel: 'إعادة المحاولة',
    altShort: 'مصدر بديل',
    aspectFit: 'مناسب',
    aspectZoom: 'تكبير',
    aspectFill: 'ملء',
    aspectLabel: 'نسبة العرض',
    playLabel: 'تشغيل',
    pauseLabel: 'إيقاف مؤقت',
    radioLive: 'بث إذاعي مباشر',
    countriesNav: 'الدول',
    connecting: 'جارٍ الاتصال بالبث…',
    buffering: 'جارٍ التخزين المؤقت…',
    hintItems: [['▲▼◄►', 'تنقل'], ['OK', 'تشغيل'], ['►', 'القائمة'], ['Back', 'خروج']],
  },
  ru: {
    brandTitle: 'Спутник онлайн',
    brandSub: 'Спутниковые каналы в прямом эфире, без антенны',
    statusPick: 'Выберите канал',
    favChip: '⭐ Избранное',
    searching: 'Поиск…',
    fasLabel: '🇮🇷 Иран',
    loading: 'Загрузка каналов…',
    noChannels: 'Каналы не найдены.',
    noFav: 'У вас пока нет избранного.',
    loadFail: 'Не удалось загрузить каналы — попробуйте ещё раз.',
    playing: 'Воспроизведение…',
    nowPlaying: 'Сейчас играет: ',
    playFail: 'Не удалось воспроизвести — некоторым каналам нужен VPN, а некоторым нет. Попробуйте один раз с включённым VPN, а если не получится — другой канал.',
    playFailShort: 'Не удалось воспроизвести — попробуйте один раз с включённым VPN.',
    empty: 'Ничего не найдено.',
    favLabel: 'В избранное',
    tryOther: 'Другой источник',
    altNone: 'Других источников для этого канала нет.',
    back: 'Назад',
    qualityAuto: 'Авто',
    continueTitle: 'Продолжить просмотр',
    sleepLabel: 'Таймер сна',
    fullscreenLabel: 'Во весь экран',
    sleepOff: 'Выкл',
    sleepDone: 'Таймер сна завершён — воспроизведение остановлено.',
    radioLabel: '📻 Радио',
    epgNow: 'Сейчас',
    epgNext: 'Далее',
    hint: 'Стрелки: навигация · OK: играть · Влево: меню · Назад: выход',
    searchPh: 'Поиск каналов…',
    searchNav: 'Поиск',
    searchResults: 'Результаты поиска',
    searchClear: 'Очистить',
    retryLabel: 'Повторить',
    altShort: 'Другой источник',
    aspectFit: 'По размеру',
    aspectZoom: 'Увеличить',
    aspectFill: 'Заполнить',
    aspectLabel: 'Соотношение сторон',
    playLabel: 'Воспроизвести',
    pauseLabel: 'Пауза',
    radioLive: 'Прямой радиоэфир',
    countriesNav: 'Страны',
    connecting: 'Подключение к потоку…',
    buffering: 'Буферизация…',
    hintItems: [['▲▼◄►', 'Навигация'], ['OK', 'Играть'], ['◄', 'Меню'], ['Back', 'Выход']],
  },
};

const RTL_LANGS = new Set(['fa', 'ar']);
const NUM_LOCALES = { fa: 'fa-IR', en: 'en-US', zh: 'zh-CN', ar: 'ar', ru: 'ru-RU' };
const LANG_KEY = 'msat_lang';
const FAV_LS_KEY = 'msat_favs_v1';

let lang = 'fa';

function S(key) {
  return (I18N[lang] && I18N[lang][key]) || I18N.fa[key] || '';
}

function num(n) {
  return Number(n || 0).toLocaleString(NUM_LOCALES[lang] || 'fa-IR');
}

function countText(n) {
  const s = num(n);
  if (lang === 'en') return n === 1 ? '1 channel' : s + ' channels';
  if (lang === 'zh') return s + ' 个频道';
  if (lang === 'ar') {
    if (n === 1) return 'قناة واحدة';
    if (n === 2) return 'قناتان';
    if (n >= 3 && n <= 10) return s + ' قنوات';
    return s + ' قناة';
  }
  if (lang === 'ru') {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return s + ' канал';
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return s + ' канала';
    return s + ' каналов';
  }
  return s + ' شبکه';
}

function countriesCountText(n) {
  const s = num(n);
  if (lang === 'en') return n === 1 ? '1 country' : s + ' countries';
  if (lang === 'zh') return s + ' 个国家/地区';
  if (lang === 'ar') return s + ' دولة';
  if (lang === 'ru') return s + ' стран';
  return s + ' کشور';
}

// --- DOM ---
const video = document.getElementById('video');
const gridEl = document.getElementById('grid');
const countriesGridEl = document.getElementById('countriesGrid');
const stageScrollEl = document.getElementById('stageScroll');
const chipsEl = document.getElementById('chips');
const tvSidebarEl = document.getElementById('tvSidebar');
const stageTitleEl = document.getElementById('stageTitle');
const statusEl = document.getElementById('status');
const countEl = document.getElementById('count');
const emptyEl = document.getElementById('empty');
const hintEl = document.getElementById('hint');
const tvClockEl = document.getElementById('tvClock');
const langSelect = document.getElementById('langSelect');
const langBtn = document.getElementById('langBtn');
const langBtnText = document.getElementById('langBtnText');
const langModal = document.getElementById('langModal');
const langModalTitle = document.getElementById('langModalTitle');
const langListEl = document.getElementById('langList');
const LANG_OPTIONS = [
  { code: 'fa', flag: '🇮🇷', label: 'فارسی', title: 'انتخاب زبان' },
  { code: 'en', flag: '🇬🇧', label: 'English', title: 'Select Language' },
  { code: 'zh', flag: '🇨🇳', label: '中文', title: '选择语言' },
  { code: 'ar', flag: '🇸🇦', label: 'العربية', title: 'اختر اللغة' },
  { code: 'ru', flag: '🇷🇺', label: 'Русский', title: 'Выберите язык' },
];
let langOptionEls = [];
let langModalOpen = false;
const searchInput = document.getElementById('searchInput');
const searchClearBtn = document.getElementById('searchClear');
const playerOverlay = document.getElementById('playerOverlay');
const npNameEl = document.getElementById('npName');
const npGroupEl = document.getElementById('npGroup');
const playerStatusEl = document.getElementById('playerStatus');
const altBtn = document.getElementById('altBtn');
const playPauseBtn = document.getElementById('playPauseBtn');
const aspectBtn = document.getElementById('aspectBtn');
const favBtn = document.getElementById('favBtn');
const qualityBtn = document.getElementById('qualityBtn');
const backBtn = document.getElementById('backBtn');
const exitBtn = document.getElementById('exitBtn');
const fullscreenBtn = document.getElementById('fullscreenBtn');
const sleepBtn = document.getElementById('sleepBtn');
const npEpgEl = document.getElementById('npEpg');
const audioOverlay = document.getElementById('audioOverlay');
const audioLogo = document.getElementById('audioLogo');
const audioName = document.getElementById('audioName');
const audioLiveLabel = document.getElementById('audioLiveLabel');
const tvSpinner = document.getElementById('tvSpinner');
const tvSpinnerText = document.getElementById('tvSpinnerText');
const zapOsd = document.getElementById('zapOsd');
const zapNum = document.getElementById('zapNum');
const zapName = document.getElementById('zapName');
const tvErrorCard = document.getElementById('tvErrorCard');
const tvErrorTitle = document.getElementById('tvErrorTitle');
const tvErrorMsg = document.getElementById('tvErrorMsg');
const errRetryBtn = document.getElementById('errRetryBtn');
const errAltBtn = document.getElementById('errAltBtn');
const errBackBtn = document.getElementById('errBackBtn');

const ASPECT_MODES = ['fit', 'zoom', 'fill'];
let aspectIdx = 0;
let tvPaused = false;
let hasRenderedFrame = false;
let zapTimer = null;
let clockTimer = null;

// Native HLS support decides the no-CORS filter: TV browsers that
// play HLS natively (like iOS) can play no-CORS hosts; the rest go
// through hls.js and cannot. Keyed off the capability itself, not
// the UA — TV browsers vary too much to guess (the phone app uses
// the same capability rule since 2026-12-12).
let NATIVE_HLS = false;
try { NATIVE_HLS = !!video.canPlayType && video.canPlayType('application/vnd.apple.mpegurl') !== ''; } catch (e) { NATIVE_HLS = false; }

function hasNativePlayer() {
  return !!(typeof window !== 'undefined' && window.NativeTv && typeof window.NativeTv.isNative === 'function' && window.NativeTv.isNative());
}
let nativePlaying = false;

// --- State ---
let hls = null;
let playSeq = 0;
// Per-load generation token (same sticky-error fix as the phone
// app): an error queued by the previous channel/reset can dispatch
// after the next channel installed its handlers; handlers and
// play() rejections only act while their load token is active.
let loadSeq = 0;
let activeLoad = null;
function invalidateActiveLoad() {
  if (activeLoad && activeLoad.onLoadStart && video.removeEventListener) {
    video.removeEventListener('loadstart', activeLoad.onLoadStart);
  }
  loadSeq++;
  activeLoad = null;
  video.onerror = null;
  video.onplaying = null;
}
let currentFeed = 'fas';
let channels = [];
const PAGE_SIZE = 60;
let renderedCount = 0;
let feedTotal = 0;
let hasMore = false;
let triedUrls = new Set();
let favorites = new Map();
let currentChannel = null;
let lastGridIndex = 0;
let savedStageScrollTop = 0;
let openedGridIndex = 0;
let viewMode = 'channels'; // 'channels' | 'countries'
let countryItems = [];
let countryEls = [];
let lastCountryIndex = 0;
let countriesScrollTop = 0;
let playerOpen = false;
// Search state: when a query is active the grid shows search results
// across ALL feeds (searchAllClient); clearing restores the feed.
let searchQuery = '';
let searchTimer = null;
let searchSeq = 0;
// Grid phases ('loading' | 'ready' | 'error'), tracked separately
// for the feed and for search so renderGrid can tell "still
// fetching" (skeleton tiles) apart from "loaded but empty"
// («چیزی پیدا نشد») and from a load error (status line only).
// feedPhase starts 'loading': the first render happens before
// loadFeed() runs, and it must show the loader, not the empty text.
let feedPhase = 'loading';
let searchPhase = 'ready';

// --- Focus model (Android TV 10-foot D-pad with RTL Spatial Awareness & Focus Memory) ---
// Zones:
//  - 'chips':     Fixed Navigation Drawer on the start edge (Right in RTL, Left in LTR)
//  - 'lang':      Language selector pinned at bottom of the sidebar
//  - 'search':    Search input + clear button in top-end of main stage
//  - 'grid':      Compact 4-column channel cards grid
//  - 'countries': Dedicated 4-column Countries catalog grid in main stage
//  - 'player':    Fullscreen cinematic player HUD controls
let focusZone = 'grid';
let focusIndex = 0;
let focusedEl = null;
let cols = 4;

function isRtl() {
  return RTL_LANGS.has(lang);
}

function computeCols() {
  const w = (typeof window !== 'undefined' && window.innerWidth) || 960;
  if (w >= 1560) return 5;
  if (w <= 640) return 2;
  return 4;
}

let chipEls = [];
let tileEls = [];

function isPrimarySidebarFeed(feedKey) {
  return feedKey === 'fas' || feedKey === 'radio' || feedKey === 'fav' || feedKey === 'recent';
}

function activeChipIndex() {
  const targetKey = (viewMode === 'countries' || !isPrimarySidebarFeed(currentFeed))
    ? '__countries__'
    : currentFeed;
  const idx = chipEls.findIndex((b) => b && b._feedKey === targetKey);
  return idx >= 0 ? idx : 0;
}

function playerBtns() {
  if (playerErrorPinned && tvErrorCard && !tvErrorCard.hidden) {
    return [errRetryBtn, errAltBtn, errBackBtn].filter(Boolean);
  }
  const out = [];
  if (!altBtn.hidden) out.push(altBtn);
  if (playPauseBtn) out.push(playPauseBtn);
  if (aspectBtn && !aspectBtn.hidden) out.push(aspectBtn);
  out.push(favBtn);
  if (qualityBtn && !qualityBtn.hidden) out.push(qualityBtn);
  if (sleepBtn) out.push(sleepBtn);
  out.push(backBtn);
  out.push(exitBtn);
  return out;
}

function searchEls() {
  const out = [searchInput];
  if (!searchClearBtn.hidden) out.push(searchClearBtn);
  return out;
}

function focusedElement() {
  if (focusZone === 'langModal') return langOptionEls[focusIndex] || null;
  if (focusZone === 'lang') return langBtn || langSelect;
  if (focusZone === 'chips') return chipEls[focusIndex] || null;
  if (focusZone === 'search') return searchEls()[focusIndex] || null;
  if (focusZone === 'countries') return countryEls[focusIndex] || null;
  if (focusZone === 'grid') return tileEls[focusIndex] || null;
  if (focusZone === 'player') return playerBtns()[focusIndex] || null;
  return null;
}

function renderFocus(opts) {
  const skipScroll = !!(opts && opts.skipScroll);
  if (focusedEl && focusedEl.classList) focusedEl.classList.remove('focused');
  if (focusZone === 'langModal') focusIndex = Math.max(0, Math.min(focusIndex, Math.max(0, langOptionEls.length - 1)));
  if (focusZone === 'chips') focusIndex = Math.max(0, Math.min(focusIndex, Math.max(0, chipEls.length - 1)));
  if (focusZone === 'search') focusIndex = Math.max(0, Math.min(focusIndex, Math.max(0, searchEls().length - 1)));
  if (focusZone === 'countries') {
    if (countryEls.length > 0) {
      focusIndex = Math.max(0, Math.min(focusIndex, countryEls.length - 1));
      lastCountryIndex = focusIndex;
    } else {
      focusIndex = 0;
    }
  }
  if (focusZone === 'grid') {
    if (tileEls.length > 0) {
      focusIndex = Math.max(0, Math.min(focusIndex, tileEls.length - 1));
      lastGridIndex = focusIndex;
    } else {
      focusIndex = 0;
    }
  }
  if (focusZone === 'player') focusIndex = Math.max(0, Math.min(focusIndex, Math.max(0, playerBtns().length - 1)));
  if (focusZone === 'lang') focusIndex = 0;
  if (tvSidebarEl && tvSidebarEl.classList) {
    tvSidebarEl.classList.toggle('is-focused', focusZone === 'chips' || focusZone === 'lang');
  }
  const el = focusedElement();
  focusedEl = el;
  if (el) {
    if (el.classList) el.classList.add('focused');
    if (!skipScroll && (focusZone === 'grid' || focusZone === 'countries' || focusZone === 'langModal')) {
      try {
        if (el.scrollIntoView) {
          el.scrollIntoView({
            block: 'nearest',
            inline: 'nearest',
            behavior: 'auto',
          });
        }
      } catch (e) {
        try { if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); } catch (e2) { /* stub */ }
      }
    }
  }
}

function setFocus(zone, index, opts) {
  focusZone = zone;
  focusIndex = index;
  renderFocus(opts);
}

function renderLangModal() {
  if (!langListEl) return;
  langListEl.innerHTML = '';
  langOptionEls = [];
  const activeOpt = LANG_OPTIONS.find((o) => o.code === lang) || LANG_OPTIONS[0];
  if (langModalTitle) langModalTitle.textContent = activeOpt.title;
  for (let i = 0; i < LANG_OPTIONS.length; i++) {
    const opt = LANG_OPTIONS[i];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lang-option' + (opt.code === lang ? ' active' : '');
    btn.dataset.lang = opt.code;
    const main = document.createElement('span');
    main.className = 'lang-option-main';
    const flag = document.createElement('span');
    flag.className = 'lang-option-flag';
    flag.setAttribute('aria-hidden', 'true');
    flag.textContent = opt.flag;
    const lbl = document.createElement('span');
    lbl.textContent = opt.label;
    main.appendChild(flag);
    main.appendChild(lbl);
    const check = document.createElement('span');
    check.className = 'lang-option-check';
    check.setAttribute('aria-hidden', 'true');
    check.textContent = '✓';
    btn.appendChild(main);
    btn.appendChild(check);
    btn.addEventListener('click', () => {
      applyLang(opt.code);
      closeLangModal();
    });
    langListEl.appendChild(btn);
    langOptionEls.push(btn);
  }
}

function openLangModal() {
  if (!langModal) return;
  renderLangModal();
  langModalOpen = true;
  langModal.hidden = false;
  if (langBtn) langBtn.setAttribute('aria-expanded', 'true');
  const idx = Math.max(0, LANG_OPTIONS.findIndex((o) => o.code === lang));
  setFocus('langModal', idx);
}

function closeLangModal() {
  if (!langModal) return;
  langModalOpen = false;
  langModal.hidden = true;
  if (langBtn) langBtn.setAttribute('aria-expanded', 'false');
  setFocus('lang', 0);
}

// Horizontal D-pad movement is VISUAL: ArrowLeft must move the ring
// to the element physically on the left. In RTL the DOM order runs
// right-to-left (index 0 is rightmost), so visually-left is index+1;
// in LTR it is index-1. (Reza's TV, 2026-12-13: left went right.)
function horizDelta(dir) {
  const rtl = RTL_LANGS.has(lang);
  if (dir === 'left') return rtl ? 1 : -1;
  if (dir === 'right') return rtl ? -1 : 1;
  return 0;
}

function moveFocus(dir) {
  // Visual directions adapt cleanly to RTL (sidebar on RIGHT) vs LTR (sidebar on LEFT).
  const towardSidebar = isRtl() ? 'right' : 'left';
  const awayFromSidebar = isRtl() ? 'left' : 'right';

  if (focusZone === 'langModal') {
    if (dir === 'up') {
      setFocus('langModal', (focusIndex - 1 + langOptionEls.length) % Math.max(1, langOptionEls.length));
    } else if (dir === 'down') {
      setFocus('langModal', (focusIndex + 1) % Math.max(1, langOptionEls.length));
    } else if (dir === 'left' || dir === 'right') {
      closeLangModal();
    }
    return;
  }

  function focusStageFromSidebar() {
    if (viewMode === 'countries' && countryEls.length > 0) {
      setFocus('countries', Math.max(0, Math.min(lastCountryIndex, countryEls.length - 1)));
    } else if (tileEls.length > 0) {
      setFocus('grid', Math.max(0, Math.min(lastGridIndex, tileEls.length - 1)));
    } else {
      setFocus('search', 0);
    }
  }

  if (focusZone === 'chips') {
    if (dir === 'up') {
      setFocus('chips', Math.max(0, focusIndex - 1));
    } else if (dir === 'down') {
      if (focusIndex >= chipEls.length - 1) setFocus('lang', 0);
      else setFocus('chips', focusIndex + 1);
    } else if (dir === awayFromSidebar) {
      focusStageFromSidebar();
    }
    return;
  }

  if (focusZone === 'lang') {
    if (dir === 'up') {
      setFocus('chips', Math.max(0, chipEls.length - 1));
    } else if (dir === awayFromSidebar) {
      focusStageFromSidebar();
    }
    return;
  }

  if (focusZone === 'search') {
    const els = searchEls();
    if (dir === towardSidebar) {
      if (focusIndex > 0) setFocus('search', focusIndex - 1);
      else setFocus('chips', activeChipIndex());
    } else if (dir === awayFromSidebar) {
      setFocus('search', Math.min(els.length - 1, focusIndex + 1));
    } else if (dir === 'down') {
      focusStageFromSidebar();
    }
    return;
  }

  if (focusZone === 'countries') {
    if (countryEls.length === 0) {
      if (dir === towardSidebar) setFocus('chips', activeChipIndex());
      else if (dir === 'up') setFocus('search', 0);
      return;
    }
    const last = countryEls.length - 1;
    const colPos = focusIndex % cols;
    if (dir === towardSidebar) {
      if (colPos === 0) setFocus('chips', activeChipIndex());
      else setFocus('countries', Math.max(0, focusIndex - 1));
    } else if (dir === awayFromSidebar) {
      if (colPos < cols - 1 && focusIndex < last) setFocus('countries', focusIndex + 1);
    } else if (dir === 'up') {
      if (focusIndex < cols) setFocus('search', 0);
      else setFocus('countries', focusIndex - cols);
    } else if (dir === 'down') {
      setFocus('countries', Math.min(last, focusIndex + cols));
    }
    return;
  }

  if (focusZone === 'grid') {
    if (tileEls.length === 0) {
      if (dir === towardSidebar) setFocus('chips', activeChipIndex());
      else if (dir === 'up') setFocus('search', 0);
      return;
    }
    const last = tileEls.length - 1;
    const colPos = focusIndex % cols;
    if (dir === towardSidebar) {
      if (colPos === 0) {
        setFocus('chips', activeChipIndex());
      } else {
        setFocus('grid', Math.max(0, focusIndex - 1));
      }
    } else if (dir === awayFromSidebar) {
      if (focusIndex === last && hasMore) loadMoreRows();
      if (colPos < cols - 1 && focusIndex < tileEls.length - 1) {
        setFocus('grid', focusIndex + 1);
      }
    } else if (dir === 'up') {
      if (focusIndex < cols) setFocus('search', 0);
      else setFocus('grid', focusIndex - cols);
    } else if (dir === 'down') {
      const next = focusIndex + cols;
      if (next > last) {
        if (hasMore) {
          loadMoreRows();
          setFocus('grid', Math.min(tileEls.length - 1, next));
        } else {
          setFocus('grid', last);
        }
      } else {
        setFocus('grid', next);
      }
    }
    return;
  }

  if (focusZone === 'player') {
    const btns = playerBtns();
    if (dir === 'up') {
      hidePlayerHud();
      return;
    }
    if (dir === towardSidebar) setFocus('player', Math.max(0, focusIndex - 1));
    else if (dir === awayFromSidebar) setFocus('player', Math.min(btns.length - 1, focusIndex + 1));
    showPlayerHud(true);
    return;
  }
}

function activateFocused() {
  const el = focusedElement();
  if (!el) return;
  if (focusZone === 'langModal') {
    const code = el.dataset && el.dataset.lang;
    if (code) applyLang(code);
    closeLangModal();
    return;
  }
  if (focusZone === 'lang') {
    openLangModal();
    return;
  }
  if (focusZone === 'chips') {
    const key = chipEls[focusIndex] && chipEls[focusIndex]._feedKey;
    if (key === '__search__') {
      setFocus('search', 0);
      try { if (searchInput && searchInput.focus) searchInput.focus(); } catch (e) { /* stub */ }
      return;
    }
    if (key === '__countries__') {
      openCountriesView();
      return;
    }
    selectFeed(key);
    return;
  }
  if (focusZone === 'countries') {
    const item = countryItems[focusIndex];
    if (item) selectCountryFeed(item.key);
    return;
  }
  if (focusZone === 'search') {
    if (el === searchInput) {
      try { if (searchInput.focus) searchInput.focus(); } catch (e) { /* stub */ }
    } else if (el === searchClearBtn) {
      clearSearch();
    }
    return;
  }
  if (focusZone === 'grid') {
    const c = channels[focusIndex];
    if (c) play(c);
    return;
  }
  if (focusZone === 'player') {
    if (el === errRetryBtn) { if (currentChannel) play(currentChannel, true); }
    else if (el === errAltBtn) tryAlternate();
    else if (el === errBackBtn) exitPlayer();
    else if (el === altBtn) tryAlternate();
    else if (el === playPauseBtn) toggleTvPlayPause();
    else if (el === aspectBtn) { cycleAspectMode(); showPlayerHud(true); }
    else if (el === favBtn) { if (currentChannel) toggleFav(currentChannel); showPlayerHud(true); }
    else if (el === qualityBtn) { cycleQuality(); showPlayerHud(true); }
    else if (el === sleepBtn) { cycleSleep(); showPlayerHud(true); }
    else if (el === backBtn) exitPlayer();
    else if (el === exitBtn) exitPlayer();
    else if (el === fullscreenBtn) toggleFullscreen();
    return;
  }
}

let lastKey = '';
let lastKeyAt = 0;
let lastKeyType = '';

function onKey(e) {
  // TV browsers are inconsistent: some send e.key ('Enter',
  // 'ArrowLeft'), some only set e.keyCode (13, 37-40), and some
  // fire keypress instead of keydown for the remote OK button.
  // Accept all of them so the remote always works.
  let k = e && e.key;
  const kc = e && typeof e.keyCode === 'number' ? e.keyCode : 0;
  if (!k && kc) {
    if (kc === 13) k = 'Enter';
    else if (kc === 37) k = 'ArrowLeft';
    else if (kc === 38) k = 'ArrowUp';
    else if (kc === 39) k = 'ArrowRight';
    else if (kc === 40) k = 'ArrowDown';
    else if (kc === 27) k = 'Escape';
    else if (kc === 8 || kc === 461) k = 'BrowserBack';
    else if (kc >= 49 && kc <= 57) k = String(kc - 48);
  }
  if (!k) return;
  // Dedup across event types only: keydown and keypress can both
  // fire for one remote press. Ignore a keypress for the same key
  // that arrives right after its keydown, so Enter does not
  // activate (play) twice. Two presses of the same type (the user
  // pressing twice) are always processed.
  const now = Date.now();
  const type = (e && e.type) || '';
  if (type !== lastKeyType && k === lastKey && now - lastKeyAt < 150) return;
  lastKey = k;
  lastKeyAt = now;
  lastKeyType = type;
  // While typing inside the TV search input, let text/digits/backspace pass through;
  // ArrowDown jumps into results and Escape exits the input cleanly.
  if (searchInput && document.activeElement === searchInput) {
    if (k === 'ArrowDown') {
      try { searchInput.blur(); } catch (err) { /* ignore */ }
      if (viewMode === 'countries' && countryEls.length > 0) setFocus('countries', 0);
      else if (tileEls.length > 0) setFocus('grid', 0);
      if (e.preventDefault) e.preventDefault();
    } else if (k === 'Escape') {
      try { searchInput.blur(); } catch (err) { /* ignore */ }
      setFocus('search', 0);
      if (e.preventDefault) e.preventDefault();
    }
    return;
  }
  // Number keys 1-9 jump straight to a sidebar destination (skipping Search).
  if (playerOpen === false && /^[1-9]$/.test(k)) {
    const feedChips = chipEls.filter((b) => b && b._feedKey && b._feedKey !== '__search__');
    const idx = parseInt(k, 10) - 1;
    if (idx < feedChips.length) {
      const targetKey = feedChips[idx]._feedKey;
      if (targetKey === '__countries__') openCountriesView();
      else selectFeed(targetKey);
      if (e.preventDefault) e.preventDefault();
    }
    return;
  }
  // While in true fullscreen playback (HUD faded out), Back still exits immediately,
  // while any D-pad arrow or OK press wakes the bottom HUD cleanly without firing a button.
  if (playerOpen && (k === 'PageUp' || k === 'ChannelUp')) {
    zapChannel(1);
    if (e.preventDefault) e.preventDefault();
    return;
  }
  if (playerOpen && (k === 'PageDown' || k === 'ChannelDown')) {
    zapChannel(-1);
    if (e.preventDefault) e.preventDefault();
    return;
  }
  if (playerOpen && hudHidden) {
    if (k === 'Escape' || k === 'Backspace' || k === 'BrowserBack') {
      exitPlayer();
      if (e.preventDefault) e.preventDefault();
      return;
    }
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'Enter' || k === 'NumpadEnter') {
      showPlayerHud(true);
      if (e.preventDefault) e.preventDefault();
      return;
    }
  }
  if (k === 'ArrowLeft') { moveFocus('left'); if (e.preventDefault) e.preventDefault(); }
  else if (k === 'ArrowRight') { moveFocus('right'); if (e.preventDefault) e.preventDefault(); }
  else if (k === 'ArrowUp') { moveFocus('up'); if (e.preventDefault) e.preventDefault(); }
  else if (k === 'ArrowDown') { moveFocus('down'); if (e.preventDefault) e.preventDefault(); }
  else if (k === 'Enter' || k === 'NumpadEnter') { activateFocused(); if (e.preventDefault) e.preventDefault(); }
  else if (k === 'Escape' || k === 'Backspace' || k === 'BrowserBack') {
    if (langModalOpen) { closeLangModal(); if (e.preventDefault) e.preventDefault(); }
    else if (playerOpen) { exitPlayer(); if (e.preventDefault) e.preventDefault(); }
    else if (focusZone === 'countries') { setFocus('chips', activeChipIndex()); if (e.preventDefault) e.preventDefault(); }
    else if (focusZone === 'grid') { setFocus('chips', activeChipIndex()); if (e.preventDefault) e.preventDefault(); }
  }
}

document.addEventListener('keydown', onKey);
// Fallback for TV browsers that fire keypress (not keydown) for the
// remote OK button. The dedup above keeps one press from acting twice.
document.addEventListener('keypress', onKey);
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('resize', () => { cols = computeCols(); });
}
cols = computeCols();

// --- Feed cache: feedKey -> { rows, fetchedAt } (in-memory, 12h TTL) ---
const feedCache = new Map();
let hiddenSet = new Set();

async function loadHidden() {
  try {
    // ../hidden.json in the source tree (static/tv/); the build
    // rewrites it to hidden.json in docs/tv/ (copied there).
    const res = await fetch('../hidden.json', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.hidden || []);
    hiddenSet = new Set(list.map((h) => (h.feed || '') + '|' + (h.url || '')));
  } catch (e) { hiddenSet = new Set(); }
}

// Rows the user may actually see: https only, hidden rows removed,
// and (unless the TV browser plays HLS natively) the no-CORS hosts
// removed — hls.js cannot play them. Favorites are NOT filtered.
function visibleRows(rows) {
  const native = hasNativePlayer();
  const allowHttp = native && window.NativeTv.supportsHttp();
  const allowNoCors = native && window.NativeTv.supportsNoCors();
  return rows.filter((c) => {
    if (!allowHttp && c.tier !== 'https') return false;
    if (hiddenSet.has(c.feed + '|' + c.url)) return false;
    if (!allowNoCors && !NATIVE_HLS && isNoCorsUrl(c.url)) return false;
    return true;
  });
}

async function fetchFeedRows(feedKey) {
  const def = FEEDS[feedKey];
  if (!def) return [];
  const sources = def.sources || [{ key: feedKey, url: def.url }];
  const texts = {};
  await Promise.all(sources.map(async (src) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await fetch(src.url, { signal: ctrl.signal });
      if (!res.ok) throw new Error('playlist fetch failed: ' + res.status);
      texts[src.key] = await res.text();
    } catch (e) {
      console.warn('feed source failed', feedKey, src.key, e);
    } finally {
      clearTimeout(timer);
    }
  }));
  if (Object.keys(texts).length === 0) throw new Error('playlist fetch failed');
  return buildFeedRows(feedKey, texts);
}

// True when getFeedRows would answer from cache without a network
// fetch — loadFeed uses it to skip the skeleton on cached feeds.
function isFeedFresh(feedKey) {
  const cached = feedCache.get(feedKey);
  return !!cached && Date.now() - cached.fetchedAt < REFRESH_AFTER_S * 1000;
}

async function getFeedRows(feedKey, { force = false } = {}) {
  const now = Date.now();
  const cached = feedCache.get(feedKey);
  if (cached && !force && now - cached.fetchedAt < REFRESH_AFTER_S * 1000) return cached.rows;
  try {
    const rows = await fetchFeedRows(feedKey);
    feedCache.set(feedKey, { rows, fetchedAt: now });
    return rows;
  } catch (e) {
    if (cached) return cached.rows;
    throw e;
  }
}

// --- Favorites store: localStorage only (no Telegram on a TV) ---
function favsToJson() {
  return JSON.stringify([...favorites.values()]);
}

function favsFromJson(text) {
  try {
    const arr = JSON.parse(text || '[]');
    if (!Array.isArray(arr)) return new Map();
    return new Map(arr.filter((c) => c && c.id && c.url).map((c) => [c.id, c]));
  } catch (e) { return new Map(); }
}

function loadFavorites() {
  try { favorites = favsFromJson(localStorage.getItem(FAV_LS_KEY) || '[]'); }
  catch (e) { favorites = new Map(); }
}

function saveFavorites() {
  try { localStorage.setItem(FAV_LS_KEY, favsToJson()); } catch (e) { /* storage unavailable */ }
}

function toggleFav(c) {
  if (favorites.has(c.id)) favorites.delete(c.id);
  else favorites.set(c.id, { id: c.id, feed: c.feed, name: c.name, logo: c.logo || '', group: c.group || '', url: c.url, embed: c.embed || null });
  favBtn.textContent = favorites.has(c.id) ? '★' : '☆';
  favBtn.classList.toggle('fav', favorites.has(c.id));
  saveFavorites();
  if (currentFeed === 'fav') renderGrid();
}

function setStatus(text, isError) {
  statusEl.textContent = text;
  statusEl.classList.toggle('error', !!isError);
}

function setPlayerStatus(text, isError) {
  playerStatusEl.textContent = text;
  playerStatusEl.classList.toggle('error', !!isError);
}

function updateTvClock() {
  if (!tvClockEl) return;
  try {
    const now = new Date();
    const text = now.toLocaleTimeString(NUM_LOCALES[lang] || 'fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    tvClockEl.textContent = text;
    tvClockEl.setAttribute('datetime', now.toISOString());
  } catch (e) { /* ignore */ }
}

function renderHint() {
  if (!hintEl) return;
  const items = S('hintItems');
  if (!Array.isArray(items) || !items.length) {
    hintEl.textContent = S('hint');
    return;
  }
  hintEl.innerHTML = '';
  for (let i = 0; i < items.length; i++) {
    const pair = items[i];
    const span = document.createElement('span');
    span.className = 'hint-item';
    const kbd = document.createElement('kbd');
    kbd.textContent = pair[0];
    span.appendChild(kbd);
    span.appendChild(document.createTextNode(pair[1]));
    hintEl.appendChild(span);
  }
}

function applyLang(l) {
  if (!I18N[l]) l = 'fa';
  lang = l;
  document.documentElement.lang = l;
  document.documentElement.dir = RTL_LANGS.has(l) ? 'rtl' : 'ltr';
  document.title = S('brandTitle') + ' — ' + (l === 'fa' ? 'تلویزیون' : 'TV');
  document.getElementById('brandTitle').textContent = S('brandTitle');
  document.getElementById('brandSub').textContent = S('brandSub');
  backBtn.textContent = S('back');
  updateSleepBtn();
  altBtn.textContent = S('tryOther');
  if (errRetryBtn) errRetryBtn.textContent = S('retryLabel');
  if (errAltBtn) errAltBtn.textContent = S('altShort');
  if (errBackBtn) errBackBtn.textContent = S('back');
  if (audioLiveLabel) audioLiveLabel.textContent = S('radioLive');
  syncPlayPauseBtn();
  syncAspectBtn();
  if (exitBtn) exitBtn.setAttribute('aria-label', S('back'));
  renderHint();
  updateTvClock();
  if (searchInput) searchInput.placeholder = S('searchPh');
  if (searchClearBtn) { searchClearBtn.textContent = '✕ ' + S('searchClear'); searchClearBtn.setAttribute('aria-label', S('searchClear')); }
  if (langSelect) langSelect.value = l;
  if (langBtnText) {
    const opt = LANG_OPTIONS.find((o) => o.code === l) || LANG_OPTIONS[0];
    langBtnText.textContent = opt.flag + ' ' + opt.label;
  }
  if (langModalOpen) renderLangModal();
  if (!currentChannel) setStatus(S('statusPick'));
  try { localStorage.setItem(LANG_KEY, l); } catch (e) { /* storage unavailable */ }
  renderChips();
  if (viewMode === 'countries') renderCountriesGrid();
  else renderGrid();
}

function feedList() {
  return fetchableFeeds().map((key) => ({
    key,
    label: key === 'fas' ? S('fasLabel') : (key === 'radio' ? S('radioLabel') : FEEDS[key].label),
  }));
}

function countryFeedList() {
  return feedList().filter((f) => f.key !== 'radio');
}

const NAV_SVG = {
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7.5"></circle><line x1="20" y1="20" x2="16.4" y2="16.4"></line></svg>',
  countries: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><line x1="3.6" y1="9" x2="20.4" y2="9"></line><line x1="3.6" y1="15" x2="20.4" y2="15"></line><path d="M11.5 3a17 17 0 0 0 0 18"></path><path d="M12.5 3a17 17 0 0 1 0 18"></path></svg>',
  fav: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.4l-5.8 3.06 1.11-6.46-4.7-4.58 6.49-.94L12 2.6z"/></svg>',
  recent: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><polyline points="12 7 12 12 15.5 14"></polyline></svg>',
  radio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"></path><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"></path><circle cx="12" cy="12" r="2" fill="currentColor"></circle><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"></path><path d="M19.1 4.9C23 8.8 23 15.2 19.1 19.1"></path></svg>',
  tv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="13" rx="2.5"></rect><line x1="8" y1="21" x2="16" y2="21"></line></svg>',
};

function splitNavIconAndText(key, rawLabel) {
  const clean = String(rawLabel || '').trim();
  if (key === '__search__') return { svg: NAV_SVG.search, text: clean };
  if (key === '__countries__') return { svg: NAV_SVG.countries, text: clean };
  if (key === 'fav') return { svg: NAV_SVG.fav, text: clean.replace(/^⭐\s*/, '') };
  if (key === 'recent') return { svg: NAV_SVG.recent, text: clean.replace(/^▶\s*/, '') };
  if (key === 'radio') return { svg: NAV_SVG.radio, text: clean.replace(/^📻\s*/, '') };
  const spaceIdx = clean.indexOf(' ');
  if (spaceIdx > 0 && spaceIdx <= 6) {
    const head = clean.slice(0, spaceIdx);
    const tail = clean.slice(spaceIdx + 1).trim();
    if (/[^\w\u0600-\u06FF]/.test(head) && tail) {
      return { glyph: head, text: tail };
    }
  }
  return { svg: NAV_SVG.tv, text: clean };
}

function updateStageTitle() {
  if (!stageTitleEl) return;
  if (viewMode === 'countries') {
    stageTitleEl.textContent = S('countriesNav');
    return;
  }
  if (searchQuery.trim().length >= 2) {
    stageTitleEl.textContent = S('searchResults') + ' «' + searchQuery.trim() + '»';
    return;
  }
  if (currentFeed === 'fav') {
    stageTitleEl.textContent = splitNavIconAndText('fav', S('favChip')).text;
    return;
  }
  if (currentFeed === 'recent') {
    stageTitleEl.textContent = S('continueTitle');
    return;
  }
  const found = feedList().find((f) => f.key === currentFeed);
  if (found) {
    const parts = splitNavIconAndText(found.key, found.label);
    stageTitleEl.textContent = parts.glyph ? (parts.glyph + ' ' + parts.text) : parts.text;
  }
}

function makeNavItem(f) {
  const b = document.createElement('button');
  b.type = 'button';
  const searching = searchQuery.trim().length >= 2;
  let isActive = false;
  if (f.key === '__search__') {
    isActive = searching;
  } else if (f.key === '__countries__') {
    isActive = !searching && (viewMode === 'countries' || !isPrimarySidebarFeed(currentFeed));
  } else {
    isActive = !searching && viewMode === 'channels' && currentFeed === f.key;
  }
  b.className = 'chip' + (isActive ? ' active' : '');
  const parts = splitNavIconAndText(f.key, f.label);
  const inner = document.createElement('span');
  inner.className = 'chip-inner';
  const iconEl = document.createElement('span');
  iconEl.className = 'chip-icon';
  if (parts.svg) iconEl.innerHTML = parts.svg;
  else iconEl.textContent = parts.glyph || '';
  const textEl = document.createElement('span');
  textEl.className = 'chip-label';
  textEl.textContent = parts.text;
  inner.appendChild(iconEl);
  inner.appendChild(textEl);
  b.appendChild(inner);
  b._feedKey = f.key;
  b.addEventListener('click', () => {
    if (f.key === '__search__') {
      setFocus('search', 0);
      try { if (searchInput && searchInput.focus) searchInput.focus(); } catch (e) { /* stub */ }
      return;
    }
    if (f.key === '__countries__') {
      openCountriesView();
      return;
    }
    selectFeed(f.key);
  });
  return b;
}

// Fixed non-scrolling sidebar: only 6 top-level modular items so every item
// AND the bottom Language switcher fit simultaneously on 960x540dp with zero scroll.
function renderChips() {
  chipsEl.innerHTML = '';
  chipEls = [];
  const topItems = [
    { key: '__search__', label: S('searchNav') },
    { key: 'fas', label: S('fasLabel') },
    { key: '__countries__', label: S('countriesNav') },
    { key: 'radio', label: S('radioLabel') },
  ];
  topItems.forEach((f) => {
    const b = makeNavItem(f);
    chipsEl.appendChild(b);
    chipEls.push(b);
  });

  const divider = document.createElement('div');
  divider.className = 'nav-divider';
  divider.setAttribute('aria-hidden', 'true');
  chipsEl.appendChild(divider);

  const personalItems = [{ key: 'fav', label: S('favChip') }];
  if (watchHistory.length) {
    personalItems.push({ key: 'recent', label: '▶ ' + S('continueTitle') });
  }
  personalItems.forEach((f) => {
    const b = makeNavItem(f);
    chipsEl.appendChild(b);
    chipEls.push(b);
  });
  updateStageTitle();
}

// Dedicated Countries Catalog component rendered in the main 4-column stage
function renderCountriesGrid() {
  if (!countriesGridEl) return;
  countryItems = countryFeedList();
  countriesGridEl.innerHTML = '';
  countryEls = [];
  const frag = document.createDocumentFragment();
  for (let i = 0; i < countryItems.length; i++) {
    const item = countryItems[i];
    const parts = splitNavIconAndText(item.key, item.label);
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'country-tile' + (currentFeed === item.key ? ' active' : '');
    btn.dataset.feed = item.key;
    const flag = document.createElement('span');
    flag.className = 'country-flag';
    flag.setAttribute('aria-hidden', 'true');
    flag.textContent = parts.glyph || '🌐';
    const name = document.createElement('span');
    name.className = 'country-name';
    name.textContent = parts.text;
    btn.appendChild(flag);
    btn.appendChild(name);
    btn.addEventListener('click', () => selectCountryFeed(item.key));
    li.appendChild(btn);
    frag.appendChild(li);
    countryEls.push(btn);
  }
  countriesGridEl.appendChild(frag);
  countEl.textContent = countriesCountText(countryItems.length);
  updateStageTitle();
}

function openCountriesView() {
  viewMode = 'countries';
  if (gridEl) gridEl.hidden = true;
  if (emptyEl) emptyEl.hidden = true;
  if (countriesGridEl) countriesGridEl.hidden = false;
  setStatus('');
  renderChips();
  renderCountriesGrid();
  const activeIdx = Math.max(0, countryItems.findIndex((c) => c.key === currentFeed));
  lastCountryIndex = activeIdx;
  if (stageScrollEl) stageScrollEl.scrollTop = countriesScrollTop;
  setFocus('countries', activeIdx);
}

function closeCountriesView() {
  if (viewMode === 'countries' && stageScrollEl) {
    countriesScrollTop = stageScrollEl.scrollTop;
  }
  viewMode = 'channels';
  if (countriesGridEl) countriesGridEl.hidden = true;
  if (gridEl) gridEl.hidden = false;
}

function selectCountryFeed(key) {
  closeCountriesView();
  selectFeed(key);
}

function playIcon() {
  const s = document.createElement('span');
  s.className = 'tile-play';
  s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  return s;
}

// Quality badge on the card artwork (same data.js helpers as the phone app).
function qualityBadge(c) {
  const q = channelQuality(c);
  if (!q) return null;
  const b = document.createElement('span');
  b.className = 'quality-badge' + (q.height >= 720 ? ' hd' : '');
  b.textContent = q.label;
  b.setAttribute('aria-label', q.label);
  return b;
}

async function loadQualityMap() {
  try {
    // ../quality.json in the source tree; build rewrites to
    // quality.json in docs/tv/ (copied there, like hidden.json).
    const res = await fetch('../quality.json');
    if (!res.ok) return;
    setQualityMap(await res.json());
  } catch (e) { /* badges fall back to name markers only */ }
}

function makeTile(c) {
  const li = document.createElement('li');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'tile' + (currentChannel && currentChannel.id === c.id ? ' playing' : '');

  const media = document.createElement('div');
  media.className = 'tile-media';
  if (c.logo) {
    const wrap = document.createElement('div');
    wrap.className = 'tile-logo-wrap';
    const img = document.createElement('img');
    img.className = 'tile-logo';
    img.alt = displayChannelName(c);
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.src = c.logo;
    img.onerror = () => { wrap.replaceWith(playIcon()); };
    wrap.appendChild(img);
    media.appendChild(wrap);
  } else {
    media.appendChild(playIcon());
  }
  const badge = qualityBadge(c);
  if (badge) media.appendChild(badge);

  const body = document.createElement('div');
  body.className = 'tile-body';
  const name = document.createElement('div');
  name.className = 'tile-name';
  name.textContent = displayChannelName(c);
  nameRow.appendChild(name);
  const group = document.createElement('div');
  group.className = 'tile-group';
  group.textContent = c.group || '';
  body.appendChild(name);
  body.appendChild(group);
  // Badge on its own small row under the category (اخبار/موزیک…),
  // aligned with the text start — never beside the name.
  const badge = qualityBadge(c);
  if (badge) {
    const badgeRow = document.createElement('div');
    badgeRow.className = 'tile-badge-row';
    badgeRow.appendChild(badge);
    body.appendChild(badgeRow);
  }
  const epg = document.createElement('div');
  epg.className = 'tile-epg';
  epg.hidden = true;
  if (c.tvgId) epg.dataset.tvgid = c.tvgId;
  epg.dataset.name = c.name;
  body.appendChild(epg);

  const inner = document.createElement('div');
  inner.className = 'tile-inner';
  inner.appendChild(media);
  inner.appendChild(body);
  btn.appendChild(inner);
  btn.addEventListener('click', () => play(c));
  li.appendChild(btn);
  return { li, btn };
}

function syncPlayingTileClass() {
  const activeId = currentChannel ? currentChannel.id : '';
  for (let i = 0; i < tileEls.length; i++) {
    const c = channels[i];
    if (tileEls[i] && tileEls[i].classList) {
      tileEls[i].classList.toggle('playing', !!(c && activeId && c.id === activeId));
    }
  }
}

function appendRows(rows) {
  const frag = document.createDocumentFragment();
  rows.forEach((c) => {
    const t = makeTile(c);
    frag.appendChild(t.li);
    tileEls.push(t.btn);
  });
  gridEl.appendChild(frag);
}

// Skeleton placeholder tiles matching compact 4-column TV card geometry.
function appendSkeletonTiles() {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 12; i++) {
    const li = document.createElement('li');
    li.setAttribute('aria-hidden', 'true');
    const tile = document.createElement('div');
    tile.className = 'tile skel-tile';
    const inner = document.createElement('div');
    inner.className = 'tile-inner';
    const media = document.createElement('div');
    media.className = 'skel-media';
    const logo = document.createElement('div');
    logo.className = 'skel skel-logo';
    media.appendChild(logo);
    const body = document.createElement('div');
    body.className = 'tile-body';
    const line1 = document.createElement('div');
    line1.className = 'skel skel-line skel-w60';
    const line2 = document.createElement('div');
    line2.className = 'skel skel-line skel-w35';
    body.appendChild(line1);
    body.appendChild(line2);
    inner.appendChild(media);
    inner.appendChild(body);
    tile.appendChild(inner);
    li.appendChild(tile);
    frag.appendChild(li);
  }
  gridEl.appendChild(frag);
}

function renderGrid() {
  if (viewMode === 'countries') return;
  const phase = searchQuery.trim().length >= 2 ? searchPhase : feedPhase;
  gridEl.innerHTML = '';
  tileEls = [];
  emptyEl.hidden = channels.length !== 0 || phase !== 'ready';
  gridEl.setAttribute('aria-busy', phase === 'loading' ? 'true' : 'false');
  countEl.textContent = channels.length ? countText(channels.length) : '';
  updateStageTitle();
  renderedCount = Math.min(PAGE_SIZE, channels.length);
  hasMore = renderedCount < channels.length;
  if (phase === 'loading' && channels.length === 0) appendSkeletonTiles();
  else appendRows(channels.slice(0, renderedCount));
  fillEpgLines();
  renderFocus({ skipScroll: true });
}

function loadMoreRows() {
  if (renderedCount >= channels.length) { hasMore = false; return; }
  const next = channels.slice(renderedCount, renderedCount + PAGE_SIZE);
  renderedCount += next.length;
  hasMore = renderedCount < channels.length;
  appendRows(next);
  fillEpgLines();
}

function selectFeed(key) {
  if (!key) return;
  closeCountriesView();
  currentFeed = key;
  savedStageScrollTop = 0;
  lastGridIndex = 0;
  if (stageScrollEl) stageScrollEl.scrollTop = 0;
  // Selecting a feed ends any active search (same as the phone
  // app's chip click), so the grid phase tracks the feed load.
  searchQuery = '';
  searchPhase = 'ready';
  searchSeq++;
  if (searchTimer) { clearTimeout(searchTimer); searchTimer = null; }
  if (searchInput) searchInput.value = '';
  if (searchClearBtn) searchClearBtn.hidden = true;
  renderChips();
  loadFeed();
}

async function loadFeed() {
  setStatus(S('loading'));
  countEl.textContent = '';
  feedTotal = 0;
  renderedCount = 0;
  hasMore = false;
  try {
    if (currentFeed === 'recent') {
      channels = watchHistory.slice();
      feedTotal = channels.length;
      feedPhase = 'ready';
      setStatus(channels.length ? '' : S('noChannels'));
      renderGrid();
      setFocus('grid', 0);
      return;
    }
    if (currentFeed === 'fav') {
      channels = [...favorites.values()];
      feedTotal = channels.length;
      feedPhase = 'ready';
      setStatus(channels.length ? '' : S('noFav'));
      renderGrid();
      setFocus('grid', 0);
      return;
    }
    if (!isFeedFresh(currentFeed)) {
      // Uncached feed: clear the old tiles and show the skeleton
      // loader until the fetch lands. Cached feeds skip this so
      // switching back to them never flashes placeholders.
      feedPhase = 'loading';
      channels = [];
      renderGrid();
    }
    const rows = await getFeedRows(currentFeed);
    channels = visibleRows(rows);
    feedTotal = channels.length;
    feedPhase = 'ready';
    setStatus(channels.length ? '' : S('noChannels'));
    renderGrid();
    setFocus('grid', 0);
  } catch (e) {
    feedPhase = 'error';
    channels = [];
    setStatus(S('loadFail'), true);
    renderGrid();
  }
}


// --- Continue watching (history) ---
// Same localStorage key as the phone app. On TV it is a chip
// («ادامه‌ی تماشا») that shows the history in the grid — the D-pad
// flow stays identical to every other feed.
const HIST_KEY = 'msat_history_v1';
const HIST_CAP = 20;
let watchHistory = [];
try {
  const raw = JSON.parse(localStorage.getItem(HIST_KEY) || '[]');
  if (Array.isArray(raw)) watchHistory = raw.filter((c) => c && c.url && c.name);
} catch (e) { watchHistory = []; }

function pushHistory(c) {
  try {
    const hadHistory = watchHistory.length > 0;
    watchHistory = watchHistory.filter((x) => x.url !== c.url);
    watchHistory.unshift({ id: c.id, feed: c.feed, name: c.name, logo: c.logo || '', group: c.group || '', url: c.url, tvgId: c.tvgId || null, embed: c.embed || null, ts: Date.now() });
    if (watchHistory.length > HIST_CAP) watchHistory.length = HIST_CAP;
    try { localStorage.setItem(HIST_KEY, JSON.stringify(watchHistory)); } catch (e) { /* storage unavailable */ }
    if (!hadHistory) renderChips();
  } catch (e) { /* history must never break playback */ }
}

// --- Wake lock: keep the screen on while playing (no-op where
// unsupported; most TV browsers simply ignore it). ---
let wakeLock = null;
async function acquireWakeLock() {
  try {
    if (!navigator.wakeLock || wakeLock) return;
    wakeLock = await navigator.wakeLock.request('screen');
    if (wakeLock && wakeLock.addEventListener) {
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch (e) { wakeLock = null; }
}
function releaseWakeLock() {
  try { if (wakeLock) wakeLock.release(); } catch (e) { /* already gone */ }
  wakeLock = null;
}
video.addEventListener('loadstart', () => {
  if (playerOpen && !nativePlaying) setTvSpinner(true, 'connecting');
});
video.addEventListener('playing', () => {
  acquireWakeLock();
  tvPaused = false;
  hasRenderedFrame = true;
  setTvSpinner(false);
  hideTvError();
  syncPlayPauseBtn();
});
video.addEventListener('canplay', () => {
  if (playerOpen && !nativePlaying && !video.paused && video.readyState >= 3) {
    hasRenderedFrame = true;
    setTvSpinner(false);
  }
});
video.addEventListener('timeupdate', () => {
  if (playerOpen && !nativePlaying && !hasRenderedFrame && video.readyState >= 2 && !video.paused) {
    hasRenderedFrame = true;
    setTvSpinner(false);
  }
});
video.addEventListener('waiting', () => {
  if (playerOpen && !nativePlaying && currentChannel) {
    setTvSpinner(true, hasRenderedFrame ? 'buffering' : 'connecting');
  }
});
video.addEventListener('stalled', () => {
  if (playerOpen && !nativePlaying && currentChannel && !video.paused) {
    setTvSpinner(true, hasRenderedFrame ? 'buffering' : 'connecting');
  }
});
video.addEventListener('pause', () => {
  releaseWakeLock();
  if (playerOpen && !nativePlaying) {
    tvPaused = true;
    setTvSpinner(false);
    syncPlayPauseBtn();
    showPlayerHud(false);
  }
});
video.addEventListener('ended', () => {
  releaseWakeLock();
  setTvSpinner(false);
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !video.paused && currentChannel) acquireWakeLock();
});

// --- Sleep timer: off -> 15 -> 30 -> 60 -> 90 -> off. The button
// shows remaining mm:ss; on fire, playback stops and the player
// closes back to the grid. ---
const SLEEP_STEPS = [0, 15, 30, 60, 90];
let sleepIdx = 0;
let sleepEndsAt = 0;
let sleepTimer = null;
let sleepTicker = null;

function fmtRemaining(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
}

function updateSleepBtn() {
  if (!sleepBtn) return;
  sleepBtn.setAttribute('aria-label', S('sleepLabel'));
  sleepBtn.textContent = sleepEndsAt
    ? '⏰ ' + fmtRemaining(sleepEndsAt - Date.now())
    : '⏰ ' + S('sleepOff');
}

function clearSleep() {
  sleepIdx = 0;
  sleepEndsAt = 0;
  if (sleepTimer) { clearTimeout(sleepTimer); sleepTimer = null; }
  if (sleepTicker) { clearInterval(sleepTicker); sleepTicker = null; }
  updateSleepBtn();
}

function cycleSleep() {
  sleepIdx = (sleepIdx + 1) % SLEEP_STEPS.length;
  const mins = SLEEP_STEPS[sleepIdx];
  if (sleepTimer) { clearTimeout(sleepTimer); sleepTimer = null; }
  if (sleepTicker) { clearInterval(sleepTicker); sleepTicker = null; }
  if (!mins) { sleepEndsAt = 0; updateSleepBtn(); return; }
  sleepEndsAt = Date.now() + mins * 60 * 1000;
  sleepTicker = setInterval(updateSleepBtn, 1000);
  sleepTimer = setTimeout(() => {
    clearSleep();
    exitPlayer();
    setStatus(S('sleepDone'));
  }, mins * 60 * 1000);
  updateSleepBtn();
}
if (sleepBtn) sleepBtn.addEventListener('click', cycleSleep);

// Radio stations have no picture: show logo + name + live equalizer over the video.
function updateAudioOverlay(c) {
  if (!audioOverlay) return;
  if (c && c.feed === 'radio') {
    if (audioName) audioName.textContent = displayChannelName(c);
    if (audioLiveLabel) audioLiveLabel.textContent = S('radioLive');
    if (audioLogo) {
      audioLogo.onerror = () => { audioLogo.hidden = true; };
      if (c.logo) { audioLogo.src = c.logo; audioLogo.hidden = false; }
      else audioLogo.hidden = true;
    }
    audioOverlay.hidden = false;
  } else {
    audioOverlay.hidden = true;
  }
  syncAspectBtn();
}


// --- EPG (program guide) ---
// Two free XMLTV guides, fetched LAZILY (never on app load — first
// list render of a guide-bearing feed, or first play) and parsed
// with a targeted regex scan (no DOMParser over 3.7 MB of XML on a
// phone). Only programmes within [now-1h, now+48h] are kept.
// Sources (verified 2026-12-11, CORS *):
//  - sepehr.xml: IRIB nationals + provincials (46 channels, ~80 KB
//    on the wire). ~2-day window, refreshed about daily.
//  - persiana.xml: Persiana mains + MBC/Shahid block (~300 KB
//    wire, 9-day window, daily). Also gives the sa feed a bonus.
// NOT used: persiana final.xml.gz / irib.xml.gz (June-stale) and
// iptv-org's hosted EPG (404). Matching: tvg-id (strip @SD), else
// normalized Persian name (display-names from the XML itself plus
// a small alias map for digit forms). Placeholder titles
// (میان برنامه, آگهی, time blocks) are filtered — showing nothing
// beats showing «18:00 - 20:00». No guide exists for GEM / Iran
// International / BBC Persian / satellite channels; those rows
// simply get no line. Any fetch/parse failure degrades to no EPG.
const EPG_SOURCES = [
  'https://raw.githubusercontent.com/Samhouston010/sepehr-irib-epg/main/sepehr.xml',
  'https://raw.githubusercontent.com/Samhouston010/persiana-tv-epg/main/persiana.xml',
];
const EPG_ALIASES = {
  '1': 'IRIB1.ir', '2': 'IRIB2.ir', '3': 'IRIB3.ir', '4': 'IRIB4.ir',
  'تهران': 'TehranTV.ir', 'ورزش': 'VarzeshTV.ir', 'خبر': 'IRINN.ir',
  'خبر 2': 'IRINN2.ir', 'نسیم': 'Nasim.ir', 'افق': 'OfoghTV.ir',
  'آموزش': 'AmouzeshTV.ir', 'نمایش': 'NamayeshTV.ir',
  'مستند': 'IRIBMostanad.ir', 'سلامت': 'SalamatTV.ir',
  'پویا': 'PooyaTV.ir', 'امید': 'IRIBOmid.ir', 'فراتر': 'IRIBUHD.ir',
  'آی فیلم': 'iFilmPersian.ir', 'پرشیانا چین': 'China',
  'پرشیانا پادکست': 'Podcast', 'پرشیانا وویاژ': 'Voyage',
};
const EPG_PLACEHOLDERS = new Set([
  'میان برنامه', 'آگهی بازرگانی', 'آرم استیشن', 'آگهی',
  'TV guide is not available',
]);
let epgById = new Map(); // epgId -> [{start, stop, title}] sorted
let epgNameToId = new Map(); // normalized display name -> epgId
let epgFetchStarted = false;

function normalizeEpgName(name) {
  let n = String(name || '').toLowerCase()
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  n = n.replace(/^شبکه\s+/, '');
  const words = { 'یک': '1', 'دو': '2', 'سه': '3', 'چهار': '4', 'پنج': '5' };
  n = n.split(' ').map((w) => words[w] || w).join(' ');
  return n.trim();
}

function xmltvTime(s, offset) {
  // "20261210210723" + "+0000" -> epoch ms
  const y = +s.slice(0, 4), mo = +s.slice(4, 6) - 1, d = +s.slice(6, 8);
  const h = +s.slice(8, 10), mi = +s.slice(10, 12), sec = +s.slice(12, 14);
  const sign = offset[0] === '-' ? -1 : 1;
  const offMin = sign * ((+offset.slice(1, 3)) * 60 + (+offset.slice(3, 5)));
  return Date.UTC(y, mo, d, h, mi, sec) - offMin * 60000;
}

function decodeXmlEntities(t) {
  return String(t || '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&').trim();
}

function parseEpgXml(text) {
  const now = Date.now();
  const from = now - 3600 * 1000;
  const to = now + 48 * 3600 * 1000;
  // Channel display-names -> name matching (MBC Persia, provincials).
  const chRe = /<channel id="([^"]*)">([\s\S]*?)<\/channel>/g;
  let m;
  while ((m = chRe.exec(text)) !== null) {
    const id = m[1];
    if (!id) continue;
    const dn = /<display-name[^>]*>([^<]*)<\/display-name>/.exec(m[2]);
    if (!dn) continue;
    const key = normalizeEpgName(decodeXmlEntities(dn[1]));
    if (key && !epgNameToId.has(key)) epgNameToId.set(key, id);
  }
  const prRe = /<programme start="(\d{14}) ([+-]\d{4})" stop="(\d{14}) ([+-]\d{4})" channel="([^"]*)">\s*<title[^>]*>([^<]*)<\/title>/g;
  while ((m = prRe.exec(text)) !== null) {
    const id = m[5];
    if (!id) continue;
    const start = xmltvTime(m[1], m[2]);
    const stop = xmltvTime(m[3], m[4]);
    if (stop < from || start > to) continue;
    const title = decodeXmlEntities(m[6]);
    if (!title) continue;
    if (!epgById.has(id)) epgById.set(id, []);
    epgById.get(id).push({ start, stop, title });
  }
  for (const list of epgById.values()) list.sort((a, b) => a.start - b.start);
}

function isPlaceholderTitle(t) {
  return EPG_PLACEHOLDERS.has(t) || /^\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}$/.test(t);
}

function epgIdFor(c) {
  if (!c) return null;
  if (c.tvgId) {
    const id = String(c.tvgId).split('@')[0];
    if (epgById.has(id)) return id;
  }
  const key = normalizeEpgName(c.name);
  const alias = EPG_ALIASES[key];
  if (alias && epgById.has(alias)) return alias;
  const byName = epgNameToId.get(key);
  if (byName && epgById.has(byName)) return byName;
  return null;
}

function epgNowNext(c) {
  const id = epgIdFor(c);
  if (!id) return null;
  const list = epgById.get(id) || [];
  const now = Date.now();
  let cur = null;
  let next = null;
  for (const p of list) {
    if (isPlaceholderTitle(p.title)) continue;
    if (p.start <= now && now < p.stop) cur = p;
    else if (p.start > now && !next) next = p;
    if (cur && next) break;
  }
  if (!cur && !next) return null;
  return { now: cur, next };
}

function fmtEpgTime(ts) {
  try {
    return new Date(ts).toLocaleTimeString(NUM_LOCALES[lang] || 'fa-IR', { hour: '2-digit', minute: '2-digit' });
  } catch (e) { return ''; }
}

function epgLineText(c) {
  const nn = epgNowNext(c);
  if (!nn) return '';
  const parts = [];
  if (nn.now) parts.push(S('epgNow') + ': ' + nn.now.title);
  if (nn.next) parts.push(S('epgNext') + ' ' + fmtEpgTime(nn.next.start) + ': ' + nn.next.title);
  return parts.join(' • ');
}

function updateNpEpg(c) {
  if (!npEpgEl) return;
  const text = c ? epgLineText(c) : '';
  npEpgEl.textContent = text;
  npEpgEl.hidden = !text;
  if (c) ensureEpg();
}

function ensureEpg() {
  if (epgFetchStarted) return;
  epgFetchStarted = true;
  (async () => {
    for (const url of EPG_SOURCES) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 20000);
        let res;
        try { res = await fetch(url, { signal: ctrl.signal }); }
        finally { clearTimeout(timer); }
        if (!res || !res.ok) continue;
        parseEpgXml(await res.text());
        fillEpgLines();
        if (currentChannel) updateNpEpg(currentChannel);
      } catch (e) { /* no guide from this source — degrade silently */ }
    }
  })();
}


function fillEpgLines() {
  if (typeof document.querySelectorAll !== 'function') return;
  if (['fas', 'sa', 'ae', 'ar', 'fav', 'recent'].includes(currentFeed) || searchQuery.trim().length >= 2) ensureEpg();
  document.querySelectorAll('.tile-epg').forEach((el) => {
    const text = epgLineText({ tvgId: el.dataset.tvgid || null, name: el.dataset.name || '' });
    el.textContent = text;
    el.hidden = !text;
  });
}

// --- Player ---
// Native-playback attempt watchdog for no-CORS channels (same as
// the phone app): success is 'playing' or buffered data by the
// deadline; failure is an error, a play() rejection, or
// NATIVE_ATTEMPT_TIMEOUT_MS with no progress — then the fail state
// shows «منبع دیگه» focused. No VLC on TV. `let` so tests can
// shrink the window.
let NATIVE_ATTEMPT_TIMEOUT_MS = 8000;
let nativeAttempt = null; // { timer } of the in-flight attempt
function clearNativeAttempt() {
  if (nativeAttempt) { clearTimeout(nativeAttempt.timer); nativeAttempt = null; }
}

// Dormant iframe-embed player (same mechanism as the phone app):
// only used if a channel row ever carries an embed URL. The iframe
// is never focused programmatically, so the D-pad focus model is
// untouched; note a clicked/focused iframe can swallow remote keys
// (known limitation of a dormant path).
function channelEmbedUrl(c) {
  return (c && typeof c.embed === 'string' && /^https:\/\//i.test(c.embed)) ? c.embed : null;
}
function showEmbedPlayer(c) {
  if (!embedFrame) return;
  video.hidden = true;
  embedFrame.src = channelEmbedUrl(c);
  embedFrame.hidden = false;
}
function hideEmbedPlayer() {
  if (!embedFrame || embedFrame.hidden) return;
  embedFrame.hidden = true;
  embedFrame.removeAttribute('src');
  video.hidden = false;
}

// Full reset before every channel switch (same reason as the phone
// app: a failed load leaves the <video> element in an error state
// and every later play() rejects until the element is reset).
function setTvSpinner(on, mode) {
  if (!tvSpinner) return;
  if (on && tvSpinnerText) {
    tvSpinnerText.textContent = mode === 'buffering' ? S('buffering') : S('connecting');
  }
  tvSpinner.hidden = !on;
}

function hideTvError() {
  if (tvErrorCard) tvErrorCard.hidden = true;
}

function showTvError(msg) {
  setTvSpinner(false);
  if (tvErrorTitle) tvErrorTitle.textContent = currentChannel ? displayChannelName(currentChannel) : S('brandTitle');
  if (tvErrorMsg) tvErrorMsg.textContent = msg || S('playFailShort');
  if (errRetryBtn) errRetryBtn.textContent = S('retryLabel');
  if (errAltBtn) errAltBtn.textContent = S('altShort');
  if (errBackBtn) errBackBtn.textContent = S('back');
  if (tvErrorCard) tvErrorCard.hidden = false;
}

function hideZapOsd() {
  if (zapTimer) { clearTimeout(zapTimer); zapTimer = null; }
  if (zapOsd) zapOsd.hidden = true;
}

function showZapOsd(channel, numIndex) {
  if (!zapOsd || !channel) return;
  if (zapTimer) { clearTimeout(zapTimer); zapTimer = null; }
  if (zapNum) zapNum.textContent = numIndex > 0 ? '#' + numIndex : '';
  if (zapName) zapName.textContent = displayChannelName(channel);
  zapOsd.hidden = false;
  zapTimer = setTimeout(() => { if (zapOsd) zapOsd.hidden = true; }, 2400);
}

function syncPlayPauseBtn() {
  if (!playPauseBtn) return;
  playPauseBtn.textContent = tvPaused ? '▶' : '⏸';
  playPauseBtn.setAttribute('aria-label', tvPaused ? S('playLabel') : S('pauseLabel'));
}

function toggleTvPlayPause() {
  if (!playerOpen || !currentChannel) return;
  if (hasNativePlayer() && nativePlaying) {
    tvPaused = !tvPaused;
    window.NativeTv.togglePlayPause();
  } else {
    if (video.paused) {
      tvPaused = false;
      video.play().catch(() => {});
    } else {
      tvPaused = true;
      video.pause();
    }
  }
  syncPlayPauseBtn();
  showPlayerHud(!tvPaused);
}

function syncAspectBtn() {
  if (!aspectBtn) return;
  const mode = ASPECT_MODES[aspectIdx];
  const label = mode === 'zoom' ? S('aspectZoom') : (mode === 'fill' ? S('aspectFill') : S('aspectFit'));
  aspectBtn.textContent = label;
  aspectBtn.setAttribute('aria-label', S('aspectLabel') + ': ' + label);
  aspectBtn.hidden = !!(currentChannel && currentChannel.feed === 'radio');
}

function applyAspectMode() {
  const mode = ASPECT_MODES[aspectIdx];
  const cssFit = mode === 'zoom' ? 'cover' : (mode === 'fill' ? 'fill' : 'contain');
  if (video) video.style.objectFit = cssFit;
  if (hasNativePlayer()) window.NativeTv.setResizeMode(mode);
  syncAspectBtn();
}

function cycleAspectMode() {
  aspectIdx = (aspectIdx + 1) % ASPECT_MODES.length;
  applyAspectMode();
}

function resetPlayer() {
  nativePlaying = false;
  tvPaused = false;
  setTvSpinner(false);
  hideTvError();
  syncPlayPauseBtn();
  try { document.documentElement.classList.remove('native-playing'); } catch (e) { /* ignore */ }
  if (hasNativePlayer()) {
    window.NativeTv.stop();
  }
  const prevOnErr = video.onerror;
  video.onerror = null;
  try { video.pause(); } catch (e) { /* already paused */ }
  if (hls) { try { hls.destroy(); } catch (e) { /* already dead */ } hls = null; }
  video.removeAttribute('src');
  video.load();
  if (playerOpen) video.onerror = prevOnErr;
}

const HUD_HIDE_MS = 4000;
let hudHidden = false;
let hudTimer = null;
let playerErrorPinned = false;

function clearHudTimer() {
  if (hudTimer) {
    clearTimeout(hudTimer);
    hudTimer = null;
  }
}

function hidePlayerHud() {
  clearHudTimer();
  if (!playerOpen || playerErrorPinned || tvPaused) return;
  if (currentChannel && currentChannel.feed === 'radio') return;
  hudHidden = true;
  if (playerOverlay && playerOverlay.classList) playerOverlay.classList.add('hud-hidden');
}

function showPlayerHud(autoHide = true) {
  clearHudTimer();
  hudHidden = false;
  if (playerOverlay && playerOverlay.classList) playerOverlay.classList.remove('hud-hidden');
  if (playerOpen && autoHide && !playerErrorPinned && !tvPaused && !(currentChannel && currentChannel.feed === 'radio')) {
    hudTimer = setTimeout(() => hidePlayerHud(), HUD_HIDE_MS);
  }
}

function openPlayer() {
  playerOpen = true;
  playerErrorPinned = false;
  hideTvError();
  playerOverlay.hidden = false;
  showPlayerHud(true);
}

// --- Fullscreen (top-right ⛶, mirror of the top-left ✕) ---
// Three layers, because each one fails somewhere (Reza's Android
// TV, 2026-12-13: ⛶ did nothing at all — Capacitor's default
// BridgeWebChromeClient.onShowCustomView() instantly calls
// callback.onCustomViewHidden(), cancelling element fullscreen
// before it starts; patch-android.mjs now installs a subclass
// that really shows the custom view):
//   1. real fullscreen on the player overlay (bar + corner
//      buttons stay reachable),
//   2. real fullscreen on the <video> (engines that only allow
//      media fullscreen; webkit prefix for old TV WebViews),
//   3. pseudo-fullscreen: a class that hides the bar + corner
//      buttons so the video fills the viewport. Always works.
// A watchdog covers engines that neither reject nor enter
// fullscreen (silent no-op): if no fullscreenElement appears
// shortly after a request, the next layer is tried.
let pseudoFullscreen = false;
let fsAttempt = 0;        // generation guard for async fallbacks
let fsPending = false;    // a real-fullscreen request is in flight
let controlsTimer = null; // auto-hide timer (fullscreen only)
let controlsHidden = false;

function isRealFullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}
function isFullscreen() {
  return isRealFullscreen() || pseudoFullscreen;
}
function updateFullscreenBtn() {
  if (!fullscreenBtn) return;
  const on = isFullscreen();
  fullscreenBtn.classList.toggle('is-fullscreen', on);
  fullscreenBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
}

// Controls auto-hide after 3s idle in (pseudo-)fullscreen; any
// D-pad key brings them back (first press only shows, see onKey).
function showControls() {
  controlsHidden = false;
  if (playerOverlay && playerOverlay.classList) {
    playerOverlay.classList.remove('controls-hidden');
  }
  if (controlsTimer) { clearTimeout(controlsTimer); controlsTimer = null; }
  if (playerOpen && isFullscreen()) {
    controlsTimer = setTimeout(() => {
      controlsTimer = null;
      if (playerOpen && isFullscreen()) {
        controlsHidden = true;
        if (playerOverlay && playerOverlay.classList) {
          playerOverlay.classList.add('controls-hidden');
        }
      }
    }, 3000);
  }
}

function enterPseudoFullscreen() {
  fsPending = false;
  pseudoFullscreen = true;
  if (playerOverlay && playerOverlay.classList) {
    playerOverlay.classList.add('pseudo-fullscreen');
  }
  updateFullscreenBtn();
  showControls();
}

function exitPseudoFullscreen() {
  pseudoFullscreen = false;
  if (playerOverlay && playerOverlay.classList) {
    playerOverlay.classList.remove('pseudo-fullscreen');
  }
  updateFullscreenBtn();
  showControls();
}

function resetFullscreenState() {
  fsAttempt++;
  fsPending = false;
  pseudoFullscreen = false;
  controlsHidden = false;
  if (controlsTimer) { clearTimeout(controlsTimer); controlsTimer = null; }
  if (playerOverlay && playerOverlay.classList) {
    playerOverlay.classList.remove('pseudo-fullscreen');
    playerOverlay.classList.remove('controls-hidden');
  }
  updateFullscreenBtn();
}

function exitFullscreen() {
  fsAttempt++;
  fsPending = false;
  if (pseudoFullscreen) { exitPseudoFullscreen(); return; }
  try {
    const p = document.exitFullscreen ? document.exitFullscreen()
      : (document.webkitExitFullscreen && document.webkitExitFullscreen());
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* not fullscreen */ }
  showControls();
}

// Try one fullscreen request; on rejection, throw, missing API,
// or a silent no-op (watchdog), run `next`.
function tryFullscreenRequest(el, gen, next) {
  if (!el) { next(); return; }
  const req = el.requestFullscreen || el.webkitRequestFullscreen
    || el.webkitEnterFullscreen;
  if (!req) { next(); return; }
  let settled = false;
  const fail = () => {
    if (settled || gen !== fsAttempt || !playerOpen) return;
    settled = true;
    next();
  };
  try {
    const p = req.call(el);
    if (p && p.catch) p.catch(fail);
  } catch (e) { fail(); return; }
  // Silent no-op watchdog: some WebViews resolve (or return
  // undefined) without ever entering fullscreen.
  setTimeout(() => {
    if (gen !== fsAttempt || !playerOpen) return;
    if (!isRealFullscreen()) fail();
  }, 800);
}

function toggleFullscreen() {
  if (isFullscreen()) { exitFullscreen(); return; }
  if (fsPending) {
    // Second press while a request is in flight cancels it.
    fsAttempt++;
    fsPending = false;
    return;
  }
  fsPending = true;
  const gen = ++fsAttempt;
  tryFullscreenRequest(playerOverlay, gen, () => {
    tryFullscreenRequest(video, gen, () => {
      if (gen === fsAttempt && playerOpen) enterPseudoFullscreen();
    });
  });
}

function onFullscreenChange() {
  if (isRealFullscreen()) {
    // Real fullscreen landed: cancel pending fallbacks and start
    // the controls auto-hide countdown.
    fsAttempt++;
    fsPending = false;
  }
  updateFullscreenBtn();
  showControls();
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);
}

function exitPlayer() {
  if (!playerOpen) return;
  playSeq++;
  currentFail = null;
  video.onplaying = null;
  video.onerror = null;
  clearHudTimer();
  hideZapOsd();
  setTvSpinner(false);
  hideTvError();
  hudHidden = false;
  playerErrorPinned = false;
  tvPaused = false;
  hasRenderedFrame = false;
  if (playerOverlay && playerOverlay.classList) playerOverlay.classList.remove('hud-hidden');
  playerOpen = false;
  resetPlayer();
  if (audioOverlay) audioOverlay.hidden = true;
  playerOverlay.hidden = true;
  altBtn.hidden = true;
  setPlayerStatus('');
  lastGridIndex = Math.max(0, Math.min(lastGridIndex, Math.max(0, tileEls.length - 1)));
  // Restore exact browse scroll position without rebuilding the channel grid!
  if (stageScrollEl) stageScrollEl.scrollTop = savedStageScrollTop;
  const zappedAway = lastGridIndex !== openedGridIndex;
  setFocus('grid', lastGridIndex, { skipScroll: !zappedAway });
}

// --- Playback quality (variant URLs — works on every player) ---
// Same approach as the phone app: fetch the master playlist, parse
// the variant URLs, and RELOAD the player with the chosen variant's
// direct URL (Auto = the master URL). Works on every player,
// including a TV browser with native HLS (which has no level API).
// Single-bitrate streams and failed playlist fetches hide the
// button — there is no server-side transcoding, the selector only
// picks among the variants the stream itself offers.
// qualityLevels: [{height, url}] deduplicated by height, high→low.
// qualitySel: 0 = Auto (the master URL), 1..n = qualityLevels[sel-1].
let qualityLevels = [];
let qualitySel = 0;

function qualityLabel() {
  if (qualitySel === 0) return S('qualityAuto');
  return qualityLevels[qualitySel - 1].height + 'p';
}

function updateQualityBtn() {
  if (!qualityBtn) return;
  if (qualityLevels.length <= 1) {
    qualityBtn.hidden = true;
  } else {
    qualityBtn.hidden = false;
    qualityBtn.textContent = qualityLabel();
  }
  // Re-anchor D-pad focus: showing/hiding this button shifts the
  // playerBtns() array, which would otherwise move the focus ring
  // to a different button without the user pressing anything. Keep
  // the ring on the same element; if it was the quality button
  // itself, fall back to Back.
  if (playerOpen && focusZone === 'player' && focusedEl) {
    const idx = playerBtns().indexOf(focusedEl);
    focusIndex = idx >= 0 ? idx : playerBtns().indexOf(backBtn);
    renderFocus();
  }
}

function resetQuality() {
  qualityLevels = [];
  qualitySel = 0;
  if (qualityBtn) qualityBtn.hidden = true;
}

// Parse a master playlist into [{height, url}]. Each
// #EXT-X-STREAM-INF line carries a RESOLUTION; the variant playlist
// URI is the next non-comment line after it (often relative —
// resolved against the master playlist URL).
function parseMasterPlaylist(text, masterUrl) {
  const byHeight = new Map();
  try {
    const lines = String(text).split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line.startsWith('#EXT-X-STREAM-INF')) continue;
      const m = /RESOLUTION=\d+x(\d+)/.exec(line);
      if (!m) continue;
      const height = parseInt(m[1], 10);
      if (!height || height <= 0 || byHeight.has(height)) continue;
      let uri = null;
      for (let j = i + 1; j < lines.length; j++) {
        const t = lines[j].trim();
        if (!t) continue;
        if (t.startsWith('#')) continue;
        uri = t;
        break;
      }
      if (!uri) continue;
      let abs;
      try { abs = new URL(uri, masterUrl).href; } catch (e) { continue; }
      byHeight.set(height, abs);
    }
  } catch (e) { return []; }
  return [...byHeight.entries()]
    .map(([height, url]) => ({ height, url }))
    .sort((a, b) => b.height - a.height);
}

// Fetch the master playlist and learn its variants. Runs in the
// background after play() starts; a failure (CORS, network,
// timeout, not a master playlist) just means no quality choice.
async function fetchQualityLevels(masterUrl, seq) {
  qualityLevels = [];
  qualitySel = 0;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    let res;
    try {
      res = await fetch(masterUrl, { signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
    }
    if (!res || !res.ok) return;
    const text = await res.text();
    if (seq !== playSeq) return; // stale: the user already switched channel
    qualityLevels = parseMasterPlaylist(text, masterUrl);
  } catch (e) {
    qualityLevels = [];
  }
  if (seq === playSeq) updateQualityBtn();
}

// The fail/playing handlers of the current play() — loadStream
// routes its errors through them, so a variant reload fails (and
// recovers) exactly like the original play (same message, same
// «منبع دیگه» button).
let currentFail = null;
let currentPlaying = null;

// Per-load event attribution (same as the phone app): handlers are
// installed before the resource is assigned and only accept an
// error once THIS load's loadstart has fired (a stale error queued
// by the previous channel/reset dispatches first and is ignored),
// or when the element is terminally no-source for exactly this URL.
function normalizedMediaUrl(url) {
  try { return new URL(url, location.href).href; } catch (e) { return String(url || ''); }
}
function isActiveLoad(load) {
  return !!load && activeLoad === load && load.seq === playSeq;
}
function failLoad(load, msg) {
  if (isActiveLoad(load) && currentFail) currentFail(msg);
}
function beginLoad(url, seq, nativeSrc) {
  if (activeLoad && activeLoad.onLoadStart && video.removeEventListener) {
    video.removeEventListener('loadstart', activeLoad.onLoadStart);
  }
  const load = {
    id: ++loadSeq,
    seq,
    url: normalizedMediaUrl(url),
    nativeSrc: !!nativeSrc,
    armed: false,
    onLoadStart: null,
  };
  activeLoad = load;
  load.onLoadStart = () => {
    if (video.removeEventListener) video.removeEventListener('loadstart', load.onLoadStart);
    if (activeLoad === load) load.armed = true;
  };
  if (video.addEventListener) video.addEventListener('loadstart', load.onLoadStart);
  video.onplaying = () => {
    if (!isActiveLoad(load)) return;
    if (!load.armed && video.readyState < 3) return;
    load.armed = true;
    if (currentPlaying) currentPlaying();
  };
  video.onerror = () => {
    if (!isActiveLoad(load)) return;
    if (!load.armed) {
      const terminalForThisUrl = !!video.error && video.networkState === 3
        && (!load.nativeSrc
          || normalizedMediaUrl(video.currentSrc || video.src) === load.url);
      if (!terminalForThisUrl) return;
    }
    failLoad(load, S('playFail'));
  };
  return load;
}

// Loads a stream URL into the <video> element — native HLS where
// the TV browser supports it, hls.js elsewhere, direct otherwise.
// Shared by play() (the master URL) and cycleQuality() (a variant
// URL, or the master URL for Auto).
function loadStream(url, seq) {
  if (hasNativePlayer()) {
    nativePlaying = true;
    try { document.documentElement.classList.add('native-playing'); } catch (e) { /* ignore */ }
    const isRadio = !!(currentChannel && currentChannel.feed === 'radio');
    window.NativeTv.play({
      url,
      title: currentChannel ? displayChannelName(currentChannel) : '',
      subtitle: (currentChannel && currentChannel.group) || '',
      logo: (currentChannel && currentChannel.logo) || '',
      audioOnly: isRadio,
      isTv: true,
      bounds: { x: 0, y: 0, width: 0, height: 0, visible: !isRadio, fullscreen: true, behindWebView: true },
    }).catch(() => {
      if (seq === playSeq && currentFail) currentFail(S('playFail'));
    });
    return;
  }
  const isHls = url.toLowerCase().includes('.m3u8');
  const useHls = isHls && !NATIVE_HLS && window.Hls && window.Hls.isSupported();
  // Token + handlers first, resource second (see beginLoad).
  const load = beginLoad(url, seq, !useHls);
  const failShort = () => failLoad(load, S('playFailShort'));
  if (isHls && NATIVE_HLS) {
    video.src = url;
    video.load();
    if (isNoCorsUrl(url)) {
      // No-CORS channel on the native stack: judge the attempt with
      // a watchdog (some TV browsers hang silently instead of
      // erroring) so the user lands on «منبع دیگه», not on a frozen
      // «در حال پخش…» forever.
      const attempt = { timer: null };
      nativeAttempt = attempt;
      const onPlaying = () => {
        if (video.removeEventListener) video.removeEventListener('playing', onPlaying);
        if (nativeAttempt === attempt && isActiveLoad(load)) clearNativeAttempt();
      };
      if (video.addEventListener) video.addEventListener('playing', onPlaying);
      attempt.timer = setTimeout(() => {
        if (video.removeEventListener) video.removeEventListener('playing', onPlaying);
        if (nativeAttempt === attempt) nativeAttempt = null;
        if (!isActiveLoad(load)) return;
        if (video.readyState >= 3) return; // buffered = it works
        failLoad(load, S('playFail'));
      }, NATIVE_ATTEMPT_TIMEOUT_MS);
      video.play().catch(() => {
        if (!isActiveLoad(load)) return;
        clearNativeAttempt();
        failLoad(load, S('playFail'));
      });
    } else {
      video.play().catch(failShort);
    }
  } else if (useHls) {
    hls = new window.Hls({ maxBufferLength: 30 });
    const inst = hls;
    hls.loadSource(url);
    hls.attachMedia(video);
    hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
      if (!isActiveLoad(load)) return;
      video.play().catch(() => {});
    });
    hls.on(window.Hls.Events.ERROR, (_e, data) => {
      if (data.fatal && isActiveLoad(load)) {
        failLoad(load, S('playFail'));
        try { inst.destroy(); } catch (e) { /* already dead */ }
        if (hls === inst) hls = null;
      }
    });
  } else {
    video.src = url;
    video.load();
    video.play().catch(failShort);
  }
}

function cycleQuality() {
  if (qualityLevels.length <= 1 || !currentChannel) return;
  qualitySel = (qualitySel + 1) % (qualityLevels.length + 1);
  updateQualityBtn();
  if (hasNativePlayer() && nativePlaying) {
    const targetHeight = qualitySel === 0 ? 0 : qualityLevels[qualitySel - 1].height;
    window.NativeTv.setQuality(targetHeight);
    return;
  }
  // Reload the player with the chosen variant (or the master URL
  // for Auto). A variant playlist is single-bitrate, so it plays
  // fine on any player — native HLS included.
  const url = qualitySel === 0 ? currentChannel.url : qualityLevels[qualitySel - 1].url;
  setPlayerStatus(S('playing'));
  resetPlayer();
  loadStream(url, playSeq);
}

function play(c, keepTried) {
  const seq = ++playSeq;
  const idxInGrid = channels.findIndex((x) => x.id === c.id);
  const resolvedIdx = idxInGrid >= 0 ? idxInGrid : lastGridIndex;
  if (!playerOpen) {
    savedStageScrollTop = stageScrollEl ? stageScrollEl.scrollTop : 0;
    openedGridIndex = resolvedIdx;
  }
  currentChannel = c;
  lastGridIndex = Math.max(0, resolvedIdx);
  hasRenderedFrame = false;
  if (keepTried) triedUrls.add(c.url);
  else triedUrls = new Set([c.url]);
  altBtn.hidden = true;
  npNameEl.textContent = displayChannelName(c);
  npGroupEl.textContent = c.group || '';
  const sepEl = document.querySelector('.np-sep');
  if (sepEl) sepEl.hidden = !c.group;
  favBtn.textContent = favorites.has(c.id) ? '★' : '☆';
  favBtn.classList.toggle('fav', favorites.has(c.id));
  openPlayer();
  pushHistory(c);
  updateAudioOverlay(c);
  updateNpEpg(c);
  setPlayerStatus(S('connecting'));
  resetQuality();
  setFocus('player', playerBtns().indexOf(backBtn)); // default focus: Back
  // Update active playing indicator in-place without rebuilding DOM or resetting scroll!
  syncPlayingTileClass();
  resetPlayer();
  setTvSpinner(true, 'connecting');
  applyAspectMode();
  const url = c.url;
  const isHls = url.toLowerCase().includes('.m3u8');
  // Dormant iframe embed: the network's official player page owns
  // playback; no stream is loaded into the video element.
  if (channelEmbedUrl(c)) {
    currentFail = null;
    currentPlaying = null;
    if (audioOverlay) audioOverlay.hidden = true;
    showEmbedPlayer(c);
    setPlayerStatus(S('nowPlaying') + c.name);
    return;
  }
  let failed = false;
  const fail = (msg) => {
    if (seq !== playSeq || !playerOpen) return;
    playerErrorPinned = true;
    showTvError(msg);
    showPlayerHud(false);
    setPlayerStatus(msg, true);
    altBtn.hidden = false;
    setFocus('player', playerBtns().indexOf(altBtn));
  };
  currentFail = fail;
  loadStream(url, seq);
  if (isHls) fetchQualityLevels(url, seq);
  video.onplaying = () => {
    if (seq !== playSeq || !playerOpen) return;
    playerErrorPinned = false;
    tvPaused = false;
    hasRenderedFrame = true;
    setTvSpinner(false);
    hideTvError();
    altBtn.hidden = true;
    syncPlayPauseBtn();
    setPlayerStatus(S('nowPlaying') + c.name);
    setFocus('player', playerBtns().indexOf(backBtn));
    showPlayerHud(true);
  };
  video.onerror = () => {
    if (seq !== playSeq || !playerOpen) return;
    fail(S('playFail'));
  };
}

// Client-side search across ALL feeds (same as the phone app).
const SEARCH_CAP = 200;
const SEARCH_CONCURRENCY = 6;

function searchRows(rows, q) {
  const needle = q.toLowerCase();
  const out = [];
  for (const c of rows) {
    if (c.name.toLowerCase().includes(needle)) out.push(c);
  }
  return out;
}

async function searchAllClient(q, { onProgress } = {}) {
  const needle = q.trim().toLowerCase();
  if (needle.length < 2) return [];
  const keys = fetchableFeeds();
  const seen = new Set();
  const matches = [];
  const addRows = (rows) => {
    for (const c of visibleRows(rows)) {
      if (seen.has(c.url)) continue;
      if (!c.name.toLowerCase().includes(needle)) continue;
      seen.add(c.url);
      matches.push(c);
    }
    matches.sort((a, b) => a.name.localeCompare(b.name, 'fa'));
    if (matches.length > SEARCH_CAP) matches.length = SEARCH_CAP;
    if (onProgress) onProgress(matches.slice());
  };
  for (const k of keys) {
    const cached = feedCache.get(k);
    if (cached) addRows(cached.rows);
  }
  if (onProgress) onProgress(matches.slice());
  const pending = keys.filter((k) => !feedCache.has(k));
  let idx = 0;
  const workers = Array.from({ length: Math.min(SEARCH_CONCURRENCY, pending.length) }, async () => {
    while (idx < pending.length) {
      const key = pending[idx++];
      try {
        const rows = await getFeedRows(key);
        addRows(rows);
      } catch (e) { /* a failed feed just contributes nothing */ }
    }
  });
  await Promise.all(workers);
  return matches;
}

// --- Search form ---
// Typing in the field (≥2 chars) searches ALL feeds via
// searchAllClient and shows the results in the grid. Clearing the
// field restores the current feed. Debounced 400ms so a slow
// on-screen keyboard does not fire a search per keystroke.
async function runSearch(q) {
  const seq = ++searchSeq;
  const query = (q || '').trim();
  searchQuery = query;
  if (searchClearBtn) searchClearBtn.hidden = query.length === 0;
  if (query.length < 2) {
    searchPhase = 'ready';
    if (searchQuery === '') {
      if (viewMode === 'countries') renderCountriesGrid();
      else loadFeed();
    }
    return;
  }
  closeCountriesView();
  renderChips();
  setStatus(S('searching'));
  searchPhase = 'loading';
  if (channels.length === 0) renderGrid();
  const results = await searchAllClient(query);
  if (seq !== searchSeq) return; // a newer search superseded this one
  channels = results;
  feedTotal = results.length;
  searchPhase = 'ready';
  setStatus(results.length ? '' : S('noChannels'));
  renderGrid();
  setFocus('grid', 0);
}

function clearSearch() {
  searchQuery = '';
  searchPhase = 'ready';
  searchSeq++;
  if (searchTimer) { clearTimeout(searchTimer); searchTimer = null; }
  if (searchInput) searchInput.value = '';
  if (searchClearBtn) searchClearBtn.hidden = true;
  loadFeed();
  setFocus('search', 0);
}

function onSearchInput() {
  const q = searchInput ? searchInput.value : '';
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => runSearch(q), 400);
}

if (searchInput) {
  searchInput.addEventListener('input', onSearchInput);
  searchInput.addEventListener('change', onSearchInput);
  // When the user finishes typing and leaves the field (remote Back
  // or Done on the on-screen keyboard), move D-pad focus back to the
  // search zone so navigation continues from the field.
  searchInput.addEventListener('blur', () => {
    if (!playerOpen) setFocus('search', 0);
  });
}
if (searchClearBtn) searchClearBtn.addEventListener('click', clearSearch);

// «منبع دیگه»: search by channel name, play the first source whose
// URL hasn't already failed for this channel. Same as the phone app
// (including the entry.rows fix — feedCache values are {rows,
// fetchedAt} objects, and the whole body is wrapped in try/catch so
// an error shows «منبع دیگه‌ای پیدا نشد» instead of hanging).
async function tryAlternate() {
  if (!currentChannel) return;
  setPlayerStatus(S('searching'));
  const name = currentChannel.name;
  const pick = (list) => (list || []).find((x) => x.url !== currentChannel.url && !triedUrls.has(x.url));
  let alt = null;
  try {
    for (const entry of feedCache.values()) {
      alt = pick(searchRows(visibleRows(entry.rows), name));
      if (alt) break;
    }
    if (!alt) {
      const all = await searchAllClient(name);
      alt = pick(all);
    }
  } catch (e) { /* fall through to altNone */ }
  if (alt) play(alt, true);
  else setPlayerStatus(S('altNone'), true);
}

altBtn.addEventListener('click', () => { tryAlternate(); });
if (playPauseBtn) playPauseBtn.addEventListener('click', () => { toggleTvPlayPause(); });
if (aspectBtn) aspectBtn.addEventListener('click', () => { cycleAspectMode(); showPlayerHud(true); });
if (errRetryBtn) errRetryBtn.addEventListener('click', () => { if (currentChannel) play(currentChannel, true); });
if (errAltBtn) errAltBtn.addEventListener('click', () => { tryAlternate(); });
if (errBackBtn) errBackBtn.addEventListener('click', () => { exitPlayer(); });
favBtn.addEventListener('click', () => { if (currentChannel) toggleFav(currentChannel); });
qualityBtn.addEventListener('click', () => { cycleQuality(); });
backBtn.addEventListener('click', () => { exitPlayer(); });
exitBtn.addEventListener('click', () => { exitPlayer(); });
if (fullscreenBtn) fullscreenBtn.addEventListener('click', () => { toggleFullscreen(); });
if (langBtn) {
  langBtn.addEventListener('click', () => {
    // Mouse/air-mouse: sync the D-pad ring to the button, then
    // toggle the same menu Enter opens.
    if (!langMenuOpen) setFocus('lang', 0);
    toggleLangMenu();
  });
}
if (langMenu) {
  // Backdrop click (outside the panel) closes without a change.
  langMenu.addEventListener('click', (e) => {
    if (e && e.target === langMenu) closeLangMenu();
  });
}
if (langBtn) {
  langBtn.addEventListener('click', () => {
    if (langModalOpen) closeLangModal();
    else openLangModal();
  });
}
if (langModal) {
  langModal.addEventListener('click', (ev) => {
    if (ev.target === langModal) closeLangModal();
  });
}

function detectLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved && I18N[saved]) return saved;
  } catch (e) { /* storage unavailable */ }
  return 'fa';
}

function zapChannel(delta) {
  if (!channels.length) return;
  const nextIdx = (lastGridIndex + delta + channels.length) % channels.length;
  const next = channels[nextIdx];
  if (next) {
    play(next);
    showZapOsd(next, nextIdx + 1);
  }
}

if (playerOverlay) {
  playerOverlay.addEventListener('pointerdown', () => {
    if (playerOpen) showPlayerHud(true);
  });
  playerOverlay.addEventListener('mousemove', () => {
    if (playerOpen && hudHidden) showPlayerHud(true);
  });
}

function bindNativeTvEvents() {
  if (!hasNativePlayer()) return;
  const markNativePlaying = () => {
    playerErrorPinned = false;
    tvPaused = false;
    setTvSpinner(false);
    hideTvError();
    altBtn.hidden = true;
    syncPlayPauseBtn();
    setPlayerStatus(S('nowPlaying') + currentChannel.name);
    setFocus('player', playerBtns().indexOf(backBtn));
    showPlayerHud(true);
  };
  window.NativeTv.on('firstFrame', () => {
    if (!currentChannel || !nativePlaying) return;
    hasRenderedFrame = true;
    markNativePlaying();
  });
  window.NativeTv.on('stateChange', (ev) => {
    if (!currentChannel || !nativePlaying) return;
    if (ev && ev.state === 'playing') {
      if (hasRenderedFrame || currentChannel.feed === 'radio') {
        markNativePlaying();
      } else {
        // Video stream reached STATE_READY; wait cleanly for firstFrame to dismiss spinner
        playerErrorPinned = false;
        tvPaused = false;
        hideTvError();
        syncPlayPauseBtn();
      }
    } else if (ev && ev.state === 'paused') {
      tvPaused = true;
      setTvSpinner(false);
      syncPlayPauseBtn();
      showPlayerHud(false);
    } else if (ev && ev.state === 'buffering') {
      setTvSpinner(true, hasRenderedFrame ? 'buffering' : 'connecting');
      setPlayerStatus(hasRenderedFrame ? S('buffering') : S('connecting'));
      showPlayerHud(false);
    }
  });
  window.NativeTv.on('tracks', (ev) => {
    if (!currentChannel || !nativePlaying) return;
    const levels = (ev && Array.isArray(ev.levels)) ? ev.levels : [];
    if (levels.length > 1) {
      qualityLevels = levels
        .filter((l) => l && Number(l.height) > 0)
        .map((l) => ({ height: Number(l.height), url: currentChannel.url }))
        .sort((a, b) => b.height - a.height);
      qualitySel = 0;
      updateQualityBtn();
    }
  });
  window.NativeTv.on('error', () => {
    if (currentFail) currentFail(S('playFail'));
  });
  window.NativeTv.on('remoteKey', (ev) => {
    const domKey = window.NativeTv.mapRemoteKeyToDomKey(ev && ev.key);
    if (!domKey) return;
    if (domKey === 'ChannelUp') {
      if (playerOpen) zapChannel(1);
      return;
    }
    if (domKey === 'ChannelDown') {
      if (playerOpen) zapChannel(-1);
      return;
    }
    if (domKey === 'MediaPlayPause') {
      if (playerOpen) toggleTvPlayPause();
      return;
    }
    if (domKey === 'MediaPlay') {
      if (playerOpen) {
        tvPaused = false;
        window.NativeTv.resume();
        syncPlayPauseBtn();
        showPlayerHud(true);
      }
      return;
    }
    if (domKey === 'MediaPause') {
      if (playerOpen) {
        tvPaused = true;
        window.NativeTv.pause();
        syncPlayPauseBtn();
        showPlayerHud(false);
      }
      return;
    }
    if (domKey === 'MediaStop') {
      if (playerOpen) exitPlayer();
      return;
    }
    onKey({ key: domKey, type: 'native', preventDefault() {} });
  });
}

(async function init() {
  if (typeof window !== 'undefined' && window.NativeTv && typeof window.NativeTv.init === 'function') {
    await window.NativeTv.init();
    bindNativeTvEvents();
  }
  applyLang(detectLang());
  if (!clockTimer) clockTimer = setInterval(updateTvClock, 15000);
  sendEvent('app_open');
  if (searchClearBtn) searchClearBtn.hidden = true;
  await Promise.all([loadHidden(), loadQualityMap()]);
  loadFavorites();
  renderChips();
  await loadFeed();
})();
