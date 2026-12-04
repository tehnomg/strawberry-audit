// Общий модуль лаборатории: цвета, критерии WCAG и эвристики комфорта после IOL.
// Используется и в браузере (window.LAB_CORE), и в Node (require) — чтобы проверки
// на странице и в консольных тестах считали одно и то же.
(function (root) {
  "use strict";

  // ---- цвет ---------------------------------------------------------------
  const norm = (h) => {
    h = (h || "").trim();
    if (h.startsWith("#")) h = h.slice(1);
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    return h.slice(0, 6);
  };
  const hexToRgb = (h) => { const s = norm(h); return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) || 0); };
  const rgbToHex = (rgb) => "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const lum = (rgb) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]); };
  const L = (hex) => lum(hexToRgb(hex));
  const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const rgbToHsl = (rgb) => {
    const [r, g, b] = rgb.map((v) => v / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    const l = (mx + mn) / 2;
    const s = d === 0 ? 0 : d / (1 - Math.abs(mx + mn - 1));
    let h = 0;
    if (d !== 0) {
      if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
      h *= 60; if (h < 0) h += 360;
    }
    return { h, s, l };
  };
  const hslToHex = ({ h, s, l }) => {
    s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0];
    else if (h < 180) [r, g, b] = [0, c, x]; else if (h < 240) [r, g, b] = [0, x, c];
    else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x];
    return rgbToHex([(r + m) * 255, (g + m) * 255, (b + m) * 255]);
  };
  const hexToHsl = (hex) => rgbToHsl(hexToRgb(hex));
  // сдвиг яркости/насыщенности/тона на проценты от текущего значения
  const adjust = (hex, dL, dS, dH) => {
    const c = hexToHsl(hex);
    return hslToHex({ h: (c.h + (dH || 0) + 360) % 360, s: c.s * (1 + (dS || 0) / 100), l: c.l * (1 + (dL || 0) / 100) });
  };
  const setLightness = (hex, l01) => { const c = hexToHsl(hex); return hslToHex({ h: c.h, s: c.s, l: l01 }); };
  const setSaturation = (hex, s01) => { const c = hexToHsl(hex); return hslToHex({ h: c.h, s: s01, l: c.l }); };
  const setHue = (hex, deg) => { const c = hexToHsl(hex); return hslToHex({ h: ((deg % 360) + 360) % 360, s: c.s, l: c.l }); };
  const isDark = (hex) => L(hex) < 0.2;

  // ---- токены палитры (что редактируем и как это называть) ----------------
  const TOKEN_GROUPS = [
    ["Фон и поверхности", [
      ["bg", "Фон окна"], ["surface", "Карточка / панель"], ["surface-2", "Поднятая поверхность"],
      ["surface-3", "Третья поверхность (поп-ап)"], ["sel", "Выделение мышью"],
    ]],
    ["Текст", [
      ["text-1", "Основной текст"], ["text-2", "Вторичный текст"], ["text-3", "Служебный текст (метки, вкладки, иконки)"],
    ]],
    ["Заголовки", [["h2", "Заголовок H2"], ["h3", "Заголовок H3"], ["h4", "Заголовок H4"]]],
    ["Ссылки", [["link", "Ссылки"], ["link-hover", "Ссылки при наведении"]]],
    ["Границы и фокус", [["line", "Границы"], ["line-soft", "Мягкие границы"], ["focus", "Обводка фокуса"]]],
    ["Акцент и кнопки", [
      ["accent", "Акцент (заливка)"], ["accent-hover", "Акцент при наведении"],
      ["accent-ink", "Текст на акценте"], ["accent-text", "Акцент как текст"],
      ["accent-tint", "Акцентная подложка"], ["btn-green", "Кнопка основная"],
      ["btn-green-hover", "Основная кнопка при наведении"],
      ["btn-blue", "Кнопка синяя"], ["btn-blue-hover", "Синяя кнопка при наведении"],
      ["btn-red", "Кнопка красная"], ["btn-red-hover", "Красная кнопка при наведении"],
      ["btn-ink", "Текст цветных кнопок"], ["btn-secondary-bg", "Фон вторичной кнопки"],
      ["switch-thumb", "Бегунок переключателя"],
    ]],
    ["Пузыри сообщений", [
      ["msg-user-bg", "Фон пузыря пользователя"], ["msg-user-ink", "Текст пузыря пользователя"],
      ["msg-asst-bg", "Фон ответа модели"], ["msg-asst-line", "Граница ответа модели"],
    ]],
    ["Статусы", [
      ["info", "Информация"], ["info-tint", "Подложка «информация»"], ["info-text", "Текст «информация»"],
      ["warn", "Предупреждение"], ["warn-tint", "Подложка «предупреждение»"], ["warn-text", "Текст «предупреждение»"],
      ["danger", "Ошибка"], ["danger-tint", "Подложка «ошибка»"], ["danger-text", "Текст «ошибка»"],
    ]],
    ["Код", [["code-bg", "Фон блока кода"], ["code-ink", "Текст кода"], ["code-line", "Граница кода"]]],
    ["Подсветка поиска", [["mark", "Подсветка совпадения"], ["mark-ink", "Текст на подсветке"], ["mark-active", "Текущее совпадение"]]],
  ];
  const TOKENS = TOKEN_GROUPS.flatMap(([, list]) => list);
  const TOKEN_LABEL = Object.fromEntries(TOKENS);

  // Значения для токенов, которых нет в палитрах, сохранённых до 8.2.
  // Старая палитра при этом не «ломается»: недостающие роли получают то же,
  // что приложение показывало раньше. Функция может опираться на другие токены
  // и на режим темы (этап 8.3): status-токены берутся из соответствующего
  // блока tokens.css — светлого или тёмного.
  const TOKEN_DEFAULTS = {
    "text-3": "#6f6f6f",
    focus: "#282880",
    "btn-green-hover": (p) => (p["btn-green"] ? adjust(p["btn-green"], -12, 0, 0) : "#004d00"),
    "btn-blue-hover": (p) => (p["btn-blue"] ? adjust(p["btn-blue"], -12, 0, 0) : "#1e1e66"),
    "btn-red-hover": (p) => (p["btn-red"] ? adjust(p["btn-red"], -12, 0, 0) : "#940000"),
    "btn-ink": "#ffffff",
    // вторичная кнопка в приложении прозрачна по умолчанию (этап 8.3)
    "btn-secondary-bg": "transparent",
    "switch-thumb": "#ffffff",
    "info-tint": (p, m) => (m === "dark" ? "rgba(58,169,255,.12)" : "#e8f4ff"),
    "info-text": (p, m) => (m === "dark" ? "#7cc4ff" : "#0668c2"),
    "warn-tint": (p, m) => (m === "dark" ? "rgba(245,181,61,.12)" : "#fff6e0"),
    "warn-text": (p, m) => (m === "dark" ? "#f8c96a" : "#8a5a00"),
    "danger-tint": (p, m) => (m === "dark" ? "rgba(185,0,0,.18)" : "#f6e9e9"),
    "danger-text": (p, m) => (m === "dark" ? "#e69a9a" : "#9c0000"),
  };
  // mode — режим приложения для этой палитры; если не передан, берём предполагаемый по самой палитре.
  const normalizePalette = (t, mode) => {
    const out = Object.assign({}, t || {});
    const m = mode === "light" || mode === "dark" ? mode : suggestMode(out);
    for (const [k, v] of Object.entries(TOKEN_DEFAULTS)) {
      if (!out[k]) out[k] = typeof v === "function" ? v(out, m) : v;
    }
    return out;
  };

  // ---- критерий 1: WCAG (формальный минимум читаемости) -------------------
  // min — жёсткое требование; выше min формально «пройдено», даже если глаз устаёт.
  const WCAG_PAIRS = [
    ["text-1", "bg", "Основной текст на фоне окна", 4.5],
    ["text-1", "surface", "Основной текст на карточке", 4.5],
    ["text-2", "surface", "Вторичный текст на карточке", 4.5],
    ["text-2", "surface-2", "Вторичный текст на поднятой поверхности", 4.5],
    ["text-3", "surface", "Акцентный уровень текста на карточке", 4.5],
    ["h2", "surface", "Заголовок H2 на карточке", 4.5],
    ["h3", "surface", "Заголовок H3 на карточке", 4.5],
    ["h4", "surface", "Заголовок H4 на карточке", 4.5],
    ["link", "surface", "Ссылки на карточке", 4.5],
    ["link-hover", "surface", "Ссылки при наведении", 4.5],
    ["accent-text", "surface", "Акцентный зелёный как текст", 4.5],
    ["accent-text", "accent-tint", "Зелёный текст на акцентной подложке", 4.5],
    ["accent-ink", "accent", "Текст на акцентной заливке", 4.5],
    ["btn-ink", "btn-green", "Текст основной кнопки", 4.5],
    ["btn-ink", "btn-blue", "Текст синей кнопки", 4.5],
    ["btn-ink", "btn-red", "Текст красной кнопки", 4.5],
    ["msg-user-ink", "msg-user-bg", "Текст пузыря пользователя", 4.5],
    ["text-3", "surface", "Служебный текст на карточке", 4.5],
    ["text-3", "bg", "Служебный текст на фоне окна", 4.5],
    ["info-text", "info-tint", "Текст бейджа «информация»", 4.5],
    ["warn-text", "warn-tint", "Текст бейджа «предупреждение»", 4.5],
    ["danger-text", "danger-tint", "Текст бейджа «ошибка»", 4.5],
    ["focus", "bg", "Обводка фокуса на фоне окна (не текст)", 3.0],
    ["focus", "surface", "Обводка фокуса на карточке (не текст)", 3.0],
    ["text-1", "msg-asst-bg", "Основной текст ответа модели", 4.5],
    ["code-ink", "code-bg", "Текст в блоке кода", 4.5],
    ["mark-ink", "mark", "Текст на подсветке совпадения", 4.5],
    ["mark-ink", "mark-active", "Текст на текущем совпадении", 4.5],
    ["info", "surface", "Цвет информации на карточке", 3.0],
    ["warn", "surface", "Цвет предупреждения на карточке", 3.0],
    ["danger", "surface", "Цвет ошибки на карточке", 3.0],
    ["warn", "surface-2", "Бейдж предупреждения", 3.0],
    ["danger", "surface-2", "Бейдж ошибки", 3.0],
    ["line", "surface", "Границы против карточки (не текст)", 1.3],
    ["code-line", "code-bg", "Граница блока кода", 1.2],
    ["msg-asst-line", "msg-asst-bg", "Граница ответа модели", 1.2],
  ];

  // ---- критерий 2: эвристики зрительного комфорта после IOL ---------------
  // Это НЕ медицинская норма и НЕ замена осмотра: пороги подобраны вручную под
  // конкретные палитры лаборатории и служат только для сравнения вариантов.
  const IOL_LIMITS = {
    textOnSurface: 8.5,   // контраст основного текста к карточке выше — режет
    textLum: 0.42,        // яркость самого текста
    headToText: 1.30,     // насколько заголовок светлее текста
    linkToText: 1.22,     // насколько ссылка светлее текста
    accentSat: 0.42,      // насыщенность акцентов и статусных цветов
    codeLum: 0.45,        // яркость текста в коде
    surfaceStep: 0.06,    // перепад яркости между поверхностями
  };

  function evaluate(p) {
    const wcag = [], iol = [];
    for (const [fg, bg, name, min] of WCAG_PAIRS) {
      if (!p[fg] || !p[bg]) continue;
      const r = ratio(p[fg], p[bg]);
      wcag.push({ name, pair: `${fg} / ${bg}`, fg, bg, ratio: r, min, ok: r >= min });
    }
    const push = (rule, name, value, limit, note, tokens) =>
      iol.push({ rule, name, value, limit, note, tokens: tokens || [], over: value > limit });

    const rt = ratio(p["text-1"], p.surface);
    push("textOnSurface", "Основной текст на карточке", rt, IOL_LIMITS.textOnSurface, "контраст выше порога — текст начинает резать глаз", ["text-1", "surface"]);
    push("textLum", "Яркость основного текста (L)", L(p["text-1"]), IOL_LIMITS.textLum, "сам текст слишком светлый", ["text-1"]);
    for (const h of ["h2", "h3", "h4"]) {
      if (!p[h]) continue;
      const k = (L(p[h]) + 0.05) / (L(p["text-1"]) + 0.05);
      push("headToText", `Заголовок ${h.toUpperCase()} светлее текста`, k, IOL_LIMITS.headToText, "скачок яркости между текстом и заголовком", [h, "text-1"]);
      push("accentSat", `Насыщенность заголовка ${h.toUpperCase()} (S)`, satOf(p[h]), IOL_LIMITS.accentSat, "заголовок становится цветным пятном", [h]);
    }
    if (p.link) {
      const kl = (L(p.link) + 0.05) / (L(p["text-1"]) + 0.05);
      push("linkToText", "Ссылка светлее текста", kl, IOL_LIMITS.linkToText, "ссылки перетягивают взгляд на себя", ["link", "text-1"]);
    }
    for (const c of ["info", "warn", "danger", "btn-blue", "btn-red"]) {
      if (!p[c]) continue;
      push("accentSat", `Насыщенность «${TOKEN_LABEL[c] || c}» (S)`, satOf(p[c]), IOL_LIMITS.accentSat, "насыщенный цвет на тёмном фоне даёт световое пятно", [c]);
    }
    if (p["code-ink"]) push("codeLum", "Яркость текста в коде (L)", L(p["code-ink"]), IOL_LIMITS.codeLum, "код светлее остального текста", ["code-ink"]);
    if (p["surface-2"]) push("surfaceStep", "Перепад яркости карточка → поднятая поверхность", Math.abs(L(p.surface) - L(p["surface-2"])), IOL_LIMITS.surfaceStep, "ступенька между поверхностями заметна как вспышка", ["surface", "surface-2"]);
    if (p["code-bg"]) push("surfaceStep", "Перепад яркости карточка → фон кода", Math.abs(L(p.surface) - L(p["code-bg"])), IOL_LIMITS.surfaceStep, "блок кода вспыхивает относительно текста", ["surface", "code-bg"]);

    return {
      wcag, iol,
      wcagFails: wcag.filter((x) => !x.ok),
      iolFlags: iol.filter((x) => x.over),
      summary: {
        textOnBg: ratio(p["text-1"], p.bg), textOnSurface: rt,
        text2OnSurface: ratio(p["text-2"], p.surface),
        h2: p.h2 ? ratio(p.h2, p.surface) : null,
        link: ratio(p.link, p.surface), code: ratio(p["code-ink"], p["code-bg"]),
        textLum: L(p["text-1"]),
      },
    };
  }
  const satOf = (hex) => hexToHsl(hex).s;

  // ---- экспорт пользовательской темы в CSS (этап 7, вариант D) --------------------
  // Соответствие токенов редактора переменным Strawberry. Проверено по файлам
  // G:\Strawberry\web\tokens.css, components.css, app.css (см.
  // Reports/CUSTOM_THEME_INTEGRATION_AUDIT.md). var — переменные приложения,
  // status: full | partial | none. Фиктивных переменных не заводим: у none — var пуст.
  const CSS_MAP = {
    bg:            { var: ["--st-bg"], status: "full" },
    surface:       { var: ["--st-surface"], status: "full" },
    "surface-2":   { var: ["--st-surface-2"], status: "full" },
    "surface-3":   { var: [], status: "none", note: "третьего уровня поверхностей в приложении нет" },
    line:          { var: ["--st-line"], status: "full" },
    "line-soft":   { var: ["--st-line-soft"], status: "full" },
    "text-1":      { var: ["--st-ink"], status: "partial", note: "заодно задаёт h3 и h4 в пузырях (app.css:33-34)" },
    "text-2":      { var: ["--st-ink-soft"], status: "full", note: "вторичный текст: текст пузырей, полей, вторичных кнопок" },
    "text-3":      { var: ["--st-ink-muted"], status: "full", note: "служебный текст: метки, вкладки, иконки (с 8.2 разделён с text-2)" },
    h2:            { var: [], status: "none", note: ".st-bubble h2 не стилизован" },
    h3:            { var: [], status: "partial", note: "в приложении = --st-ink, то есть цвет text-1" },
    h4:            { var: [], status: "partial", note: "в приложении = --st-ink, то есть цвет text-1" },
    accent:        { var: ["--st-accent"], status: "full" },
    "accent-hover":{ var: ["--st-accent-hover"], status: "full" },
    "accent-ink":  { var: ["--st-accent-ink"], status: "full", note: "текст на акцентной заливке (чипы, плашки)" },
    "accent-text": { var: ["--st-accent-text"], status: "full", note: "переменная общая со ссылкой, значение задаёт link" },
    "accent-tint": { var: ["--st-accent-tint"], status: "full" },
    link:          { var: ["--st-accent-text"], status: "partial", note: "перекрашивает и ссылки, и служебный текст (accent-text)" },
    "link-hover":  { var: [], status: "none" },
    focus:         { var: ["--st-focus"], status: "full", note: "обводка фокуса (с 8.2 в экспорте)" },
    "btn-green":   { var: ["--st-btn-green"], status: "full", note: "включённые переключатели и постоянно активные кнопки" },
    "btn-green-hover":{ var: ["--st-btn-green-hover"], status: "full" },
    "btn-blue":    { var: ["--st-btn-blue"], status: "full" },
    "btn-blue-hover":{ var: ["--st-btn-blue-hover"], status: "full" },
    "btn-red":     { var: ["--st-btn-red"], status: "full" },
    "btn-red-hover":{ var: ["--st-btn-red-hover"], status: "full" },
    "btn-ink":     { var: ["--st-btn-ink"], status: "full", note: "текст основной, красной и синей кнопок (с 8.2)" },
    "btn-secondary-bg":{ var: ["--st-btn-secondary-bg"], status: "full", note: "фон вторичной кнопки; по умолчанию transparent" },
    "switch-thumb":{ var: ["--st-toggle-thumb"], status: "full", note: "бегунок переключателя (с 8.2)" },
    "msg-user-bg": { var: ["--st-msg-user-bg"], status: "full", note: "независимая переменная, fallback на --st-accent (с 8.2)" },
    "msg-user-ink":{ var: ["--st-msg-user-ink"], status: "full", note: "независимая переменная (с 8.2)" },
    "msg-asst-bg": { var: ["--st-surface"], status: "partial", note: "в приложении = --st-surface" },
    "msg-asst-line":{ var: ["--st-line"], status: "partial", note: "в приложении = --st-line" },
    info:          { var: ["--st-info"], status: "full" },
    "info-tint":   { var: ["--st-info-tint"], status: "full", note: "подложка информационного бейджа" },
    "info-text":   { var: ["--st-info-text"], status: "full", note: "текст информационного бейджа" },
    warn:          { var: ["--st-warn"], status: "full" },
    "warn-tint":   { var: ["--st-warn-tint"], status: "full" },
    "warn-text":   { var: ["--st-warn-text"], status: "full" },
    danger:        { var: ["--st-danger"], status: "full" },
    "danger-tint": { var: ["--st-danger-tint"], status: "full" },
    "danger-text": { var: ["--st-danger-text"], status: "full" },
    "code-bg":     { var: ["--st-code-bg"], status: "partial", note: "штатный CSS её не читает: нужен блок с !important" },
    "code-ink":    { var: ["--st-code-ink"], status: "partial", note: "штатный CSS её не читает: нужен блок с !important" },
    "code-line":   { var: ["--st-line"], status: "partial", note: "в приложении = --st-line (app.css:479, !important)" },
    mark:          { var: [], status: "none", note: "подсветка поиска задана литералами в index.html" },
    "mark-ink":    { var: [], status: "none" },
    "mark-active": { var: [], status: "none" },
    sel:           { var: [], status: "none", note: "::selection в приложении не стилизован" },
  };

  // Чей токен задаёт значение переменной, если на неё смотрят несколько токенов редактора.
  // Правило 8.1.1: у каждой переменной ровно один писатель.
  const CSS_PRIMARY = {
    "--st-accent-text": "link", "--st-accent": "accent", "--st-line": "line",
    "--st-ink": "text-1", "--st-surface": "surface",
    "--st-ink-soft": "text-2", "--st-ink-muted": "text-3",
    "--st-msg-user-bg": "msg-user-bg", "--st-msg-user-ink": "msg-user-ink",
    "--st-btn-ink": "btn-ink", "--st-btn-secondary-bg": "btn-secondary-bg",
    "--st-toggle-thumb": "switch-thumb", "--st-focus": "focus",
  };

  // Обход штатных !important из app.css (строки 443, 478-479, 487-489, 507).
  const CSS_FORCES = [
    [".st-code", "background", "var(--st-code-bg)"],
    [".st-code", "border-color", "var(--st-line)"],
    [".st-code__head", "background", "var(--st-surface-2)"],
    [".st-code__head", "border-color", "var(--st-line)"],
    [".st-code pre", "color", "var(--st-code-ink)"],
  ];

  // Явные объединения: одно значение правит несколькими местами интерфейса.
  // После 8.2 фона пузыря пользователя и текста text-3 в списке нет: у них свои переменные.
  const CSS_MERGES = [
    { tokens: ["link", "accent-text"], variable: "--st-accent-text", primary: "link", why: "одна переменная на ссылки и служебный текст" },
    { tokens: ["line", "msg-asst-line", "code-line"], variable: "--st-line", primary: "line", why: "общие границы, граница ответа и граница кода" },
    { tokens: ["text-1", "h3", "h4"], variable: "--st-ink", primary: "text-1", why: "заголовки H3 и H4 в пузырях окрашены основным текстом (app.css:33-34)" },
    { tokens: ["surface", "msg-asst-bg"], variable: "--st-surface", primary: "surface", why: "фон ответа и обычные поверхности — одна переменная" },
    { tokens: ["btn-ink", "accent-ink"], variable: "--st-btn-ink / --st-accent-ink", primary: "btn-ink", why: "текст цветных кнопок и текст на акцентной заливке — две разные переменные" },
  ];

  // Подсказка режима: тёмная палитра, если фон темнее порога и текст светлее фона.
  const suggestMode = (p) => (L(p.bg) < 0.5 && L(p["text-1"]) > L(p.bg) ? "dark" : "light");

  // Сборка custom-theme.css. Значения пишутся только для выбранного режима (вариант D),
  // второй режим остаётся штатным. mode берётся из аргумента, не пересчитывается.
  function buildThemeCss(pal, mode, meta) {
    const m = mode === "light" ? "light" : "dark";
    const scope = `html[data-theme="${m}"]`;
    const report = { full: 0, partial: 0, none: 0, applied: [], skipped: [], merges: [], missing: [] };
    for (const [tok, def] of Object.entries(CSS_MAP)) {
      report[def.status]++;
      if (def.status === "none") report.skipped.push(tok); else report.applied.push(tok);
    }
    // значение переменной берёт на себя только главный токен пары, остальные — объединение
    const vars = [];
    for (const v of Object.values(CSS_MAP).flatMap((d) => d.var)) {
      if (vars.some((x) => x.startsWith(`  ${v}:`))) continue;
      const owner = CSS_PRIMARY[v] || Object.keys(CSS_MAP).find((t) => CSS_MAP[t].var.includes(v));
      if (!pal[owner]) { report.missing.push(owner); continue; }   // палитра старше 8.2: роль не трогаем
      vars.push(`  ${v}:${pal[owner]};`.padEnd(34) + `/* ${owner} */`);
    }
    for (const mg of CSS_MERGES) {
      const diff = mg.tokens.filter((t) => pal[t] !== undefined)
        .map((t) => ({ t, c: pal[t] })).filter((x) => x.c !== pal[mg.primary]);
      report.merges.push({ ...mg, differs: diff.map((x) => `${x.t} ${x.c} ≠ ${mg.primary} ${pal[mg.primary]}`) });
    }
    const forces = CSS_FORCES.map(([sel, prop, val]) => `${scope} ${sel}{ ${prop}:${val} !important; }`);
    if (m === "light") {
      forces.push(`${scope} .st-msg--assistant .st-bubble{ background:var(--st-surface); border-color:var(--st-line); }`);
    }
    const css = [
      "/* Strawberry custom theme",
      `   name: «${(meta && meta.name) || "без имени"}»   created: ${(meta && meta.created) || ""}   mode: ${m}`,
      `   полностью поддерживается: ${report.full} · частично: ${report.partial} · не применяется: ${report.none}`,
      `   не поддерживаются: ${report.skipped.join(", ")}`,
      ...(report.missing.length ? [`   в палитре нет значений (старая палитра), роли не тронуты: ${report.missing.join(", ")}`] : []),
      "   объединения (один цвет влияет на несколько мест интерфейса):",
      ...CSS_MERGES.map((x) => `     - ${x.tokens.join(" = ")} → ${x.variable}; значение берёт ${x.primary}: ${x.why}`),
      `   второй режим (${m === "dark" ? "light" : "dark"}) остаётся штатным: переключатель темы сохраняется.`,
      "   Файл самостоятельный: заменой этого файла меняется тема, tokens.css и app.css не правятся. */",
      `${scope}{`,
      ...vars,
      `  color-scheme:${m};`,
      "}",
      ...forces,
      "",
    ].join("\n");
    return { css, report, scope, mode: m };
  }

  const api = {
    norm, hexToRgb, rgbToHex, L, lum, ratio, satOf, hexToHsl, hslToHex, adjust,
    setLightness, setSaturation, setHue, isDark,
    TOKENS, TOKEN_GROUPS, TOKEN_LABEL, TOKEN_DEFAULTS, normalizePalette, WCAG_PAIRS, IOL_LIMITS, evaluate,
    CSS_MAP, CSS_MERGES, suggestMode, buildThemeCss,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.LAB_CORE = api;
})(typeof window !== "undefined" ? window : globalThis);
