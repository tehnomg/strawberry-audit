// Единый реестр связей для редактора палитр (этап 4).
// «Элемент образца -> цветовые токены -> проверки WCAG -> эвристики IOL».
// Единственный источник правды: и образец, и список токенов, и обе таблицы берут
// связи отсюда, а не дублируют их в своих обработчиках.
// Работает в браузере (window.LAB_LINKS) и в Node (require) — для тестов.
(function (root) {
  "use strict";
  const C = (typeof module !== "undefined" && module.exports) ? require("./lab_core.js") : root.LAB_CORE;

  // ---- элементы образца интерфейса ----------------------------------------
  // sel — CSS внутри контейнера образца (.stack); token'ы — только те цвета,
  // которые реально этот элемент используют. Элементов без токенов здесь нет:
  // всё, что нельзя покрасить, помечено в UNLINKED и в образце не кликается.
  const ELEMENTS = [
    { id: "bg", label: "Фон окна (пустое пространство)", sel: ".stack", tokens: ["bg"] },
    { id: "user-bubble", label: "Пузырь вопроса пользователя", sel: ".msg.user .bubble",
      tokens: ["msg-user-bg", "msg-user-ink"] },
    { id: "asst-bubble", label: "Фон ответа модели (карточка)", sel: ".msg.asst > .bubble",
      tokens: ["msg-asst-bg", "msg-asst-line"] },
    { id: "asst-text", label: "Основной текст ответа", sel: ".msg.asst .bubble > p",
      tokens: ["text-1", "msg-asst-bg"] },
    { id: "meta", label: "Подписи под сообщениями (дата, токены)", sel: ".msg > .meta-line",
      tokens: ["text-2", "bg"] },
    { id: "h2", label: "Заголовок H2", sel: ".msg.asst .bubble > h2", tokens: ["h2", "msg-asst-bg"] },
    { id: "h3", label: "Заголовок H3", sel: ".msg.asst .bubble > h3", tokens: ["h3", "msg-asst-bg"] },
    { id: "h4", label: "Заголовок H4", sel: ".msg.asst .bubble > h4", tokens: ["h4", "msg-asst-bg"] },
    { id: "link", label: "Ссылки в тексте", sel: ".msg.asst .bubble a",
      tokens: ["link", "link-hover", "msg-asst-bg"] },
    { id: "inline-code", label: "Строчный код в тексте", sel: ".msg.asst .bubble code.inline",
      tokens: ["text-1", "surface-2", "line-soft"] },
    { id: "mark", label: "Подсветка найденного слова", sel: ".msg.asst .bubble mark:not(.hot)",
      tokens: ["mark", "mark-ink"] },
    { id: "mark-hot", label: "Текущее совпадение поиска", sel: ".msg.asst .bubble mark.hot",
      tokens: ["mark-active", "mark-ink"] },
    { id: "quote", label: "Цитата (вторичный текст)", sel: ".msg.asst .bubble blockquote",
      tokens: ["text-2", "line"] },
    { id: "table", label: "Таблица в ответе", sel: ".msg.asst .bubble table",
      tokens: ["line", "text-2", "text-1"] },
    { id: "code", label: "Блок кода", sel: ".msg.asst .bubble .code",
      tokens: ["code-bg", "code-ink", "code-line", "surface"] },
    { id: "badge-ok", label: "Бейдж «готово»", sel: ".bg.ok", tokens: ["accent-text", "accent-tint"] },
    { id: "badge-plain", label: "Бейдж без статуса", sel: ".bg:not(.ok):not(.warn):not(.err)",
      tokens: ["surface-2", "text-2", "line"] },
    { id: "badge-warn", label: "Бейдж «внимание»", sel: ".bg.warn", tokens: ["warn", "surface-2"] },
    { id: "badge-err", label: "Бейдж «ошибка»", sel: ".bg.err", tokens: ["danger", "surface-2"] },
    { id: "btn-primary", label: "Основная кнопка", sel: ".pb.primary", tokens: ["btn-green", "accent-ink"] },
    { id: "btn-blue", label: "Синяя кнопка", sel: ".pb.blue", tokens: ["btn-blue", "accent-ink"] },
    { id: "btn-red", label: "Красная кнопка", sel: ".pb.red", tokens: ["btn-red", "accent-ink"] },
    { id: "btn-icon", label: "Кнопка-иконка", sel: ".pb.icon", tokens: ["text-2", "line"] },
    { id: "switch", label: "Переключатель", sel: ".sw",
      tokens: ["btn-green", "accent-ink", "line", "surface"] },
    { id: "chip", label: "Чип вложения", sel: ".chip",
      tokens: ["accent-tint", "accent-text", "line-soft"] },
    { id: "field", label: "Поле ввода", sel: ".field input",
      tokens: ["surface", "text-1", "line", "link"] },
    { id: "head", label: "Шапка окна (панель)", sel: ".head",
      tokens: ["surface", "h3", "text-2", "line"] },
  ];

  // Что в образце покрасить нельзя — выбор таких точек не имитируем.
  const UNLINKED = [
    "Радиусы, отступы, размеры шрифта и иконки — не цвета, к токенам не привязаны.",
    "Токены surface-3, sel, text-3, info, accent, accent-hover в этом образце не показаны: " +
    "их можно править только вручную в списке слева.",
  ];

  const byId = Object.fromEntries(ELEMENTS.map((e) => [e.id, e]));

  // ---- производные связи (считаются один раз, нигде не дублируются) -------
  const elementsOfToken = {};
  for (const e of ELEMENTS) for (const t of e.tokens) (elementsOfToken[t] = elementsOfToken[t] || []).push(e.id);

  const checksOfToken = {};
  const checkByKey = {};
  const pushCheck = (tok, kind, key, name, toks) => {
    const rec = { kind, key, name, tokens: toks };
    checkByKey[key] = rec;
    (checksOfToken[tok] = checksOfToken[tok] || []).push(rec);
  };
  for (const [fg, bg, name, min] of C.WCAG_PAIRS) {
    const key = "w:" + fg + "/" + bg;
    for (const t of [fg, bg]) pushCheck(t, "wcag", key, name, [fg, bg]);
  }
  // эвристики берём из evaluate(): там уже указаны участвующие токены
  const sample = C.evaluate(Object.fromEntries(C.TOKENS.map(([k]) => [k, "#808080"])));
  for (const x of sample.iol) for (const t of x.tokens) pushCheck(t, "iol", "i:" + x.name, x.name, x.tokens);

  function tokensOfElement(id) { return (byId[id] ? byId[id].tokens : []).slice(); }

  // какие элементы подсветить, когда выбран токен (пусто = связи нет, не выдумываем)
  function elementsForToken(tok) { return (elementsOfToken[tok] || []).slice(); }

  function tokensOfElements(ids) {
    const out = [];
    for (const id of ids) for (const t of tokensOfElement(id)) if (!out.includes(t)) out.push(t);
    return out;
  }

  function checksForTokens(tokens) {
    const out = [];
    for (const t of tokens) for (const c of (checksOfToken[t] || []))
      if (!out.some((x) => x.key === c.key)) out.push(c);
    return out;
  }

  // понятные названия: токен -> где он виден на образце (может быть несколько мест)
  function whereUsed(tok) { return elementsForToken(tok).map((id) => byId[id].label); }

  const api = {
    ELEMENTS, UNLINKED, byId, checkByKey,
    tokensOfElement, elementsForToken, tokensOfElements, checksForTokens, whereUsed,
    elementsOfToken, checksOfToken,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.LAB_LINKS = api;
})(typeof window !== "undefined" ? window : globalThis);
