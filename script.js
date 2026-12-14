// Кыргыз Вести — лента новостей Кыргызстана и Центральной Азии
// Основной API: NewsData.io (нужен бесплатный ключ). Запасной API: GDELT (ключ не нужен).
//
// Важно про лимит: бесплатный ключ NewsData — 30 запросов за 15 минут.
// Поэтому на сервер мы ходим только при смене СТРАНЫ (и галочки «местные СМИ»),
// а рубрика, период, язык новостей и поиск работают по уже загруженным новостям.
// Результат хранится в localStorage 30 минут.

const NEWSDATA_KEY = "pub_ccaecc9a680e4058abb3e568dccd2a64";      // ключ с https://newsdata.io (раздел API Key)
const NEWSDATA_URL = "https://newsdata.io/api/1/latest";
const GDELT_URL = "https://api.gdeltproject.org/api/v2/doc/doc";
const PAGE_SIZE = 15;
const CACHE_MINUTES = 30;
const PAGES_TO_LOAD = 3;                          // одна страна: 3 страницы по 10 новостей = 3 запроса
const PAGES_PER_COUNTRY_ALL = 1;                  // «вся Азия»: по 1 странице на каждую из 5 стран = 5 запросов
const FIVE = ["kg", "kz", "uz", "tj", "tm"];

// Страны: code — для NewsData, name — как страна записана в ответе NewsData, media — для GDELT,
// query — слова для поиска, когда галочка «только местные СМИ» снята
const COUNTRIES = {
  kg:  { code: "kg", name: "kyrgyzstan",   media: "kyrgyzstan",   query: "Кыргызстан OR Kyrgyzstan OR Бишкек OR Bishkek" },
  kz:  { code: "kz", name: "kazakhstan",   media: "kazakhstan",   query: "Казахстан OR Kazakhstan OR Астана OR Алматы" },
  uz:  { code: "uz", name: "uzbekistan",   media: "uzbekistan",   query: "Узбекистан OR Uzbekistan OR Ташкент" },
  tj:  { code: "tj", name: "tajikistan",   media: "tajikistan",   query: "Таджикистан OR Tajikistan OR Душанбе" },
  tm:  { code: "tm", name: "turkmenistan", media: "turkmenistan", query: "Туркменистан OR Turkmenistan OR Ашхабад" },
  all: { code: "kg,kz,uz,tj,tm", name: "", media: "", query: "" },   // «Вся Центральная Азия» = склейка пяти стран, своего запроса нет
};

// Рубрики: category — как в NewsData, words — запасной поиск по заголовку (для GDELT)
const CATEGORIES = {
  "":        { category: "",              words: "" },
  politics:  { category: "politics",      words: "президент|парламент|правительство|президент|депутат|president|parliament|government" },
  economy:   { category: "business",      words: "экономик|бюджет|банк|курс|тариф|economy|budget|bank|currency" },
  sport:     { category: "sports",        words: "спорт|футбол|чемпионат|турнир|sport|football|championship" },
  incidents: { category: "crime",         words: "происшеств|дтп|пожар|задержан|accident|fire|police|arrest" },
  culture:   { category: "entertainment", words: "культур|фестиваль|фильм|концерт|culture|festival|film" },
};

// ----- Тексты на трёх языках интерфейса -----
const I18N = {
  ru: {
    brandTag: "Новости Кыргызстана и Центральной Азии", searchPh: "Поиск по загруженным новостям…", searchBtn: "Найти",
    urgent: "Срочно", night: "Ночной режим", day: "Дневной режим",
    period: "Период", p24h: "24 часа", p3d: "2 дня",
    local: "Только местные СМИ",
    kyNotice: "Перевод новостей на кыргызский язык — платная функция (нужен платный API перевода). Это студенческий проект на бесплатном API, поэтому заголовки остаются на русском, а на кыргызский переведён только интерфейс сайта.",
    c_kg: "Кыргызстан", c_kz: "Казахстан", c_uz: "Узбекистан", c_tj: "Таджикистан", c_tm: "Туркменистан", c_all: "Вся Центральная Азия",
    k_: "Все", k_politics: "Политика", k_economy: "Экономика", k_sport: "Спорт", k_incidents: "Происшествия", k_culture: "Культура",
    feed: "Последние новости · ", feedSearch: "Поиск: ", asia: "Центральная Азия", count: " новостей",
    lead: "Главное", sources: "Источники", allSources: "Все источники", empty: "Пока пусто",
    later: "Читать позже", laterBtn: "Читать позже", inList: "В списке", laterEmpty: "Нажмите «Читать позже» у новости", remove: "Удалить",
    more: "Показать ещё", loading: "Загружаем новости…", tickerLoading: "Загружаем последние новости…",
    retry: "Повторить", reset: "Сбросить фильтры",
    noFilter: "Из загруженных {n} новостей ничего не подходит под выбранные фильтры (рубрика, период, поиск).",
    noData: "Новостей не нашлось. Попробуйте снять галочку «Только местные СМИ» или выбрать другую страну.",
    errPrefix: "Не удалось загрузить новости. ",
    errRate: "Закончился лимит бесплатного ключа NewsData (30 запросов за 15 минут). Подождите 15 минут и нажмите «Повторить» — страницы, которые уже открывались, сайт запоминает и повторно не запрашивает.",
    errNoKey: "Не вставлен ключ NewsData в начале script.js.",
    noteUpdated: "Обновлено в {t}. Данные сохраняются на 30 минут, чтобы не тратить лимит ключа.",
    noteStale: "Лимит ключа исчерпан — показаны ранее сохранённые новости (обновлены в {t}).",
    ago_now: "только что", ago_min: " мин назад", ago_hour: " ч назад",
    footer: 'Источник данных: <b>{api}</b> (<a href="https://newsdata.io/" target="_blank" rel="noopener">NewsData.io</a> и <a href="https://www.gdeltproject.org/" target="_blank" rel="noopener">GDELT</a>). Мы показываем заголовки и ссылки — полный текст читайте на сайтах СМИ.',
    noApi: "нет данных", city: " · Бишкек",
  },
  ky: {
    brandTag: "Кыргызстан жана Борбор Азиянын жаңылыктары", searchPh: "Жүктөлгөн жаңылыктардан издөө…", searchBtn: "Издөө",
    urgent: "Шашылыш", night: "Түнкү режим", day: "Күндүзгү режим",
    period: "Мезгил", p24h: "24 саат", p3d: "2 күн",
    local: "Жергиликтүү басма сөз гана",
    kyNotice: "Жаңылыктарды кыргыз тилине которуу — акы төлөнүүчү функция (которуу үчүн акы төлөнүүчү API керек). Бул акысыз API колдонгон студенттик долбоор, ошондуктан аталыштар орус тилинде калат, ал эми сайттын интерфейси гана кыргызчага которулган.",
    c_kg: "Кыргызстан", c_kz: "Казакстан", c_uz: "Өзбекстан", c_tj: "Тажикстан", c_tm: "Түркмөнстан", c_all: "Бүткүл Борбор Азия",
    k_: "Баары", k_politics: "Саясат", k_economy: "Экономика", k_sport: "Спорт", k_incidents: "Окуялар", k_culture: "Маданият",
    feed: "Акыркы жаңылыктар · ", feedSearch: "Издөө: ", asia: "Борбор Азия", count: " жаңылык",
    lead: "Башкы жаңылык", sources: "Булактар", allSources: "Бардык булактар", empty: "Азырынча бош",
    later: "Кийин окуу", laterBtn: "Кийин окуу", inList: "Тизмеде", laterEmpty: "Жаңылыктын жанындагы «Кийин окуу» баскычын басыңыз", remove: "Өчүрүү",
    more: "Дагы көрсөтүү", loading: "Жаңылыктар жүктөлүүдө…", tickerLoading: "Акыркы жаңылыктар жүктөлүүдө…",
    retry: "Кайталоо", reset: "Чыпкаларды тазалоо",
    noFilter: "Жүктөлгөн {n} жаңылыктын ичинен тандалган чыпкаларга (рубрика, мезгил, издөө) эч нерсе туура келген жок.",
    noData: "Жаңылык табылган жок. «Жергиликтүү басма сөз гана» белгисин алып салыңыз же башка өлкөнү тандаңыз.",
    errPrefix: "Жаңылыктарды жүктөө мүмкүн болгон жок. ",
    errRate: "NewsData акысыз ачкычынын чеги бүттү (15 мүнөттө 30 суроо). 15 мүнөт күтүп, «Кайталоо» баскычын басыңыз.",
    errNoKey: "script.js башындагы NewsData ачкычы коюлган эмес.",
    noteUpdated: "{t} жаңыланды. Маалымат 30 мүнөткө сакталат, ачкычтын чеги коротулбасын үчүн.",
    noteStale: "Ачкычтын чеги бүттү — мурда сакталган жаңылыктар көрсөтүлдү ({t} жаңыланган).",
    ago_now: "азыр эле", ago_min: " мүнөт мурун", ago_hour: " саат мурун",
    footer: 'Маалымат булагы: <b>{api}</b> (<a href="https://newsdata.io/" target="_blank" rel="noopener">NewsData.io</a> жана <a href="https://www.gdeltproject.org/" target="_blank" rel="noopener">GDELT</a>). Биз аталыштарды жана шилтемелерди гана көрсөтөбүз — толук тексти басма сөз сайттарында.',
    noApi: "маалымат жок", city: " · Бишкек",
  },
};
const DAYS_KY = ["жекшемби", "дүйшөмбү", "шейшемби", "шаршемби", "бейшемби", "жума", "ишемби"];
const MONTHS_KY = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];

// ----- Состояние -----
const state = {
  ui: localStorage.getItem("kgUi") === "ky" ? "ky" : "ru",
  country: "kg", category: "", period: "3d",
  localOnly: false, search: "", source: "", shown: PAGE_SIZE,
};
let articles = [];          // все загруженные новости выбранной страны
let loadedAt = 0;           // когда загружены
let usedApi = "";           // откуда загружены
let stale = false;          // показаны ли старые данные из-за лимита
let lastError = null;
let requestId = 0;
let lastGdelt = 0;          // GDELT разрешает 1 запрос в 5 секунд
let saved = JSON.parse(localStorage.getItem("kgSaved") || "[]");

// ----- Элементы и помощники -----
const $ = id => document.getElementById(id);
const lead = $("lead"), list = $("list"), message = $("message"), moreBtn = $("moreBtn");
const t = key => (I18N[state.ui][key] !== undefined ? I18N[state.ui][key] : I18N.ru[key]);

const escapeHtml = text => String(text).replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function parseGdeltDate(text) {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/.exec(text || "");
  return m ? Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6]) : Date.now();
}

function formatDate(date, long) {
  const opts = { day: "numeric", month: "long", timeZone: "Asia/Bishkek" };
  if (long) { opts.weekday = "long"; opts.year = "numeric"; }
  if (state.ui === "ky") {                       // кыргызские дни недели вручную
    const bishkek = new Date(date.getTime() + 6 * 3600000);
    const text = bishkek.getUTCDate() + "-" + MONTHS_KY[bishkek.getUTCMonth()];
    return long ? DAYS_KY[bishkek.getUTCDay()] + ", " + text + " " + bishkek.getUTCFullYear() : text;
  }
  return date.toLocaleDateString("ru-RU", opts);
}

function timeAgo(date) {
  const minutes = Math.round((Date.now() - date) / 60000);
  if (minutes < 1) return t("ago_now");
  if (minutes < 60) return minutes + t("ago_min");
  if (minutes < 1440) return Math.round(minutes / 60) + t("ago_hour");
  return formatDate(new Date(date), false);
}

function clockTime(ms) {
  return new Date(ms).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bishkek" });
}

async function getJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    const text = await response.text();
    try { return JSON.parse(text); }
    catch (e) { throw new Error("сервис ответил не JSON (HTTP " + response.status + ")"); }
  } finally { clearTimeout(timer); }
}

// ----- NewsData.io (основной API) -----
async function fromNewsData(key, pages) {
  const country = COUNTRIES[key];
  const found = [];
  let page = "";

  for (let i = 0; i < pages; i++) {
    const params = new URLSearchParams({
      apikey: NEWSDATA_KEY,
      language: "ru",                                           // только русский
      q: country.query,                                         // новости ПРО эту страну (иначе попадает и «мировая» повестка)
    });
    // СМИ только из Центральной Азии (иначе в ленту попадают российские и мировые издания);
    // с галочкой «только местные СМИ» — из СМИ именно выбранной страны
    params.set("country", state.localOnly ? country.code : COUNTRIES.all.code);
    if (page) params.set("page", page);

    const json = await getJson(NEWSDATA_URL + "?" + params);
    if (json.status !== "success") {
      const text = (json.results && json.results.message) || json.message || "ошибка ключа или запроса";
      if (found.length) break;                                  // что успели — то и покажем
      const error = new Error(text);
      error.rate = /rate limit|too many/i.test(text);
      throw error;
    }
    json.results.forEach(a => found.push({
      url: a.link,
      title: (a.title || "").trim(),
      domain: (a.source_name || a.source_id || "").replace(/^www\./, ""),
      image: a.image_url ? a.image_url.replace("http://", "https://") : "",
      date: new Date(a.pubDate.replace(" ", "T") + "Z").getTime(),    // время приходит в UTC
      language: String(a.language || "").toLowerCase(),
      categories: (a.category || []).map(c => String(c).toLowerCase()),
      countries: (a.country || []).map(c => String(c).toLowerCase()),
    }));
    page = json.nextPage;
    if (!page) break;
  }
  return found;
}

// ----- GDELT (запасной API) -----
async function fromGdelt() {
  const wait = 5200 - (Date.now() - lastGdelt);
  if (wait > 0) await sleep(wait);
  lastGdelt = Date.now();

  const country = COUNTRIES[state.country];
  const words = state.country === "all" ? FIVE.map(k => COUNTRIES[k].query).join(" OR ") : country.query;
  let query = "(" + words + ") sourcelang:russian";
  if (state.localOnly) {
    const media = state.country === "all"
      ? Object.values(COUNTRIES).map(c => c.media).filter(Boolean) : [country.media];
    query += " (" + media.map(m => "sourcecountry:" + m).join(" OR ") + ")";
  }
  const url = GDELT_URL + "?query=" + encodeURIComponent(query) +
    "&mode=artlist&format=json&maxrecords=75&sort=datedesc&timespan=7d";
  const json = await getJson(url);
  return (json.articles || []).map(a => ({
    url: a.url,
    title: a.title.trim(),
    domain: (a.domain || "").replace(/^www\./, ""),
    image: a.socialimage ? a.socialimage.replace("http://", "https://") : "",
    date: parseGdeltDate(a.seendate),
    language: String(a.language || "").toLowerCase(),
    categories: [], countries: [],
  }));
}

// ----- Загрузка: кэш -> NewsData -> GDELT -----
// Кэш хранится отдельно для каждой страны. «Вся Азия» берёт пять стран и склеивает их.
const cacheKeyFor = (key, multi) => "kgCache3:" + (multi ? "all-" : "") + key + ":" + (state.localOnly ? "local" : "any");
function readCacheFor(key, multi) {
  try { return JSON.parse(localStorage.getItem(cacheKeyFor(key, multi)) || "null"); } catch (e) { return null; }
}
const tidy = list => {                                  // убрать повторы и отсортировать по времени
  const seen = new Set();
  return list.filter(a => a.title && a.url && !seen.has(a.title) && seen.add(a.title)).sort((a, b) => b.date - a.date);
};

async function loadNews(force) {
  const id = ++requestId;
  state.source = "";
  state.shown = PAGE_SIZE;
  lastError = null;
  stale = false;

  const multi = state.country === "all";
  const keys = multi ? FIVE : [state.country];
  const pages = multi ? PAGES_PER_COUNTRY_ALL : PAGES_TO_LOAD;

  // всё свежее есть в кэше — запросов не делаем
  const caches = keys.map(k => readCacheFor(k, multi));
  const fresh = caches.every(c => c && Date.now() - c.time < CACHE_MINUTES * 60000);
  if (fresh && !force) {
    articles = tidy([].concat(...caches.map(c => c.data)));
    loadedAt = Math.min(...caches.map(c => c.time)); usedApi = caches[0].used;
    return render();
  }

  articles = []; lead.innerHTML = ""; list.innerHTML = ""; moreBtn.hidden = true;
  showMessage(t("loading"), false, true);
  $("feedCount").textContent = "";
  $("note").textContent = "";

  const errors = [];
  let all = [], used = "", rateLimited = false, usedStale = false, times = [];

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i], cached = caches[i];
    if (cached && !force && Date.now() - cached.time < CACHE_MINUTES * 60000) {   // эта страна свежая в кэше
      all = all.concat(cached.data); used = used || cached.used; times.push(cached.time);
      continue;
    }
    let data = [], got = "";
    if (!rateLimited) {
      if (NEWSDATA_KEY.startsWith("ВСТАВЬТЕ")) {
        if (!errors.includes(t("errNoKey"))) errors.push(t("errNoKey"));
      } else {
        try { data = await fromNewsData(key, pages); got = "NewsData.io"; }
        catch (e) { errors.push("NewsData: " + e.message); rateLimited = !!e.rate; }
      }
      if (id !== requestId) return;
    }
    if (data.length) {
      all = all.concat(data); used = used || got; times.push(Date.now());
      try { localStorage.setItem(cacheKeyFor(key, multi), JSON.stringify({ time: Date.now(), data, used: got })); } catch (e) {}
    } else if (cached) {                                // лимит или сбой — берём старое
      all = all.concat(cached.data); used = used || cached.used; times.push(cached.time); usedStale = true;
    }
  }

  // запасной вариант GDELT — только если вообще ничего нет и причина не лимит
  if (!all.length && !rateLimited) {
    try { all = await fromGdelt(); used = "GDELT"; times.push(Date.now()); }
    catch (e) { errors.push("GDELT: " + e.message); }
    if (id !== requestId) return;
  }

  if (all.length) {
    articles = tidy(all); loadedAt = Math.min(...times); usedApi = used; stale = usedStale;
  } else {
    lastError = rateLimited ? t("errRate") : errors.join(" · ");
  }
  render();
}

// ----- Фильтры по уже загруженным новостям (без запросов к серверу) -----
function visibleArticles() {
  const hours = { "24h": 24, "3d": 48 }[state.period];
  const cat = CATEGORIES[state.category];
  const words = cat.words ? new RegExp(cat.words, "i") : null;
  const asia = Object.values(COUNTRIES).map(c => c.name).filter(Boolean);       // пять стран региона
  const wanted = state.localOnly && state.country !== "all" ? [COUNTRIES[state.country].name] : asia;
  const q = state.search.toLowerCase();

  return articles.filter(a => {
    if (Date.now() - a.date > hours * 3600000) return false;
    if (cat.category) {                                  // у NewsData есть рубрики, у GDELT — ищем по словам
      if (a.categories.length ? !a.categories.includes(cat.category) : !words.test(a.title)) return false;
    }
    if (a.countries.length && !a.countries.some(c => wanted.includes(c))) return false;   // убираем СМИ других стран
    if (q && !a.title.toLowerCase().includes(q)) return false;
    if (state.source && a.domain !== state.source) return false;
    return true;
  });
}

// ----- Отрисовка -----
function showMessage(text, retry, loading, reset) {
  message.hidden = false;
  message.className = "message" + (loading ? " loading" : "");
  message.innerHTML = escapeHtml(text) +
    (retry ? `<button type="button" id="retryBtn">${t("retry")}</button>` : "") +
    (reset ? `<button type="button" id="resetBtn">${t("reset")}</button>` : "");
  if (retry) $("retryBtn").onclick = () => loadNews(true);
  if (reset) $("resetBtn").onclick = resetFilters;
}

function resetFilters() {
  state.category = ""; state.period = "3d"; state.search = ""; state.source = "";
  $("periodSelect").value = "3d"; $("searchInput").value = "";
  renderFilters(); render();
}

function isSaved(url) { return saved.some(s => s.url === url); }

function rowHtml(a) {
  const pic = a.image
    ? `<img src="${escapeHtml(a.image)}" alt="" loading="lazy" data-letter="${escapeHtml(a.domain.charAt(0).toUpperCase() || "K")}">`
    : `<span>${escapeHtml(a.domain.charAt(0).toUpperCase() || "K")}</span>`;
  const on = isSaved(a.url);
  return `
    <article class="row">
      <div class="thumb">${pic}</div>
      <div>
        <div class="meta"><span class="src">${escapeHtml(a.domain)}</span><span>${timeAgo(a.date)}</span></div>
        <h3 class="row__title"><a href="${escapeHtml(a.url)}" target="_blank" rel="noopener">${escapeHtml(a.title)}</a></h3>
        <button class="later ${on ? "on" : ""}" type="button" data-url="${escapeHtml(a.url)}">${on ? t("inList") : t("laterBtn")}</button>
      </div>
    </article>`;
}

function render() {
  const items = visibleArticles();
  message.hidden = items.length > 0;

  if (!items.length) {
    if (lastError) showMessage(t("errPrefix") + lastError, true);
    else if (!articles.length) showMessage(t("noData"), true);
    else showMessage(
      t("noFilter").replace("{n}", articles.length), false, false, true);
  }

  // Главная новость — первая с картинкой
  const top = items.find(a => a.image) || items[0];
  lead.innerHTML = top ? `
    <a class="lead" href="${escapeHtml(top.url)}" target="_blank" rel="noopener">
      ${top.image ? `<div class="lead__img"><img src="${escapeHtml(top.image)}" alt="" data-letter="${escapeHtml(top.domain.charAt(0).toUpperCase() || "K")}"></div>` : ""}
      <span class="lead__tag">${t("lead")}</span>
      <h2 class="lead__title">${escapeHtml(top.title)}</h2>
      <div class="meta"><span class="src">${escapeHtml(top.domain)}</span><span>${timeAgo(top.date)}</span></div>
    </a>` : "";

  const rest = items.filter(a => a !== top);
  list.innerHTML = rest.slice(0, state.shown).map(rowHtml).join("");
  moreBtn.hidden = rest.length <= state.shown;

  const place = state.country === "all" ? t("asia") : t("c_" + state.country);
  $("feedTitle").textContent = state.search ? t("feedSearch") + state.search : t("feed") + place;
  $("feedCount").textContent = items.length ? items.length + t("count") : "";

  $("note").textContent = !loadedAt || lastError ? "" :
    (stale ? t("noteStale") : t("noteUpdated")).replace("{t}", clockTime(loadedAt));
  $("footer").innerHTML = t("footer").replace("{api}", escapeHtml(usedApi || t("noApi")));

  renderTicker(items);
  renderSources();
}

function renderTicker(items) {
  const html = items.slice(0, 8)
    .map(a => `<a href="${escapeHtml(a.url)}" target="_blank" rel="noopener">${escapeHtml(a.title)}</a>`).join("");
  $("ticker").innerHTML = html ? html + html : `<a>${t("tickerLoading")}</a>`;   // дважды — для бесконечной прокрутки
}

function renderSources() {
  // источники считаем без выбранного источника
  const keep = state.source; state.source = "";
  const items = visibleArticles(); state.source = keep;
  const counts = {};
  items.forEach(a => counts[a.domain] = (counts[a.domain] || 0) + 1);
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8);
  $("sources").innerHTML = top.length
    ? `<li><button type="button" data-source="" class="${state.source ? "" : "active"}">${t("allSources")}</button></li>` +
      top.map(([name, n]) => `<li><button type="button" data-source="${escapeHtml(name)}" class="${state.source === name ? "active" : ""}">
        <span>${escapeHtml(name)}</span><span>${n}</span></button></li>`).join("")
    : `<li class="empty">${t("empty")}</li>`;
}

function renderSaved() {
  $("savedCount").textContent = saved.length;
  $("saved").innerHTML = saved.length
    ? saved.map(s => `<li><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">${escapeHtml(s.title)}</a>
        <button type="button" data-remove="${escapeHtml(s.url)}" aria-label="${t("remove")}">×</button></li>`).join("")
    : `<li class="empty">${t("laterEmpty")}</li>`;
}

function renderFilters() {
  $("countries").innerHTML = Object.keys(COUNTRIES).map(key =>
    `<button type="button" data-country="${key}" class="${state.country === key ? "active" : ""}">${t("c_" + key)}</button>`).join("");
  $("categories").innerHTML = Object.keys(CATEGORIES).map(key =>
    `<button type="button" data-cat="${key}" class="${state.category === key ? "active" : ""}">${t("k_" + key)}</button>`).join("");
}

// Язык интерфейса: подписи в HTML берём из словаря
function applyUi() {
  document.documentElement.lang = state.ui;
  document.querySelectorAll("[data-i18n]").forEach(el => el.textContent = t(el.dataset.i18n));
  document.querySelectorAll("[data-i18n-ph]").forEach(el => el.placeholder = t(el.dataset.i18nPh));
  document.querySelectorAll("#uiLang button").forEach(b => b.classList.toggle("active", b.dataset.ui === state.ui));
  $("themeBtn").textContent = document.body.classList.contains("dark") ? t("day") : t("night");
  $("today").textContent = formatDate(new Date(), true) + t("city");
  $("kyNotice").hidden = state.ui !== "ky";
  $("kyNotice").innerHTML = "<b>" + I18N.ky.kyNotice + "</b><br>" + I18N.ru.kyNotice;
  renderFilters(); renderSaved();
  if (!lead.innerHTML && !list.innerHTML && !message.hidden && message.classList.contains("loading")) showMessage(t("loading"), false, true);
  else render();
}

// ----- События -----
$("uiLang").onclick = e => {
  const btn = e.target.closest("[data-ui]");
  if (!btn) return;
  state.ui = btn.dataset.ui;
  localStorage.setItem("kgUi", state.ui);
  applyUi();
};

$("countries").onclick = e => {                          // единственный фильтр, который идёт на сервер
  const btn = e.target.closest("[data-country]");
  if (!btn) return;
  state.country = btn.dataset.country;
  renderFilters();
  loadNews();
};

$("localOnly").onchange = e => { state.localOnly = e.target.checked; loadNews(); };

$("categories").onclick = e => {
  const btn = e.target.closest("[data-cat]");
  if (!btn) return;
  state.category = btn.dataset.cat; state.shown = PAGE_SIZE;
  renderFilters(); render();
};
$("periodSelect").onchange = e => { state.period = e.target.value; state.shown = PAGE_SIZE; render(); };

$("searchForm").onsubmit = e => {
  e.preventDefault();
  state.search = $("searchInput").value.trim(); state.shown = PAGE_SIZE;
  render();
};

$("brand").onclick = e => {
  e.preventDefault();
  state.search = ""; state.category = ""; state.country = "kg";
  $("searchInput").value = "";
  renderFilters();
  loadNews();
};

$("sources").onclick = e => {
  const btn = e.target.closest("[data-source]");
  if (!btn) return;
  state.source = btn.dataset.source;
  state.shown = PAGE_SIZE;
  render();
};

moreBtn.onclick = () => { state.shown += PAGE_SIZE; render(); };

// «Читать позже» — в списке и на боковой панели
function saveList() { localStorage.setItem("kgSaved", JSON.stringify(saved)); renderSaved(); }

list.onclick = e => {
  const btn = e.target.closest(".later");
  if (!btn) return;
  const url = btn.dataset.url;
  if (isSaved(url)) saved = saved.filter(s => s.url !== url);
  else saved.unshift(articles.find(a => a.url === url));
  saveList();
  render();
};

$("saved").onclick = e => {
  const btn = e.target.closest("[data-remove]");
  if (!btn) return;
  saved = saved.filter(s => s.url !== btn.dataset.remove);
  saveList();
  render();
};

// Тема
function setTheme(dark) {
  document.body.classList.toggle("dark", dark);
  $("themeBtn").textContent = dark ? t("day") : t("night");
  localStorage.setItem("kgDark", dark ? "1" : "");
}
$("themeBtn").onclick = () => setTheme(!document.body.classList.contains("dark"));

// Если картинка не загрузилась — вместо значка «сломанной картинки» показываем заглушку с буквой источника
document.addEventListener("error", e => {
  const img = e.target;
  if (img.tagName !== "IMG" || !img.dataset.letter) return;
  const box = img.parentElement;
  box.classList.add("no-img");
  box.innerHTML = `<span>${img.dataset.letter}</span>`;
}, true);

// ----- Старт -----
setTheme(localStorage.getItem("kgDark") === "1");
applyUi();
loadNews();
