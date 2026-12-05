# Stage 9 · Агент 2 — аудит CSS-каскада и Theme Lab (только чтение)

Дата: 2026-12-05. Режим: read-only; изменён только этот файл отчёта.
Файлы в анализе: `web/index.html`, `web/tokens.css`, `web/components.css`, `web/app.css`, `web/custom-theme.css`,
`web/app.js`, `web/history-module.js`, `web/import-module.js`, `ThemeLab/lab_core.js`,
`ThemeLab/theme-editor.src.html`, `ThemeLab/themes.css`, `ThemeLab/palettes.js`, `ThemeLab/моя_тусклая_тема.json`.
Бэкапы `*.bak*` и сборный `ThemeLab/theme-editor.html` / `theme-lab.html` (сгенерированные копии) в выводах не участвуют.

---

## 1. Метод и воспроизводимые команды

Статический разбор: чтение файлов + сверка множеств токенов скриптом на Node (скрипт лежит вне дерева приложения:
`C:\Users\User\Documents\Strata\Workspace\stage9_a2_token_audit.js`, файлы `G:\Strawberry` не трогались).

```powershell
# 1) список файлов (без .bak)
Get-ChildItem -Path G:\Strawberry\web, G:\Strawberry\ThemeLab -Recurse -File |
  Where-Object { $_.Name -notlike "*.bak*" -and $_.Name -notlike "*.stage*" } |
  Select-Object FullName, Length, LastWriteTime

# 2) сверка множеств токенов: объявления vs var() vs карта lab_core.js
node "C:\Users\User\Documents\Strata\Workspace\stage9_a2_token_audit.js"

# 3) сколько токенов карты реально доезжают до движка + собранный CSS из сохранённой палитры
node -e "const C=require('G:/Strawberry/ThemeLab/lab_core.js'),f=require('fs');`
const p=JSON.parse(f.readFileSync('G:/Strawberry/ThemeLab/моя_тусклая_тема.json','utf8'));`
const b=C.buildThemeCss(p.tokens||p,p.mode||'dark',{name:p.label});`
console.log(JSON.stringify({full:b.report.full,partial:b.report.partial,none:b.report.none,`
  skipped:b.report.skipped,missing:b.report.missing}));console.log(b.css);"

# 4) только расхождения по msg-* (быстрая проверка на текущих файлах)
Select-String -Path G:\Strawberry\web\*.css, G:\Strawberry\ThemeLab\lab_core.js, `
  G:\Strawberry\ThemeLab\theme-editor.src.html -Pattern "msg-asst-bg|msg-user-bg"
```

Итоговые счётчики (на текущих файлах):

| Показатель | Значение |
|---|---|
| Объявлено `--st-*` в `web/*` (tokens+components+app+custom-theme+inline index.html) | **73** |
| Использовано через `var(--st-*)` в `web/*` | **68** |
| Объявлено, но не используется (мёртвые) | **6** (раздел 7) |
| Используется, но не объявлено | **1** — `--st-text` |
| Токенов в `CSS_MAP` (`lab_core.js:226-276`) | **49** |
| Переменных движка в `CSS_MAP` | **36** |
| Статусы карты | **full 33 / partial 9 / none 7** |
| Переменных, существующих только в ThemeLab (в `web/` нет) | **18** (раздел 8) |
| `!important` в CSS приложения (все вхождения в app/components/index.html/custom-theme) | **34** (раздел 5) |
| Инлайновых цветовых правок в JS (style.*, cssText, template `style=""`) | **≈120 обращений, ~40 с цветом** (раздел 6) |

---

## 2. Карта CSS-каскада

### 2.1 Порядок подключения (`web/index.html`)

| № строки | Источник | Примечание |
|---|---|---|
| 8 | `<link href="web/tokens.css?v=2026-11-28f">` | базовые токены, светлая тема в `:root` |
| 9 | `<link href="web/components.css?v=2026-11-28f">` | UI-кит |
| 10 | `<link href="web/app.css?v=2026-11-28f">` | макет + «наши правки» + !important-блок |
| 11–268 | `<style>` inline в `<head>` | история/тултипы/тулбар/подсветка поиска |
| **270** | `<link href="web/custom-theme.css">` | пользовательская тема Theme Lab — подключена ПОСЛЕДНЕЙ |

Порядок корректный: `custom-theme.css` идёт после всех штатных файлов и без `?v=`, поэтому переопределяет их по
порядку (важно для конфликтов с тем же спецификатором). Но `?v=2026-11-28f` у трёх штатных файлов и его отсутствие у
`custom-theme.css` — разные стратегии кэша (см. раздел 10).

Отдельно: `web/custom-theme1.css` (правка 04.12) в `index.html` **не подключён** — это неиспользуемая копия.

### 2.2 Источники цветов по уровням (кто кого бьёт)

1. `tokens.css:9-71` — `:root` (светлая тема по умолчанию), `tokens.css:74-113` — `[data-theme="dark"]`.
2. `app.css:462-466` — `html[data-theme="light"] { --st-surface:#f8f9fa; --st-bg:#f0f2f5; --st-surface-2:#e9ecef; }`
   — **дублирует** три токена из `tokens.css:29-31` и переопределяет их (специфичность `(0,1,1)` против `(0,1,0)` у `:root`).
3. `custom-theme.css:14-37` — `html[data-theme="dark"] { … }` — пользовательская тема, побеждает `tokens.css:74-113`
   (та же специфичность `(0,1,1)`, позже в потоке).
4. Классовые правила компонентов: `components.css:65-67` (пузыри), `79-82` (код), `100-113` (кнопки).
5. «Правки» в `app.css:443-509` c `!important` — обходят п.4.
6. Inline `<style>` в `index.html:11-268` — после `app.css`, поэтому его правила переопределяют `app.css`/`components.css`
   при равной специфичности, но сами переопределяются `custom-theme.css` по переменным.
7. Inline-атрибуты `style="…"` в разметке и JS — самый высокий уровень, их не бьёт даже `!important` из CSS
   (кроме `!important` в inline-стиле самого элемента).

### 2.3 Расчёт специфичности для спорных элементов

| Элемент | Правило | Селектор | Спец. | Исход | Победитель |
|---|---|---|---|---|---|
| Пузырь пользователя, фон | `components.css:66` | `.st-msg--user .st-bubble` | (0,2,0) | нет `!important` | проигрывает |
| | `app.css:443-444` | `.st-msg--user .st-bubble` | (0,2,0) | **`!important`** | **побеждает** |
| Пузырь ассистента, фон (dark) | `components.css:67` | `.st-msg--assistant .st-bubble` | (0,2,0) | — | **побеждает** (`--st-surface`) |
| Пузырь ассистента, фон (light) | `app.css:469-472` | `html[data-theme="light"] .st-msg--assistant .st-bubble` | (0,3,1) | позже + выше | **побеждает** |
| Текст пузыря (оба) | `components.css:65` | `.st-bubble` | (0,1,0) | `color: var(--st-ink-soft)` | базовое значение |
| Блок кода, фон | `components.css:79` | `.st-code` | (0,1,0) | `--st-code-bg` | проигрывает |
| | `app.css:478-480` | `.st-code` | (0,1,0) | **`!important`**, `--st-surface` | **побеждает (dark и light)** |
| | `custom-theme.css:38` | `html[data-theme="dark"] .st-code` | (0,2,1) | `!important` + `--st-code-bg` | **побеждает, но только в dark** |
| Заголовок H3/H4 в пузырях | `app.css:33-34` | `.st-bubble h3` / `h4` | (0,1,1) | `color: var(--st-ink)` | текст = `text-1` |
| Закреплённый чат, заголовок | `index.html:93-96` | `.history-item[data-pinned="true"] .history-item__title-text` | (0,3,1) + `!important` | литерал `#d4af37` | **токены не участвуют** |
| Кнопки панели истории (вкл.) | `components.css:106-107` | `.st-btn--secondary[aria-pressed="true"]` | (0,2,0) | `--st-btn-green` | базовое |
| | `index.html:167-171` | `#history-drawer .st-btn--secondary[aria-pressed="true"]` | (1,2,0) | `--st-btn-green` + `color:#fff` | побеждает, текст захардкожен |
| | `history-module.js:349/369/395` | inline `style.background` | inline | `var(--st-btn-green, #006400)` | **inline побеждает всё** |

---

## 3. Главная таблица проблем

| # | Элемент | Ожидаемый токен | Реальный токен | Источник переопределения (файл:строка) | Причина | Последствие |
|---|---|---|---|---|---|---|
| P1 | Фон пузыря пользователя | `msg-user-bg` → `--st-msg-user-bg` | `--st-msg-user-bg` = `#006400` всегда | `tokens.css:58` (light), `tokens.css:101` (dark); `custom-theme.css:14-37` **не содержит** этой переменной | установленный `custom-theme.css` сгенерирован версией Lab **до 8.2** (шапка файла `custom-theme.css:3-12` сама перечисляет `msg-user-ink` как «не поддерживается») | выбранный в Lab цвет «Фон пузыря пользователя» не применяется: пузырь остаётся `#006400`, хотя `accent` пользователя `#4d833a` (`custom-theme.css:23`) |
| P2 | Текст пузыря пользователя | `msg-user-ink` | `--st-msg-user-ink = #ffffff` | `tokens.css:59,102`; отсутствует в `custom-theme.css` | то же устаревшее поколение файла | «Текст пузыря пользователя» из Lab игнорируется |
| P3 | Фон ответа модели | `msg-asst-bg` | `--st-surface` | `components.css:67`; `app.css:469-470` (light); карта Lab: `lab_core.js:258` | отдельной переменной в движке нет; токен объединён с `surface` (`lab_core.js:304`) | цвет «Фон ответа модели» из палитры **молча выбрасывается**: экспорт пишет его в `--st-surface`, а значение `surface` главный (`CSS_PRIMARY`, `lab_core.js:282`) |
| P4 | Текст ответа модели | в редакторе отдельного токена нет | `--st-ink-soft` (= `text-2`) | `components.css:65` | превью красит текст пузыря через `--st-text-1` (`theme-editor.src.html:102`) | правка `text-1` меняет цвет в превью, но не меняет основной текст ответа в приложении (там `text-2`) |
| P5 | Блок кода, фон/текст/граница | `code-bg`, `code-ink`, `code-line` | `--st-surface`, `--st-ink`, `--st-line` | `app.css:479-480, 488-490, 508` (все `!important`) | штатный `app.css` перебивает `components.css:79` | токен «Фон блока кода» работает **только** если пользовательский CSS содержит `!important`-блок (его генерирует `CSS_FORCES`, `lab_core.js:290-296`), и только для выбранного режима |
| P6 | Поверхности в светлом режиме | `surface`, `bg`, `surface-2` из темы Lab | значения `app.css:462-465` | `app.css:462-466` | дублирование трёх токенов селектором `html[data-theme="light"]`; если экспортировать тему в режиме `light`, нужен равный или более сильный селектор | пользовательская светлая тема может быть перебита «смягчающим» блоком app.css (зависит от порядка: `custom-theme.css` позже → побеждает; но при отключённой строке 270 цвета app.css) |
| P7 | Подсветка поиска (`mark`) | `mark`, `mark-ink`, `mark-active` | литералы `rgba(255,200,0,.6)`, `#ff9800` | `index.html:119`, `index.html:203-213` | Lab помечает их как `none` (`lab_core.js:272-274`) | три токена Lab не применяются вообще |
| P8 | Закреплённые чаты | должен наследовать текст/акцент | `#d4af37 !important` | `index.html:93-96` | «магия цвета» литералом | золотой цвет непереконфигурируем, контраст не проверяется Lab |
| P9 | Окно импорта | все токены темы | собственная жёсткая тёмная палитра | `import-module.js:17-39` (инъекция `<style>` в `<head>`), `:21-37` | CSS модуля импорта не использует переменные | при любой пользовательской теме окно импорта остаётся тёмно-серым (`#15161a`, `#0f1013`, `#33363d`) |
| P10 | Модалки истории/памяти, оверлеи | `bg/surface/ink/line` | частично `var()` с fallback'ами, частично литералы | `history-module.js:1099,1103,1114,1640-1658`; `app.js:1927-2017, 2647, 2806` | inline `style`-строки | цвет оверлея `rgba(0,0,0,.5/.7)` и `#fff` фиксированы; фон модалки зависит от темы, но только там, где автор вспомнил `var()` |
| P11 | Акцентные кнопки «лампового»/AI-режима | `accent` / `btn-*` | `#8b5cf6`, `#f5b301` | `app.js:1951,1954,1973,1991,2042-2044,2769,2852-2853`; `history-module.js:983,1003` | литералы в JS | фиолетовый/оранжевый не меняются ни в какой теме, конфликтуют с пользовательским акцентом |
| P12 | Подпись «Reasoning Limit (tokens)» | любой текстовый токен | **нет переменной** | `index.html:513` — `color: var(--st-text)` | `--st-text` нигде не объявлена, fallback нет |declaration invalid at computed-value time → цвет наследуется от родителя, Lab-токены на него не влияют |

---

## 4. Конфликты определений

1. **`--st-bg`, `--st-surface`, `--st-surface-2`** — объявлены трижды:
   `tokens.css:29-31` (`:root`), `app.css:463-465` (`html[data-theme="light"]`), `custom-theme.css:15-17` (`html[data-theme="dark"]`).
   В светлом режиме реально действуют `app.css:463-465` (специфичность `(0,1,1)` и поздний источник).
2. **`--st-msg-user-bg` / `--st-msg-user-ink`** — `tokens.css:58/59` (light), `tokens.css:101/102` (dark); в `custom-theme.css`
   отсутствуют → пользовательская тема не может их перекрыть, а `var()`-fallback на `--st-accent`
   (`app.css:444`, `components.css:66`) **не срабатывает**, потому что переменная уже определена.
3. **`--st-accent`** — `tokens.css:40/87` (оба режима одинаково `#006400`) и `custom-theme.css:23` → конфликта нет,
   но из-за п.2 акцент больше не управляет пузырём пользователя.
4. **`--st-line`** в `custom-theme.css:18` = `#d3ccc5` (почти белый на тёмном) — не конфликт каскада, но единственный
   писатель (`CSS_PRIMARY`, `lab_core.js:281`) тянет за собой рамку ответа модели и рамку кода (`app.css:480,490`).
5. **`--st-ink-soft` и `--st-ink-muted`** — в пользовательском файле оба равны `#a2988b` (`custom-theme.css:21-22`),
   то есть разделение ролей `text-2`/`text-3` из 8.2 в установленном файле не отражено (файл доран-8.2).
6. Дублирование правил для `.st-code` / `.st-code__head` / `.st-code pre`: `components.css:79-82` vs `app.css:478-509`
   vs `custom-theme.css:38-42` — три уровня, два с `!important`.

---

## 5. Все цветовые `!important` (и сопутствующие структурные)

| Файл:строка | Правило | Обоснованность |
|---|---|---|
| `app.css:3` | `[hidden] { display: none !important; }` | обоснованно (структурное, не цвет) |
| `app.css:400,407,432` | `position: static !important`, `transform: none !important` для `#history-drawer` | обоснованно (бой с `.st-drawer` из кита), цвета не касаются |
| `app.css:444` | `background-color: var(--st-msg-user-bg, var(--st-accent, #006400)) !important` | **спорно**: нужен только чтобы побить `components.css:66`; `!important` ломает возможность темы переопределять пузырь собственным `!important`-правилом меньшей специфичности |
| `app.css:479-484` | `.st-code` background/border/radius/margin/overflow/max-width `!important` | **обоснованно частично**: фон и граница конфликтуют с китом; `border-radius/margin/overflow` — шум, мешает темам |
| `app.css:488-490` | `.st-code__head` background/color/border `!important` | цвет `var(--st-ink-muted)` вместо ожидаемого `#9aa3ab` из `components.css:80` — спорно, но токенизировано |
| `app.css:491-495` | padding/font-size/flex/justify/align `!important` | необоснованно (layout), раздувает вес правил |
| `app.css:500-508` | `.st-code pre` 8 свойств `!important`, включая `color: var(--st-ink, #fff)` | **проблемно**: перенос строк полезен, но `color !important` перечёркивает `--st-code-ink` и `components.css:79` |
| `app.css:505` | `font-family: var(--st-font-mono, monospace) !important` | терпимо |
| `custom-theme.css:38-42` | 5 правил `html[data-theme="dark"] .st-code…` `!important` | обоснованно как единственный обход `app.css:479-509`; генерируется `CSS_FORCES` (`lab_core.js:290-296`) |
| `index.html:94` | `color: #d4af37 !important` | **необоснованно** для системы токенов: литерал, обходит и Lab, и `tokens.css` |

Всего `!important` в CSS приложения: **34** (включая структурные). Цветовых с переменными: 8 в `app.css`, 5 в `custom-theme.css`.

---

## 6. JS-стили, обходящие систему токенов

Инъекция CSS рантаймом:
- `import-module.js:17-39` — `document.createElement("style")` + `document.head.appendChild(css)`: полный набор цветов
  импортёра литералами (`#15161a`, `#e8e8ea`, `#33363d`, `#0f1013`, `#2b2e34`, `#8b8f98`, `#6b4f22`, `#211c12`).
  Инжект идёт **после** `custom-theme.css`, поэтому ни один токен темы его не переопределит.
- `app.js:2652` — `<style>` только с `@keyframes spin` (безопасно).

Inline `style.*` / `cssText` / шаблонные `style="…"` с цветом:

| Место | Что делает | Какой токен обходит |
|---|---|---|
| `history-module.js:349,354,369,374,395,401` | `btn.style.background = "var(--st-btn-green, #006400)"` | сам токен читает, но **инлайном**: любое правило темы для этих кнопок бессильно; fallback `#006400` маскирует отсутствие токена |
| `history-module.js:463-464` | `var(--st-accent-tint, …)`, `var(--st-btn-green, #006400)` | инлайн-обход `accent-tint`, `btn-green` |
| `history-module.js:983` | `style="border-left-color: #8b5cf6"` | `accent` / `line` (сниппет AI) |
| `history-module.js:1003` | `background:#8b5cf6;color:#fff` | `accent-ink`, `btn-ink`, `surface` |
| `history-module.js:1099,1640` | оверлей `rgba(0,0,0,0.5)` | `bg` / затемнение (`scrim` из `app.css:168` игнорируется) |
| `history-module.js:1103,1642` | `background:var(--st-surface,#fff); color:var(--st-ink,#000)` | читает токены, но инлайн + fallback-литералы |
| `history-module.js:1114,1658` | поля ввода модалок `border: var(--st-line,#ccc)`, `background: var(--st-surface-2,#f5f5f5)` | инлайн-обход `line`, `surface-2` |
| `app.js:1927,1941,1959,1982,1996,2007,2015` | модалка «Профили»: `background: var(--st-bg,#1e1e1e)`, `border: var(--st-line,#333)` | инлайн-обход `bg`, `line` |
| `app.js:1931,2070` | `var(--st-btn-blue,#282880)` + `color: white` | `btn-ink` (текст цветной кнопки захардкожен) |
| `app.js:1945,2016,2017` | `#b90000`, `#006400` литералом | `btn-red`, `btn-green` |
| `app.js:1951,1954,1973,1991,2042-2044,2769,2852-2853` | `#f5b301`, `#8b5cf6` | нет таких ролей в токенах вообще |
| `app.js:2647,2806` | `color:#fff` в оверлее | `ink` |
| `index.html:320-324` | inline `#006400`, `#004d00`, `#b90000`, `#ffffff` (панель навигации поиска) | `btn-green`, `btn-green-hover`, `btn-red`, `btn-ink` |
| `index.html:513` | `color: var(--st-text)` | переменная не определена (см. P12) |

Замечание: `style.setProperty` в приложении **не используется** — ни один модуль не пишет токены в `:root`
единственным вменяемым способом; всё делается инлайн-объявлениями на отдельных элементах.

---

## 7. Мёртвые переменные, незакрытые `var()`, опасные fallback'ы

### 7.1 Объявлены в `web/`, но не используются нигде в `web/` (6)

| Переменная | Объявление |
|---|---|
| `--st-fw-regular` | `tokens.css:15` |
| `--st-icon` | `tokens.css:37` (light), `tokens.css:83` (dark) — единственная цветовая мёртвая роль |
| `--st-r-xl` | `tokens.css:23` |
| `--st-s-10`, `--st-s-12`, `--st-s-16` | `tokens.css:20` |

### 7.2 Используется без объявления (1)

| Переменная | Место использования |
|---|---|
| `--st-text` | `index.html:513` (`var(--st-text)` без fallback) — объявления нет ни в одном файле |

### 7.3 Fallback'ы, маскирующие отсутствие токена (все `var(--x, value)` в `web/`)

| Переменная | Fallback'ы |
|---|---|
| `--st-msg-user-bg` | `components.css:66` `var(--st-accent)`; `app.css:444` `var(--st-accent, #006400)` — **самый опасный**: создаёт видимость, что акцент управляет пузырём, хотя переменная всегда определена из `tokens.css:58/101` |
| `--st-msg-user-ink` | `components.css:66` `var(--st-accent-ink)`; `app.css:445` `#fff` |
| `--st-surface` | `app.css:345 #222`, `app.css:470 #ffffff`, `app.css:479 #1e1e1e` — разные значения для одного токена, тёмные/светлые одновременно |
| `--st-ink` | `app.css:508 #fff` — светлый fallback в правиле, работающем и в светлой теме |
| `--st-line` | `app.css:343 rgba(255,255,255,.10)`, `app.css:480/490 #333` |
| `--st-surface-2` | `app.css:267,333 rgba(255,255,255,.05)`, `app.css:375 rgba(255,255,255,.07)`, `app.css:488 #2a2a2a` |
| `--st-ink-muted` | `app.css:207,291,303 #6f6f6f`, `app.css:489 #aaa` |
| `--st-ink-soft` | `app.css:346 inherit` |
| `--st-focus` | `app.css:327 #282880` |
| `--st-btn-ink` | `components.css:106,107,108,110 #fff` |
| `--st-btn-secondary-bg` | `components.css:102 transparent` |
| `--st-toggle-thumb` | `components.css:124 #fff` |
| `--st-btn-green` / `--st-btn-green-hover` / `--st-btn-blue` | `index.html:156,158,168,170` |
| `--st-sh-pop` | `app.css:347 0 8px 24px rgba(0,0,0,.35)` |
| `--st-font-mono` | `app.css:505 monospace` |
| плюс ~30 fallback'ов внутри inline-строк JS (раздел 6) |

### 7.4 Переменные, существующие только в ThemeLab (в `web/` их нет) — 18

`--st-surface-3`, `--st-text-1`, `--st-text-2`, `--st-text-3`, `--st-h2`, `--st-h3`, `--st-h4`, `--st-link`,
`--st-link-hover`, `--st-mark`, `--st-mark-ink`, `--st-mark-active`, `--st-sel`, `--st-code-line`,
`--st-msg-asst-bg`, `--st-msg-asst-line`, `--st-mono`, `--st-r`
(объявления: `ThemeLab/themes.css:12-44` и далее по каждому пресету; `--st-mono`, `--st-r` — `theme-editor.src.html:9-10`).

---

## 8. Соответствие Theme Lab ↔ движок (9 токенов + разбор карты)

Легенда: **Редактор** — есть ли токен в `TOKEN_GROUPS`; **Экспорт** — что пишет `buildThemeCss` (`lab_core.js:313-356`);
**Движок** — есть ли переменная в `web/*`; **Компонент** — кто её реально читает; **Preview** — `theme-editor.src.html:89-129`.

| Токен | В редакторе | Экспортируется в | Переменная в движке | Используется компонентом | Подмена другим токеном | Preview = реальность? |
|---|---|---|---|---|---|---|
| `bg` | да (`lab_core.js:55`) | `--st-bg` (`lab_core.js:227`) | `tokens.css:29,75` | `components.css:3` (html/body), `app.css:345` (модалки) | в светлом режиме перебивается `app.css:464` | да, кроме светлого режима (P6) |
| `surface` | да | `--st-surface` (`lab_core.js:228`, писатель — `surface`, `lab_core.js:282`) | `tokens.css:30,76` | `components.css:12,30,67,85,92`; `app.css:470,479` | **да**: в него же попадает `msg-asst-bg` (`lab_core.js:304`) | частично: фон ответа показан отдельно от карточек, в приложении это одна переменная |
| `accent` | да (`lab_core.js:65`) | `--st-accent` (`lab_core.js:239`) | `tokens.css:40,87` | `components.css:19,39,45,125`; `app.css:50` | нет | да; но в превью `accent` больше не красит пузырь пользователя, и в приложении тоже |
| `line` | да (`lab_core.js:63`) | `--st-line` (`lab_core.js:231`) | `tokens.css:32,78` | `components.css:12,17,24,30,67,92`; `app.css:480,490` | **да**: объединён с `msg-asst-line` и `code-line` (`lab_core.js:302`) | нет: в превью рамка ответа (`--st-msg-asst-line`) рисуется отдельным цветом, в приложении она всегда = `line` |
| `text-1` | да (`lab_core.js:59`) | `--st-ink` (`lab_core.js:233`, status partial) | `tokens.css:34,80` | `components.css:3` (body), `app.css:11,33,34,508` | **да**: `text-1` дополнительно красит H3/H4 (`app.css:33-34`) | частично: в превью `text-1` — это ещё и основной текст пузыря (`theme-editor.src.html:102`), в приложении текст пузыря = `text-2` (`components.css:65`) |
| `msg-user-bg` | да (`lab_core.js:75`) | `--st-msg-user-bg` (`lab_core.js:256`, писатель `lab_core.js:284`) | **да**: `tokens.css:58,101` | **да**: `components.css:66`, `app.css:444` | нет (после 8.2) | **в превью да**; в установленном `custom-theme.css` переменной нет → в реальном UI цвет не меняется (P1) |
| `msg-user-ink` | да (`lab_core.js:75`) | `--st-msg-user-ink` (`lab_core.js:257`) | **да**: `tokens.css:59,102` | **да**: `components.css:66`, `app.css:445` | нет | как выше (P2) |
| `msg-asst-bg` | да (`lab_core.js:76`) | **`--st-surface`** (`lab_core.js:258`, `304`) | **нет** `--st-msg-asst-bg` в `web/*` | фон ответа: `components.css:67`, `app.css:470` | **да**, полностью подменён `surface` | **НЕТ**: превью читает `--st-msg-asst-bg` (`theme-editor.src.html:102`, значения — `themes.css:30,76,122…`), приложение — `--st-surface` |
| `msg-asst-ink` | **нет такого токена в редакторе** | — | — | текст ответа = `--st-ink-soft` (`components.css:65`) | роль отдаётся `text-2` | **НЕТ**: превью красит текст ответа через `--st-text-1` (`theme-editor.src.html:102`) |

### Общий разбор карты `lab_core.js`

- Всего токенов в `CSS_MAP`: **49**; уникальных переменных движка: **36**; статусы: **full 33 / partial 9 / none 7**.
- Токены `none` (значение не доезжает никогда): `surface-3`, `h2`, `link-hover`, `mark`, `mark-ink`, `mark-active`, `sel`
  (`lab_core.js:230,236,245,272-275`). Для них Lab честно не заводит фиктивных переменных.
- Токены `partial` (доезжают, но подменены/объединены): `text-1` (233), `h3` (237), `h4` (238), `link` (244),
  `msg-asst-bg` (258), `msg-asst-line` (259), `code-bg` (269), `code-ink` (270), `code-line` (271).
- В `buildThemeCss` значение переменной пишет только «главный» токен (`CSS_PRIMARY`, `lab_core.js:280-287`);
  значения подчинённых токенов **теряются без предупреждения** — фиксируется лишь в `report.merges`
  (`lab_core.js:329-333`), которую UI показывает справочно (`theme-editor.src.html:181,197,710`).
- Экспорт пишется в режиме одного выбранного режима (`scope = html[data-theme="…"]`, `lab_core.js:314-315`):
  второй режим остаётся штатным. Отсюда: пользовательская тема, собранная для `dark`, вообще не действует в `light`.
- Старая палитра (сохранённая до 8.2) даёт `report.missing` — 13 ролей не экспортируются
  (`focus`, `btn-green-hover`, `btn-blue-hover`, `btn-red-hover`, `btn-ink`, `btn-secondary-bg`, `switch-thumb`,
  `info-tint/text`, `warn-tint/text`, `danger-tint/text`).

### Проверка установленного `custom-theme.css` против текущей карты

Текущий `web/custom-theme.css` содержит **21 переменную** (`custom-theme.css:15-35`), тогда как `buildThemeCss`
текущей версией выдаёт **36**. В файле отсутствуют, например: `--st-focus`, `--st-msg-user-bg`, `--st-msg-user-ink`,
`--st-btn-ink`, `--st-btn-secondary-bg`, `--st-toggle-thumb`, `--st-btn-*-hover`, `--st-info/warn/danger-tint/-text`.
Шапка файла (`custom-theme.css:3-4`: «полностью: 16 · частично: 11 · не применяется: 9», «не поддерживаются: … msg-user-ink …»)
соответствует генератору **до 8.2**, а не текущему `lab_core.js` (текущий генератор дал бы 33/9/7).
Это ключевой практический вывод: часть пользовательских цветов не применяется не из-за каскада, а потому что
файл темы устарел относительно движка токенов.

---

## 9. Подтверждение известного расхождения `msg-asst-bg` (перепроверено на текущих файлах)

**Подтверждается для `msg-asst-bg` — без изменений:**
- `--st-msg-asst-bg` **не определена и не используется ни в одном файле `web/`** (проверка перебором всех
  `var()`/объявлений: раздел 7.4; первое объявление — только `ThemeLab/themes.css:30`).
- Фон ответа модели в приложении: `web/components.css:67` — `background: var(--st-surface)`, и в светлом режиме
  `web/app.css:469-470` — `background-color: var(--st-surface, #ffffff)`.
- Карта Lab: `ThemeLab/lab_core.js:258` — `"msg-asst-bg": { var: ["--st-surface"], status: "partial" }`,
  объединение `ThemeLab/lab_core.js:304`.
- Превью редактора: `ThemeLab/theme-editor.src.html:102` — `.asst .bubble{background:var(--st-msg-asst-bg); …}`
  (то же в собранной копии `ThemeLab/theme-lab.html:875`).
- Итог: **превью показывает один цвет (независимый `--st-msg-asst-bg`), приложение рисует другой (`--st-surface`)**.
  Экспорт из Lab значение `msg-asst-bg` выбрасывает (главный писатель `--st-surface` — `surface`, `lab_core.js:282`).

**Уточняется (старая формулировка частично устарела) для `msg-user-bg`:**
- `--st-msg-user-bg` **есть** как отдельная переменная: `web/tokens.css:58` (light) и `web/tokens.css:101` (dark);
  читается в `web/components.css:66` и `web/app.css:444` (последнее — с `!important`); карта Lab: `lab_core.js:256`,
  писатель — `lab_core.js:284`.
- Значит утверждение «отдельной переменной фона пузыря пользователя нет» верно **только для установленного сейчас
  `web/custom-theme.css`**: в нём `--st-msg-user-bg` отсутствует (весь список переменных — `custom-theme.css:15-35`,
  строки 15-36), а в шапке файла это прямо заявлено (`custom-theme.css:7`: «accent = msg-user-bg → --st-accent;
  отдельной переменной фона пузыря пользователя нет»). Файл сгенерирован до 8.2.
- Практическое следствие: сейчас `var(--st-msg-user-bg, var(--st-accent, #006400))` (`app.css:444`) всегда берёт
  определённое значение из `tokens.css:101` (`#006400`), то есть ни пользовательская тема, ни акцент пользователя
  на пузырь не влияют.

---

## 10. Что не удалось проверить статически (нужны runtime-замеры)

1. **Фактическое вычисленное значение `--st-msg-user-bg`** в живом окне (какой именно блок победил при
   включённом `custom-theme.css` и включённом `app.css:462-466`) — нужен `getComputedStyle` в DevTools.
2. **Реальный порядок применения `custom-theme.css` при кэше браузера/оболочки**: у трёх штатных файлов стоит
   `?v=2026-11-28f` (`index.html:8-10`), у темы — нет (`index.html:270`). Статически видно намерение, но не факт,
   какая версия файла реально загружается (предположение: устаревшая копия в кэше оболочки).
3. **Итоговая специфичность в живом DOM для инлайн-стилей JS** (модалки `history-module.js:1099+`, память `app.js:1927+`) —
   инлайн выигрывает всегда, но какие из них перекрываются `!important` из `app.css:478-509`, видно только в инспекторе.
4. **Наследование `color-scheme`**: `tokens.css:70` (`:root`, light), `tokens.css:113` (dark), `custom-theme.css:36` —
   формально последний выигрывает, но фактическое поведение скроллбаров/полей ввода зависит от браузера.
5. **Правило `index.html:35`** (`body:has(#view-chat[hidden]) #chat-header { display: none; }`) и `app.css:3 [hidden] !important` —
   поддержка `:has()` в целевой оболочке не проверена.
6. **Контрастность пользовательской темы**: `custom-theme.css:18` (`--st-line:#d3ccc5` на `--st-bg:#1d1a17`) и
   золотой `#d4af37` (`index.html:94`) статически не измерялись WCAG-инструментами приложения, т.к. Lab их не проверяет
   (роли вне карты).
7. **Какие пресеты `palettes.js`/`themes.css` реально выбираются пользователем** (`localStorage`
   `strata.lab.current` / `strata.lab.variants`, `theme-editor.src.html:290-301,605,729`) — runtime-состояние.
8. **Предположение**: расхождение превью и приложения по `msg-asst-bg` и по цвету текста ответа является основной
   причиной жалоб «отдельные цвета не применяются»; для `msg-user-bg/ink` причина — устаревший
   `custom-theme.css`. Обе гипотезы требуют одной runtime-проверки: снимок `getComputedStyle` пузыря пользователя
   и ответа модели до и после перегенерации темы редактором.
