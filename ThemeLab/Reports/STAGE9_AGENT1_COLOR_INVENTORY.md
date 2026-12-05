# STAGE 9 · AGENT 1 — Инвентаризация цветовых значений StrawBerry

Отчёт создан в режиме **ТОЛЬКО ЧТЕНИЕ**. Единственная запись — этот файл.
Исходники приложения, CSS/JS/HTML, Theme Lab и пользовательские данные **не изменялись**.

---

## 1. Область аудита и метод проверки

### 1.1 Что аудировано (активный код)

| Файл | Байт | Строк | Статус |
|---|---:|---:|---|
| `G:\Strawberry\web\tokens.css` | 5 646 | 114 | прочитан полностью |
| `G:\Strawberry\web\app.css` | 22 468 | 512 | прочитан полностью (сегментами) |
| `G:\Strawberry\web\components.css` | 11 333 | 135 | прочитан полностью |
| `G:\Strawberry\web\custom-theme.css` | 3 250 | 42 | прочитан полностью |
| `G:\Strawberry\web\index.html` | 32 030 | 635 | прочитан (цветовые строки) |
| `G:\Strawberry\web\app.js` | 165 606 | 3 114 | grep + чтение участков с цветами |
| `G:\Strawberry\web\history-module.js` | 88 524 | ~1 960 | grep + чтение участков |
| `G:\Strawberry\web\import-module.js` | 14 282 | 246 | прочитан (инжектируемый `<style>`) |
| `G:\Strawberry\web\monitor.html` | — | — | прочитан (весь CSS в `<style>` стр. 7–12) |
| `G:\Strawberry\web\monitor.js` | — | — | grep (цветов нет) |
| `G:\Strawberry\web\connections.js`, `providers.js`, `transport.js`, `image-adapters.js`, `lamp-profile.js` | — | — | grep (цветов нет) |
| `G:\Strawberry\web\sprite.svg` | — | 33 | прочитан (цветов нет, только `currentColor`) |
| `G:\Strawberry\ThemeLab\lab_core.js` | 28 250 | 366 | прочитан (токены, дефолты, генератор CSS) |
| `G:\Strawberry\ThemeLab\palettes.js` | — | 794 | grep + границы 18 палитр (630 HEX) |
| `G:\Strawberry\ThemeLab\themes.css` | 23 515 | 832 | 18 блоков `[data-theme=…]` (630 HEX) |
| `G:\Strawberry\ThemeLab\theme-editor.src.html` | 49 829 | ~330 | grep + чтение `<style>` |
| `G:\Strawberry\ThemeLab\theme-lab.html` | 47 732 | ~1 215 | 18 блоков палитр + UI-стили + JS |
| `G:\Strawberry\ThemeLab\lab_links.js` | 7 713 | — | grep (1 литерал-заглушка) |

`G:\Strawberry\web\fonts\` — **только упоминание содержимого** (шрифты, цветов нет):
`OFL.txt` (4 389), `outfit-latin-ext-wght.woff2` (14 808), `outfit-latin-wght.woff2` (32 292).
Подключение: `tokens.css:6–7` — `@font-face` Outfit, путь `../fonts/outfit-latin-wght.woff2`.

### 1.2 Что НЕ аудировано как активный код (бэкапы — только факт существования)

В `G:\Strawberry\web\`: `app.css.bak-stage82pre`, `components.css.bak-stage82pre`,
`tokens.css.bak-stage82pre`, `custom-theme.css.bak-stage82pre`, `custom-theme1.css`,
`app.js.bak-20261107-03/-04/-05/-07`, `app.js.bak-20261119-01`,
`history-module.js.bak-20261107-06/-07`, `history-module.js.stage161.bak`,
`history-module.js.stage162pre.bak`, `index.html.bak-20261107-05`,
`providers.js.bak-20261107-07`, `providers.js.bak-20261119-01`.
Также: каталоги `web_backup_stage15`, `install-backup`, `backup/` (вне области аудита).
Вне списка активных файлов Theme Lab: `theme-editor.html` (130 419 байт) —
**Предположение:** сборка/производная от `theme-editor.src.html`, не аудитирована построчно.

### 1.3 Метод проверки (воспроизводимость)

`rg` в системе **отсутствует** (`Get-Command rg` пуст), поэтому использован PowerShell `Select-String`.

```powershell
# 1) Все цветовые литералы и var()-обращения по активным файлам
$p = '#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|var\(--|:\s*white|:\s*black'
Select-String -Path 'G:\Strawberry\web\app.js' -Pattern $p |
  ForEach-Object { "$($_.LineNumber): $($_.Line.Trim())" }

# 2) Объявления CSS-переменных
Select-String -Path <file> -Pattern '^\s*--[a-zA-Z0-9-]+\s*:'

# 3) Обращения с fallback
Select-String -Path <file> -Pattern 'var\(\s*--[a-zA-Z0-9-]+\s*,' -AllMatches

# 4) Частоты HEX + все места (раздел 4)
Select-String -Path <files> -Pattern '#[0-9a-fA-F]{3,8}\b' -AllMatches

# 5) Именованные цвета
Select-String -Path <file> -Pattern '(?<![\w-])(white|black|gray|...)(?![\w-])'

# 6) Динамика в JS
Select-String -Path <file> -Pattern '\.style\.[a-zA-Z]+|setProperty|cssText'

# 7) Итоговый подсчёт (раздел 1.4) — см. счётчики ниже
```

Длинные выводы обрезались harness-ом посередине, поэтому каждый файл дополнительно
читался участками (`read` с offset/limit) — все номера строк в отчёте взяты построчно.

Baseline-снимок (размеры/даты, до аудита): `G:\Strawberry\ThemeLab\Reports\.stage9-baseline.txt`.
В `G:\Strawberry` **нет git-репозитория** — контроль неизменности по baseline-размерам.

### 1.4 Счётчики (автоматический подсчёт)

| Файл | HEX | rgb()/rgba() | hsl() | именованные | `var()` всего | `var(--x, fallback)` | объявлений `--x:` |
|---|---:|---:|---:|---:|---:|---:|---:|
| `web/tokens.css` | 71 | 19 | 0 | 1 | 0 | 0 | 70 |
| `web/app.css` | 20 | 8 | 0 | 1 | 192 | 22 | 3 |
| `web/components.css` | 8 | 5 | 0 | 0 | 169 | 8 | 0 |
| `web/index.html` | 19 | 5 | 0 | 0 | 23 | 4 | 0 |
| `web/app.js` | 67 | 6 | 0 | 3 | 33 | 30 | 0 |
| `web/history-module.js` | 20 | 5 | 0 | 0 | 22 | 21 | 0 |
| `web/import-module.js` | 14 | 1 | 0 | 0 | 0 | 0 | 0 |
| `web/custom-theme.css` | 21 | 0 | 0 | 0 | 5 | 0 | 21 |
| `web/monitor.html` | 0 | 0 | 0 | 0 | 59 | 0 | 0 |
| `web/monitor.js`, `sprite.svg`, `connections.js`, `providers.js`, `transport.js`, `lamp-profile.js` | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `web/image-adapters.js` | 0 | 0 | 0 | 1* | 0 | 0 | 0 |
| `ThemeLab/lab_core.js` | 16 | 5 | 6 | 0 | 7 | 0 | 0 |
| `ThemeLab/palettes.js` | 630 | 0 | 0 | 0 | 0 | 0 | 0 |
| `ThemeLab/themes.css` | 630 | 0 | 0 | 0 | 108 | 0 | 738 |
| `ThemeLab/theme-editor.src.html` | 15 | 1 | 2 | 2 | 143 | 0 | 3 |
| `ThemeLab/theme-lab.html` | 631 | 0 | 0 | 2 | 214 | 0 | 739 |
| `ThemeLab/lab_links.js` | 1 | 0 | 0 | 1* | 0 | 0 | 0 |

\* ложные срабатывания: в `image-adapters.js` и `lab_links.js` слово «black/white» вне цветового контекста.
В `app.js` среди HEX также ложные: `#596` (362), `#112` (442), `#588` (504), `#564` (601), `#1392` (1402), `#843` (1404) — номера issue в комментариях.

**Итого по активным файлам приложения (`web\`):** HEX 240 (−6 ложных = **234 реальных**),
`rgb()/rgba()` **49**, `hsl()` **0**, именованных **4** (`white`/`#fff`-эквиваленты: `app.js:1931,1935,2016,2017` — `white`, `app.css:113` `black` в `color-mix`),
`var()`-обращений **495**, из них **с fallback 85**.
**Theme Lab:** HEX 1 907 (из них 1 891 — палитры/темы), `hsl()` 6, `var()` 472.

---

## 2. Главная таблица цветовых значений

Категории: 1 семантика темы · 2 компонент · 3 сообщение · 4 состояние · 5 статус ·
6 подсветка поиска · 7 код · 8 бренд/декор · 9 тень/рамка/затемнение · 10 только Theme Lab · 11 fallback.

### 2.1 `web/tokens.css` — токены темы (категория 1)

| Файл | Строка | Элемент | Значение | Тип | Кат | Токен | Комментарий |
|---|---|---|---|---|---|---|---|
| tokens.css | 29–31 | `:root` bg/surface/surface-2 | `#f9fafb` `#ffffff` `#f7f7f7` | custom property | 1 | `--st-bg/-surface/-surface-2` | light-база |
| tokens.css | 32–33 | `:root` line/line-soft | `#dee5ee` `#eeeeee` | custom property | 1/9 | `--st-line`, `--st-line-soft` | рамки |
| tokens.css | 34–36 | `:root` ink/ink-soft/ink-muted | `#221e1f` `#303030` `#6f6f6f` | custom property | 1 | `--st-ink/-ink-soft/-ink-muted` | текст |
| tokens.css | 37 | `:root` icon | `#2F384C` | custom property | 1 | `--st-icon` | единств. HEX в верхнем регистре |
| tokens.css | 39–43 | accent / hover / ink / tint / text | `#006400` `#004d00` `#ffffff` `#e8efe8` `#006400` | custom property | 1/8 | `--st-accent*` | брендовый тёмно-зелёный |
| tokens.css | 44 | `:root` focus | `#282880` | custom property | 1/4 | `--st-focus` | индиго-фокус |
| tokens.css | 45–53 | btn green/blue/red + hover + ink + secondary | `#006400` `#004d00` `#282880` `#1e1e66` `#b90000` `#940000` `#ffffff` `transparent` | custom property | 1/2 | `--st-btn-*` | `transparent` — ключевое слово |
| tokens.css | 54–55 | toggle-thumb / msg-user | `#ffffff` `#006400` | custom property | 1/3 | `--st-toggle-thumb`, `--st-msg-user-bg` | |
| tokens.css | 56–57 | msg-user-ink | `#ffffff` | custom property | 1/3 | `--st-msg-user-ink` | |
| tokens.css | 58–61 | info / tint / text | `#0f97ff` `#e8f4ff` `#0668c2` | custom property | 1/5 | `--st-info*` | статус info |
| tokens.css | 62 | warn / tint / text | `#e39b0b` `#fff6e0` `#8a5a00` | custom property | 1/5 | `--st-warn*` | статус warn |
| tokens.css | 63 | danger / tint / text | `#b90000` `#f6e9e9` `#9c0000` | custom property | 1/5 | `--st-danger*` | статус danger |
| tokens.css | 64–65 | code-bg / code-ink | `#1b1f23` `#e6e9ec` | custom property | 1/7 | `--st-code-bg/-ink` | код всегда тёмный в light |
| tokens.css | 66–68 | тени | `rgba(0,0,0,.01/.02/.06)`, `rgba(15,23,42,.08/.06)` | rgba() | 1/9 | `--st-sh-card/-bar/-pop` | |
| tokens.css | 69 | `color-scheme` | `light` | свойство | 1 | — | |
| tokens.css | 74–77 | `[data-theme="dark"]` bg/surface/surface-2/line | `#0e1113` `#161a1d` `#1d2226` `#2a3036` | custom property | 1 | `--st-*` | dark-база |
| tokens.css | 78–83 | line-soft / ink / ink-soft / ink-muted / icon | `#22272c` `#eef1f3` `#c7cdd3` `#8e979f` `#c7cdd3` | custom property | 1 | `--st-*` | `--st-icon` = `--st-ink-soft` |
| tokens.css | 84–91 | accent/hover/tint/text, focus | `#006400` `#007d00` `rgba(0,100,0,.20)` `#6fae6f` `#4b4bb0` | custom property + rgba | 1 | `--st-accent*`, `--st-focus` | tint — rgba вместо HEX |
| tokens.css | 92–96 | btn-hovers dark | `#007d00` `#3a3aa8` `#d41414` | custom property | 1/4 | `--st-btn-*-hover` | |
| tokens.css | 97–107 | status dark | `#3aa9ff` `rgba(58,169,255,.12)` `#7cc4ff`; `#f5b53d` `rgba(245,181,61,.12)` `#f8c96a`; `#b90000` `rgba(185,0,0,.18)` `#e69a9a` | custom property + rgba | 1/5 | `--st-info*/warn*/danger*` | |
| tokens.css | 108 | code-bg/ink dark | `#0a0c0e` `#e6e9ec` | custom property | 1/7 | `--st-code-*` | `--st-code-ink` не меняется |
| tokens.css | 109–112 | тени dark | `rgba(0,0,0,.22/.28/.45)`, `rgba(0,0,0,.45)` | rgba() | 1/9 | `--st-sh-*` | |
| tokens.css | 113 | `color-scheme` | `dark` | свойство | 1 | — | |

### 2.2 `web/app.css` — компоненты чата/монитора (кат. 2–4, 6, 7, 9, 11)

| Файл | Строка | Элемент | Значение | Тип | Кат | Токен | Комментарий |
|---|---|---|---|---|---|---|---|
| app.css | 9 | `.muted` (9 правил) | `color: var(--st-ink-muted)` | var | 2 | `--st-ink-muted` | без fallback |
| app.css | 33–34 | `.st-bubble h3/h4` | `var(--st-ink)` | var | 2 | `--st-ink` | причина объединения text-1=h3=h4 |
| app.css | 35 | `code.inline` | `background: var(--st-surface-2)`, `border: var(--st-line-soft)` | var | 2/7 | `--st-surface-2` | инлайн-код, не код-блок |
| app.css | 50 | `.cursor::after` | `background: var(--st-accent)` | var | 2/4 | `--st-accent` | каретка генерации |
| app.css | 52 | `.msg-error` | `color: var(--st-danger-text)`, `background: var(--st-danger-tint)` | var | 2/5 | `--st-danger-*` | |
| app.css | 60 | `.tool-call[data-state="error"]` | `border-color: color-mix(in srgb, var(--st-danger) 35%, var(--st-line))` | color-mix | 2/5/9 | `--st-danger` |mix, не токен |
| app.css | 64–65 | `.tool-call__out` | `color: var(--st-ink-soft)`, `background: var(--st-surface)`, `border: var(--st-line-soft)` | var | 2/7 | `--st-*` | |
| app.css | 82 | `.st-composer.dragging` | `outline: 2px dashed var(--st-accent)` | var | 4 | `--st-accent` | drag-over |
| app.css | 84 | `.chip` | `background: var(--st-surface-2)`, `border: var(--st-line)`, `color: var(--st-ink-soft)` | var | 2 | `--st-*` | |
| app.css | 89 | `a.chip:hover` | `border-color: var(--st-accent)`, `color: var(--st-ink)`, `background: var(--st-accent-tint)` | var | 4 | `--st-accent*` | hover |
| app.css | 113 | `.speed-prefill` | `color: color-mix(in srgb, var(--st-accent) 65%, black)` | color-mix + именованный | 2/9 | `--st-accent` | **`black` зашит** |
| app.css | 114–115 | `.st-metric__spark[data-tone=warn/info]` | `var(--st-warn)` / `var(--st-info)` | var | 5 | `--st-warn/-info` | |
| app.css | 144 | `.mcp-server` | `border-top: 1px solid var(--st-line-soft)` | var | 9 | `--st-line-soft` | |
| app.css | 156–157 | `.facts dt/dd` | `var(--st-ink-muted)` / `var(--st-ink-soft)` | var | 2 | `--st-ink-*` | |
| app.css | 162 | `.toggle-row` | `color: var(--st-ink-soft)` | var | 2 | `--st-ink-soft` | |
| app.css | 168 | `.scrim` | `background: rgba(15, 23, 42, .18)` | rgba | 9 | **нет токена** | затемнение, не зависит от темы |
| app.css | 169–174 | `.seg`, `.seg button`, `[aria-checked="true"]` | `var(--st-surface-2)`, `var(--st-line)`, `var(--st-ink-muted)`; `var(--st-surface)`, `var(--st-ink)`, `var(--st-sh-card)` | var | 2/4 | `--st-*` | сегмент-переключатель |
| app.css | 207 | правило с muted | `var(--st-ink-muted, #6f6f6f)` | var+fallback | 11 | `--st-ink-muted` | fallback = light-значение |
| app.css | 247–250 | `.history-item--current` | `background: rgba(255,165,0,0.06)` | rgba | 6/4 | **нет токена** | текущий чат в поиске |
| app.css | 260 | `.history-item--current::before` | `background: #f59e0b` | HEX | 6/4 | **нет токена** | оранжевая метка |
| app.css | 267 | hover-правило | `var(--st-surface-2, rgba(255,255,255,0.05))` | var+fallback | 11 | `--st-surface-2` | fallback — rgba (dark-логика) |
| app.css | 291 | muted | `var(--st-ink-muted, #6f6f6f)` | var+fallback | 11 | `--st-ink-muted` | |
| app.css | 303 | muted | `var(--st-ink-muted, #6f6f6f)` | var+fallback | 11 | `--st-ink-muted` | |
| app.css | 327 | `:focus-visible`-правило | `outline: 2px solid var(--st-focus, #282880)` | var+fallback | 4/11 | `--st-focus` | |
| app.css | 333 | hover | `var(--st-surface-2, rgba(255,255,255,0.07))` | var+fallback | 11 | `--st-surface-2` | |
| app.css | 343–347 | попап истории | `var(--st-line, rgba(255,255,255,0.10))`, `var(--st-surface, #222)`, `var(--st-ink-soft, inherit)`, `var(--st-sh-pop, 0 8px 24px rgba(0,0,0,0.35))` | var+fallback | 11 | `--st-line/-surface/-ink-soft/-sh-pop` | смешанные fallback'ы |
| app.css | 443–446 | `.st-msg--user .st-bubble` | `background-color: var(--st-msg-user-bg, var(--st-accent, #006400)) !important`; `color: var(--st-msg-user-ink, #fff)` | var (вложенный fallback) + `!important` | 3/11 | `--st-msg-user-bg` | каскад через `!important` |
| app.css | 449–450 | `.st-msg--highlighted` | `outline: 3px solid #f59e0b` | HEX | 6 | **нет токена** | найденное сообщение |
| app.css | 457 | `@keyframes flash-outline` | `0% outline-color: #f59e0b → 100% transparent` | HEX + ключевое | 6/9 | **нет токена** | анимация |
| app.css | 462–466 | `html[data-theme="light"]` | `--st-surface:#f8f9fa; --st-bg:#f0f2f5; --st-surface-2:#e9ecef` | custom property | 1 | `--st-bg/-surface/-surface-2` | **конфликт с tokens.css:29–31** |
| app.css | 470–471 | `html[data-theme="light"] .st-msg--assistant .st-bubble` | `background-color: var(--st-surface,#ffffff)`; `box-shadow: 0 1px 3px rgba(0,0,0,0.05)` | var+fallback / rgba | 3/9/11 | `--st-surface` | |
| app.css | 478–480 | «ФИКС БЛОКОВ КОДА» `.st-code` | `background: var(--st-surface,#1e1e1e) !important`, `border: var(--st-line,#333) !important` | var+fallback + `!important` | 7/11 | `--st-surface` (а не `--st-code-bg`) | **код перекрашен на surface** |
| app.css | 487–490 | `.st-code__head` | `background: var(--st-surface-2,#2a2a2a)`, `color: var(--st-ink-muted,#aaa)`, `border-bottom: var(--st-line,#333)` | var+fallback + `!important` | 7/11 | `--st-surface-2/-ink-muted/-line` | |
| app.css | 508 | `.st-code pre` | `color: var(--st-ink,#fff)` + `var(--st-font-mono, monospace)` | var+fallback + `!important` | 7/11 | `--st-ink` | |
| app.css | 512 | `.st-toasts` | `z-index:100000` | — | — | — | не цвет |

### 2.3 `web/components.css` — библиотека компонентов (кат. 2, 4, 5, 9, 11)

| Файл | Строка | Элемент | Значение | Тип | Кат | Токен |
|---|---|---|---|---|---|---|
| components.css | 3 | `html,body` | `background: var(--st-bg)`, `color: var(--st-ink)` | var | 1/2 | `--st-bg`, `--st-ink` |
| components.css | 4 | `a` | `color: var(--st-accent-text)` | var | 2 | `--st-accent-text` |
| components.css | 5 | `:focus-visible` | `outline: 2px solid var(--st-focus)` | var | 4 | `--st-focus` |
| components.css | 8 | `.st-icon` | `color: inherit` | ключевое | 2 | — |
| components.css | 12 | `.st-header` | `var(--st-surface)`, `border-bottom: 1px solid var(--st-line)` | var | 2/9 | `--st-surface/-line` |
| components.css | 17–18 | `.st-pill`, `.st-pill__dot` | `var(--st-line)`, `var(--st-surface-2)`, `var(--st-ink-soft)`, `var(--st-ink-muted)` | var | 2 | `--st-*` |
| components.css | 19–21 | `[data-state=generating/reading/queued] .st-pill__dot` | `var(--st-accent)`+`var(--st-accent-tint)`; `var(--st-info)`+`var(--st-info-tint)`; `var(--st-warn)` | var | 5/4 | `--st-accent*`, `--st-info*`, `--st-warn` |
| components.css | 24–27 | `.st-tabs`, `.st-tab`, `[aria-selected="true"]`, `:hover` | `var(--st-surface-2)`, `var(--st-line)`, `var(--st-ink-muted)`, `var(--st-ink)`, `var(--st-surface)`, `var(--st-sh-card)` | var | 2/4 | `--st-*` |
| components.css | 30 | `.st-card` | `var(--st-surface)`, `var(--st-line)`, `var(--st-sh-card)` | var | 2/9 | `--st-*` |
| components.css | 32–35 | `.st-metric__label/value/unit/spark` | `var(--st-ink-muted)`, `var(--st-accent)` | var | 2 | `--st-*` |
| components.css | 38–42 | `.st-progress`, `__bar`, `[data-tone=info/warn/danger]` | `var(--st-surface-2)`, `var(--st-line-soft)`, `var(--st-accent)`, `var(--st-info)`, `var(--st-warn)`, `var(--st-danger)` | var | 2/5 | `--st-*` |
| components.css | 45 | `.st-gauge__track` / `__fill` | `stroke: var(--st-surface-2)` / `stroke: var(--st-accent)` | var (SVG) | 2/7 | `--st-*` |
| components.css | 49–51 | `.st-table th/td`, `tr:hover td` | `var(--st-ink-muted)`, `var(--st-line)`, `var(--st-line-soft)`, `var(--st-ink-soft)`, `var(--st-surface-2)` | var | 2/4/9 | `--st-*` |
| components.css | 55–56 | `.st-badge`, `::before` | `var(--st-surface-2)`, `var(--st-ink-muted)`, `var(--st-line)`, `background: currentColor` | var + currentColor | 2 | `--st-*` |
| components.css | 57–60 | `.st-badge--reading/generating/queued/error` | `var(--st-info-tint)/--st-info-text`; `--st-accent-tint/--st-accent-text`; `--st-warn-tint/--st-warn-text`; `--st-danger-tint/--st-danger-text`; `border-color: transparent` | var | 5 | `--st-info*/-accent*/-warn*/-danger*` |
| components.css | 65–67 | `.st-bubble`, `.st-msg--user .st-bubble`, `.st-msg--assistant .st-bubble` | `color: var(--st-ink-soft)`; `var(--st-msg-user-bg,var(--st-accent))` / `var(--st-msg-user-ink,var(--st-accent-ink))`; `var(--st-surface)`, `var(--st-line)` | var (вложенный fallback) | 3 | `--st-msg-user-*`, `--st-surface` |
| components.css | 68 | `.st-msg__meta` | `var(--st-ink-muted)` | var | 3 | `--st-ink-muted` |
| components.css | 71–76 | `.st-collapse`, `summary`, `__body` | `var(--st-line)`, `var(--st-surface-2)`, `var(--st-ink-muted)` | var | 2 | `--st-*` |
| components.css | 79 | `.st-code` | `background: var(--st-code-bg)`, `color: var(--st-code-ink)` | var | 7 | `--st-code-*` |
| components.css | 80 | `.st-code__head` | `color: #9aa3ab`; `border-bottom: 1px solid rgba(255,255,255,.06)` | HEX + rgba | 7/9 | **нет токена** | жёстко «тёмная» палитра |
| components.css | 82 | `.st-code .st-btn--icon` + `:hover` | `color:#9aa3ab`; `background: rgba(255,255,255,.08)`; `color:#fff` | HEX + rgba | 7/4 | **нет токена** | |
| components.css | 85–87 | `.st-composer`, `:focus-within`, textarea | `var(--st-surface)`, `var(--st-line)`, `var(--st-sh-bar)`; `border-color: var(--st-focus)`; `color: var(--st-ink)` | var | 2/4 | `--st-*` |
| components.css | 92–94 | `.st-drawer`, `[data-open]`, `__head` | `var(--st-surface)`, `var(--st-line)`, `var(--st-sh-pop)` | var | 2/9 | `--st-*` |
| components.css | 100 | `.st-btn--primary` | `background: var(--st-accent)`, `color: var(--st-accent-ink)`, `box-shadow: 0 6px 16px rgba(0,100,0,.28), inset 0 1px 0 rgba(255,255,255,.18)` | var + rgba | 2/8/9 | `--st-accent*`; **rgba с зашитым 0,100,0** |
| components.css | 101–103 | `:hover`, `--secondary`, `--secondary:hover` | `var(--st-accent-hover)`; `var(--st-btn-secondary-bg,transparent)`, `var(--st-ink)`, `var(--st-line)`; `var(--st-surface-2)` | var+fallback | 2/4/11 | `--st-btn-secondary-bg` |
| components.css | 106–107 | `--secondary[aria-pressed="true"]`, `:hover` | `var(--st-btn-green)`, `var(--st-btn-ink,#fff)`, `var(--st-btn-green-hover)` | var+fallback | 4/11 | `--st-btn-green*` |
| components.css | 108–109 | `--danger`, `:hover` | `var(--st-btn-red)`, `var(--st-btn-ink,#fff)`, `var(--st-btn-red-hover)` | var+fallback | 5/11 | `--st-btn-red*` |
| components.css | 110–111 | `--blue`, `:hover` | `var(--st-btn-blue)`, `var(--st-btn-ink,#fff)`, `var(--st-btn-blue-hover)` | var+fallback | 2/11 | `--st-btn-blue*` |
| components.css | 112–113 | `.st-btn--icon`, `:hover` | `background: transparent`, `var(--st-ink-muted)`; `var(--st-surface-2)`, `var(--st-ink)` | var | 2/4 | `--st-*` |
| components.css | 114 | `.st-btn:disabled` | `opacity:.45` | — | 4 | — | затемнение через opacity |
| components.css | 118–121 | `.st-label`, `output`, `.st-input`, `:focus` | `var(--st-ink-soft)`, `var(--st-ink-muted)`, `var(--st-line)`, `var(--st-surface)`, `var(--st-ink)`, `var(--st-focus)`, `box-shadow: 0 0 0 3px color-mix(in srgb,var(--st-focus) 20%,transparent)` | var + color-mix | 2/4 | `--st-*` |
| components.css | 122 | `.st-slider` | `accent-color: var(--st-accent)` | var | 2 | `--st-accent` |
| components.css | 123–125 | `.st-toggle`, `::after`, `[aria-checked="true"]` | `var(--st-line)`; `var(--st-toggle-thumb,#fff)` + `box-shadow: 0 1px 2px rgba(0,0,0,.2)`; `var(--st-accent)` | var+fallback + rgba | 2/4/11 | `--st-toggle-thumb` |
| components.css | 129–134 | `.st-toast`, `__title`, `--info/--success/--warn/--error .st-icon` | `var(--st-surface)`, `var(--st-line)`, `var(--st-sh-pop)`, `var(--st-ink-soft)`, `var(--st-ink)`; `var(--st-info)`, `var(--st-accent)`, `var(--st-warn)`, `var(--st-danger)` | var | 2/5 | `--st-*` |

### 2.4 `web/custom-theme.css` — активная пользовательская тема (кат. 1, 7)

| Файл | Строка | Элемент | Значение | Тип | Кат | Токен |
|---|---|---|---|---|---|---|
| custom-theme.css | 15–36 | `html[data-theme="dark"]` (тема «test1 (свой вариант)», mode dark) | bg `#1d1a17` · surface `#24201c` · surface-2 `#2b2621` · line `#d3ccc5` · line-soft `#5d7974` · ink `#b1a18b` · ink-soft `#a2988b` · ink-muted `#a2988b` · accent `#4d833a` · accent-hover `#4f7f3b` · accent-ink `#f3f2ec` · accent-text `#97c760` · accent-tint `#2f3527` · btn-green `#a3990f` · btn-blue `#5a4a6b` · btn-red `#a84a35` · info `#7fa9c4` · warn `#d0a05a` · danger `#d08069` · code-bg `#171410` · code-ink `#d8cfc2` | custom property (HEX) | 1 | 21 объявление `--st-*` | |
| custom-theme.css | 36 | `color-scheme` | `dark` | свойство | 1 | — |
| custom-theme.css | 38–42 | `.st-code`, `.st-code__head`, `.st-code pre` (4 отдельных правила, `!important`) | background/border-color/color через `var(--st-code-bg)`, `var(--st-code-line)`, `var(--st-code-ink)` | var + `!important` | 7 | `--st-code-*` | **дубль/пересечение с app.css:478–509** |
| custom-theme.css | 1–13 | комментарий-хедер | «поддерживается 16 · частично 11 · не применяется 9»; список объединений | комментарий | 10 | — | `surface-3, text-3, h2, link-hover, msg-user-ink, mark, mark-ink, mark-active, sel` |

### 2.5 `web/index.html` — инлайн-`<style>` + inline-стили (кат. 2–6, 8, 9, 11)

| Файл | Строка | Элемент | Значение | Тип | Кат | Токен | Комментарий |
|---|---|---|---|---|---|---|---|
| index.html | 2 | `<html lang="en" data-theme="light">` | тема по умолчанию | атрибут | 1 | — | |
| index.html | 8–10 | `<link>` на tokens/components/app.css | — | — | 1 | — | `app.css?v=2026-11-28f` |
| index.html | 27, 32 | `.muted`, подписи | `color: var(--st-ink-muted)` | var | 2 | `--st-ink-muted` | |
| index.html | 42 | заголовок панели | `border-bottom: 1px solid var(--st-line)` | var | 9 | `--st-line` | |
| index.html | 94 | `.history-item[data-pinned="true"] .history-item__title-text` | `color:#d4af37 !important` | HEX + `!important` | 8/4 | **нет токена** | золото закреплённых чатов |
| index.html | 101, 108 | `.history-item__*` | `color: var(--st-ink-soft)` | var | 2 | `--st-ink-soft` | |
| index.html | 109 | `.history-item__*` | `background: var(--st-surface-2)` | var | 2 | `--st-surface-2` | |
| index.html | 110 | `.history-item__*` | `border-left: 3px solid var(--st-accent)` | var | 4 | `--st-accent` | активный чат |
| index.html | 119 | `.history-item__snippet mark` | `background: rgba(255,200,0,0.6)`; `color: inherit` | rgba + ключевое | 6 | **нет токена** | подсветка в сниппетах |
| index.html | 129 | `.history-item__summary` | `color: var(--st-ink-soft)` | var | 3 | `--st-ink-soft` | |
| index.html | 145–151 | `.tag-chip` | `var(--st-surface-2)`, `var(--st-line)`, `var(--st-ink)` | var | 2 | `--st-*` | AI-теги |
| index.html | 155–158 | `.tag-chip:hover` | `background: var(--st-btn-blue, #282880)`, `color: #fff`, `border-color: var(--st-btn-blue, #282880)` | var+fallback + HEX | 4/11 | `--st-btn-blue` | |
| index.html | 167–170 | `#history-drawer .st-btn--secondary[aria-pressed="true"]` | `background: var(--st-btn-green,#006400)`, `color:#ffffff`, `border-color: var(--st-btn-green-hover,#004d00)` | var+fallback + HEX | 4/11 | `--st-btn-green*` | |
| index.html | 190–192 | `.history-item__actions` | `background: var(--st-surface)`; `box-shadow: -10px 0 10px var(--st-surface)` | var | 2/9 | `--st-surface` | |
| index.html | 203–208 | `mark.search-highlight` | `background-color: rgba(255,200,0,0.4)`; `color: inherit` | rgba | 6 | **нет токена** | подсветка поиска в чате |
| index.html | 209–213 | `mark.search-highlight.search-highlight-active` | `background-color:#ff9800`, `color:#000`, `box-shadow: 0 0 4px #ff9800` | HEX | 6/4/9 | **нет токена** | текущее совпадение |
| index.html | 216–222 | `.history-item--flash`, `@keyframes history-flash` | `0% background: rgba(80,160,255,.35)` → `100% transparent` | rgba + ключевое | 4/6/9 | **нет токена** | вспышка найденного чата |
| index.html | 233–234 | `.tooltip-btn::after` | `background: var(--st-surface-2)`, `color: var(--st-ink)` | var | 2 | `--st-*` | |
| index.html | 247–248 | тултип-контейнер | `border: 1px solid var(--st-line)`, `box-shadow: 0 4px 12px rgba(0,0,0,0.15)` | var + rgba | 2/9 | `--st-line`; **rgba без токена** | |
| index.html | 270 | `<link href="web/custom-theme.css">` | подключение темы | — | 1 | — | |
| index.html | 320 | `#search-nav` inline | `background:#006400`; `box-shadow: 0 4px 12px rgba(0,0,0,0.3)`; `border: 1px solid #004d00` | inline HEX + rgba | 8/9/6 | **нет токена** | панель навигации поиска |
| index.html | 321 | `#search-nav-count` inline | `color:#ffffff` | inline HEX | 2 | `--st-btn-ink` | |
| index.html | 322–323 | `#search-nav-prev/next` inline | `background:#004d00; color:#ffffff` | inline HEX | 4 | `--st-btn-green-hover` | |
| index.html | 324 | `#search-nav-close` inline | `background:#b90000; color:#ffffff` | inline HEX | 5 | `--st-btn-red` | |
| index.html | 368 | inline-SVG | `fill="none" stroke="currentColor"` | currentColor | 2 | — | |
| index.html | 398, 418, 420, 422, 442, 444 | прогресс-бары inline | `style="width:0%"` | — | — | — | не цвет |
| index.html | 409–413 | gauge-SVG | `.st-gauge__track/__fill`, `stroke-width` | класс | 2 | `--st-surface-2`/`--st-accent` (через components.css:45) | |
| index.html | 513 | label Reasoning Limit | `color: var(--st-text)` | var | 11 | **`--st-text` нигде не объявлена** | **битый токен** |

### 2.6 `web/app.js` — динамика и inline-шаблоны (кат. 2–5, 8, 9, 11)

| Файл | Строка | Элемент | Значение | Тип | Кат | Токен | Комментарий |
|---|---|---|---|---|---|---|---|
| app.js | 59–70 | переключатель темы | `document.documentElement.dataset.theme = t`, `localStorage["strata.theme"]`, `#i-sun/#i-moon`, `matchMedia("(prefers-color-scheme: dark)")` | JS | 1 | — | смена темы глобальна |
| app.js | 177–181 | sparkline-SVG | `fill="currentColor" opacity=".12"`, `stroke="currentColor"` | currentColor | 2 | — | |
| app.js | 407 | `.st-badge` | `classList.toggle("on", …)` | класс | 4 | — | |
| app.js | 479–480 | `#ctx-fill` | `setAttribute("stroke-dasharray", …)`, `style.opacity` | JS | 2/4 | — | gauge |
| app.js | 516 | `#req-wrap` | `classList.toggle("all")` | класс | 4 | — | |
| app.js | 823 | `el.className = 'st-msg st-msg--${m.role}'` | класс роли сообщения | класс | 3 | — | user/assistant |
| app.js | 899 | inline-SVG | `fill="none" stroke="currentColor"` | currentColor | 2 | — | |
| app.js | 982 | `bubble.classList.add("cursor")` | класс каретки | класс | 4 | — | |
| app.js | 1751–1755 | `composer.classList.add/remove("dragging")` | класс | класс | 4 | — | |
| app.js | 1926 | `#memory-modal-scrim` inline | `background: rgba(0,0,0,0.5)` | inline rgba | 9 | **нет токена** | оверлей модалки |
| app.js | 1927 | `#memory-modal` inline | `background: var(--st-bg,#1e1e1e)`, `border: 1px solid var(--st-line,#333)`, `box-shadow: 0 10px 30px rgba(0,0,0,0.5)` | var+fallback + rgba | 2/9/11 | `--st-bg`, `--st-line` | |
| app.js | 1929 | шапка модалки inline | `border-bottom: 1px solid var(--st-line,#333)` | var+fallback | 9/11 | `--st-line` | |
| app.js | 1931 | `#mem-tab-dossier` inline | `background: var(--st-btn-blue,#282880)`, `color: white` | var+fallback + именованный | 2/11 | `--st-btn-blue` | активная вкладка |
| app.js | 1935 | `#memory-modal-close` inline | `background: none`, `color: var(--st-ink,#fff)` | var+fallback | 2/11 | `--st-ink` | |
| app.js | 1940, 1958 | `<label>` inline | `color: var(--st-ink,#fff)` | var+fallback | 2/11 | `--st-ink` | |
| app.js | 1941, 1959, 1996, 2007, 2015 | `select`/`input`/`textarea` inline | `background: var(--st-bg,#1e1e1e)`, `color: var(--st-ink,#fff)`, `border: 1px solid var(--st-line,#333)` | var+fallback ×3 | 2/9/11 | `--st-bg/-ink/-line` | |
| app.js | 1945 | `#memory-edit-toggle` inline | `background:#b90000; border:1px solid #b90000; color:#fff` | inline HEX | 5 | `--st-btn-red` | |
| app.js | 1951 | `#mem-lamp-btn` inline | `background: transparent; border:1px solid #f5b301; color:#f5b301` | inline HEX | 8 | **нет токена** | жёлтый «ламп» |
| app.js | 1954 | `#memory-build-btn` inline | `background: transparent; border:1px solid #8b5cf6; color:#8b5cf6` | inline HEX | 8 | **нет токена** | фиолетовый «⚡» |
| app.js | 1963 | `#mem-build-form` inline | `background: var(--st-surface-2,#2a2a2a)`, `border: 1px solid #8b5cf6` | var+fallback + HEX | 2/8/11 | `--st-surface-2` | |
| app.js | 1969–1970 | подсказки inline | `color: var(--st-ink-muted,#888)` | var+fallback | 2/11 | `--st-ink-muted` | |
| app.js | 1973 | `#build-start` inline | `background:#8b5cf6; border-color:#8b5cf6` | inline HEX | 8 | **нет токена** | |
| app.js | 1977 | `#mem-lamp-form` inline | `background: var(--st-surface-2,#2a2a2a)`, `border: 1px solid #f5b301` | var+fallback + HEX | 2/8/11 | `--st-surface-2` | |
| app.js | 1982 | `#lamp-route-result` inline | `background: var(--st-bg,#1e1e1e)` | var+fallback | 2/11 | `--st-bg` | |
| app.js | 1986 | `#lamp-r-note` inline | `color:#888` | inline HEX | 2 | **нет токена** | |
| app.js | 1991 | `#lamp-build` inline | `background:#f5b301; border-color:#f5b301; color:#000` | inline HEX | 8 | **нет токена** | |
| app.js | 2016 | `#mem-approve-all` inline | `background:#006400; color:white` | inline HEX + именованный | 5 | `--st-btn-green` | |
| app.js | 2017 | `#mem-reject-all` inline | `background:#b90000; color:white` | inline HEX + именованный | 5 | `--st-btn-red` | |
| app.js | 2042–2044 | `bl.style.background/borderColor/color` | `"#f5b301"`, `"#f5b301"`, `"#000"` | JS `element.style` | 8 | **нет токена** | сброс кнопки лампового профиля |
| app.js | 2070 | `btn.style.background` | `var(--st-btn-blue, #282880)` | JS style var+fallback | 4/11 | `--st-btn-blue` | активная вкладка |
| app.js | 2310 | карточка факта inline | `border-bottom: 1px solid var(--st-line,#333)` | var+fallback | 9/11 | `--st-line` | |
| app.js | 2313 | текст факта inline | `color: var(--st-ink,#fff)` | var+fallback | 3/11 | `--st-ink` | |
| app.js | 2314 | мета inline | `color:#888` | inline HEX | 2 | **нет токена** | |
| app.js | 2315 | `.badge` категории inline | `background:#444` | inline HEX | 2/8 | **нет токена** | |
| app.js | 2647 | overlay ⚡ | `cssText … background:rgba(0,0,0,0.7) … color:#fff … font-family:var(--st-font)` | cssText rgba + HEX + var | 9/11 | `--st-font` | |
| app.js | 2649 | спиннер ⚡ | `border:4px solid rgba(255,255,255,0.2); border-top:4px solid #8b5cf6` | rgba + HEX | 8/9 | **нет токена** | |
| app.js | 2769 | `$("lamp-build").style.background` | `"#8b5cf6"` | JS style | 8/4 | **нет токена** | кнопка стала активной |
| app.js | 2806 | overlay 💡 | `cssText … background:rgba(0,0,0,0.7) … color:#fff` | cssText | 9 | **нет токена** | |
| app.js | 2808 | спиннер 💡 | `border:4px solid rgba(255,255,255,0.2); border-top:4px solid #f5b301` | rgba + HEX | 8/9 | **нет токена** | |
| app.js | 2852–2853 | `buildBtn.style.background/borderColor` | `lampActive ? "#8b5cf6" : "#f5b301"` | JS style (тернарник) | 8/4 | **нет токена** | состояние кнопки |

### 2.7 `web/history-module.js` — панель истории (кат. 2–6, 9, 11)

| Файл | Строка | Элемент | Значение | Тип | Кат | Токен |
|---|---|---|---|---|---|---|
| history-module.js | 94–95 | `searchHighlights` | массив `mark`-узлов | JS | 6 | — |
| history-module.js | 349, 354, 369, 374, 395, 401 | `btn.style.background` (★ Закреплённые / AI / Обсуждение) | `"var(--st-btn-green, #006400)"` / `""` | JS style var+fallback | 4/11 | `--st-btn-green` |
| history-module.js | 461 | `wrap.style.cssText` (чип фильтра) | `border:1px solid var(--st-line,#ccc)`, `background:var(--st-surface-2,transparent)` | cssText var+fallback | 2/11 | `--st-line`, `--st-surface-2` |
| history-module.js | 463 | `wrap.style.background` | `"var(--st-accent-tint, rgba(0,100,0,.16))"` | JS style var+fallback | 4/11 | `--st-accent-tint` |
| history-module.js | 464 | `wrap.style.borderColor` | `"var(--st-btn-green,#006400)"` | JS style var+fallback | 4/11 | `--st-btn-green` |
| history-module.js | 471 | `chip.style.cssText` | `background:transparent; color:var(--st-ink-soft, inherit)` | cssText var+fallback | 2/11 | `--st-ink-soft` |
| history-module.js | 477 | `del.style.cssText` | `background:transparent; color:var(--st-ink-muted,#888)` | cssText var+fallback | 2/11 | `--st-ink-muted` |
| history-module.js | 854, 996 | `history-item--current` | класс текущего чата | класс | 4 | — |
| history-module.js | 855, 997 | `data-pinned` | атрибут (→ index.html:94 золото) | атрибут | 4 | — |
| history-module.js | 920–929 | `highlightSnippet()` | вставляет `<mark>` | JS | 6 | — |
| history-module.js | 983 | `.history-item__snippet` inline | `border-left-color:#8b5cf6` | inline HEX | 8/3 | **нет токена** | AI-сниппет |
| history-module.js | 986 | inline-`<div>` «Зацепки» | `color: var(--st-ink-soft)` | inline var | 2 | `--st-ink-soft` |
| history-module.js | 1003 | бейдж AI inline | `background:#8b5cf6;color:#fff` | inline HEX | 8 | **нет токена** |
| history-module.js | 1099, 1640 | `overlay.style.cssText` | `background:rgba(0,0,0,0.5)` | cssText rgba | 9 | **нет токена** |
| history-module.js | 1103, 1642 | `modal.style.cssText` | `background:var(--st-surface,#fff)` / `var(--st-surface,#fff)`, `box-shadow:0 4px 12px rgba(0,0,0,.3)`, `color:var(--st-ink,#000)` / `#000` | cssText var+fallback + rgba | 2/9/11 | `--st-surface`, `--st-ink` |
| history-module.js | 1114 | `ta.style.cssText` | `border:1px solid var(--st-line,#ccc)`, `background:var(--st-surface-2,#f5f5f5)`, `font-family:var(--st-font-mono,monospace)` | cssText var+fallback | 2/7/11 | `--st-line`, `--st-surface-2` |
| history-module.js | 1178–1179 | `history-item--flash` (+1300 мс) | класс (→ index.html:216–222) | класс | 4/6 | — |
| history-module.js | 1392, 1401, 1501, 1523 | `history-item__popup--up` | класс позиции попапа | класс | 4 | — |
| history-module.js | 1658 | `list.style.cssText` | `border:1px solid var(--st-line,#ddd)` | cssText var+fallback | 9/11 | `--st-line` |
| history-module.js | 1699 | `row.style.cssText` | `border-bottom:1px solid var(--st-line,#eee)` | cssText var+fallback | 9/11 | `--st-line` |
| history-module.js | 1847–1948 | `clearSearchHighlights()`, `goToHighlight()`, `mark.className='search-highlight'` (1923–1927), `search-highlight-active` (1862/1871), показ `#search-nav` (1938), prev/next (1945–1946) | JS-классы | класс | 6/4 | — |

### 2.8 `web/import-module.js` — встроенный `<style>` окна импорта (кат. 2, 7, 8, 9)

Весь блок `css.textContent = \`…\`` (строки 17–39) — **100% хардкод тёмной палитры, без токенов**.

| Файл | Строка | Элемент | Значение | Тип | Кат | Токен |
|---|---|---|---|---|---|---|
| import-module.js | 19 | `.sbimp-wrap` | `background: rgba(0,0,0,.55)` | rgba | 9 | **нет** |
| import-module.js | 21–23 | `.sbimp-box` | `background:#15161a`, `color:#e8e8ea`, `border:1px solid #33363d` | HEX ×3 | 2/9 | **нет** |
| import-module.js | 25–26 | инпуты | `background:#0f1013`, `color:#e8e8ea`, `border:1px solid #33363d` | HEX ×3 | 2 | **нет** |
| import-module.js | 27 | `.sbimp-list` | `border:1px solid #2b2e34` | HEX | 9 | **нет** |
| import-module.js | 30 | `.sbimp-item span.p` | `color:#8b8f98` | HEX | 2 | **нет** |
| import-module.js | 33 | `.sbimp-amb` | `border:#6b4f22`, `background:#211c12` | HEX ×2 | 5/8 | **нет** |
| import-module.js | 34 | `.sbimp-cand` | `border:#3a3f48` | HEX | 9 | **нет** |
| import-module.js | 35–36 | `.sbimp-code` | `background:#0f1013`, `border:#2b2e34` | HEX ×2 | 7 | **нет** |
| import-module.js | 37 | `.sbimp-note` | `color:#8b8f98` | HEX | 2 | **нет** |
| import-module.js | 38 | `.sbimp-btn[disabled]` | `opacity:.45` | — | 4 | — |

### 2.9 `web/monitor.html` — вся страница только через токены (кат. 1–5, 9)

CSS целиком в минифицированном `<style>` (строки 7–12; очень длинные строки 8–11).
`<html … data-theme="dark">` — строка 2. **HEX/rgba в файле: 0.** `var()`-обращений: 59, fallback'ов: 0.

| Файл | Строка | Элемент | Токены | Кат |
|---|---|---|---|---|
| monitor.html | 7–12 | `html,body`, панели, карточки | `--st-bg` ×4, `--st-surface` ×3, `--st-surface-2` ×4, `--st-line` ×10, `--st-line-soft` ×2 | 1/2/9 |
| monitor.html | 7–12 | текст | `--st-ink` ×2, `--st-ink-muted` ×10 | 1/2 |
| monitor.html | 7–12 | акцент/ссылки | `--st-accent` ×4, `--st-accent-ink` ×1, `--st-accent-text` ×2, `--st-accent-tint` ×2 | 1/8 |
| monitor.html | 7–12 | фокус | `--st-focus` ×1 | 4 |
| monitor.html | 7–12 | статусы | `--st-danger-tint` ×3, `--st-danger-text` ×3, `--st-warn` ×1, `--st-warn-tint` ×1, `--st-warn-text` ×1 | 5 |
| monitor.html | 7–12 | состояния: `.request.selected` (`background: var(--st-accent-tint)` + `box-shadow: inset 3px 0 var(--st-accent)`), `.request:hover`, `.loaded .dot{background:var(--st-accent)}`, `.busy .dot{background:var(--st-warn)}`, `.tag.completed/.error/.loading`, `:focus-visible outline var(--st-focus)` | те же | 4/5 |
| monitor.html | 7–12 | `button:disabled{opacity:.4}` | — | 4 |
| monitor.html | 33 | inline-стиль | только layout, цветов нет | — |

### 2.10 `web/sprite.svg` и инлайн-SVG (кат. 2)

| Файл | Строка | Элемент | Значение | Кат |
|---|---|---|---|---|
| sprite.svg | 1 | корень `<svg … style="display:none">` + c2pa metadata | — | — |
| sprite.svg | 2–33 | символы `i-chat`, `i-activity`, `i-settings`, `i-gpu`, `i-sun` (32), `i-moon` (33) и др. | только `fill="currentColor"`, `stroke="currentColor"`, `opacity="0.12"` | 2 |

**Хардкод-цветов в sprite.svg нет** — все иконки наследуют `color`.

### 2.11 Theme Lab (кат. 10)

| Файл | Строка | Элемент | Значение | Тип | Кат | Комментарий |
|---|---|---|---|---|---|---|
| lab_core.js | 18–49 | HSL-утилиты `hexToHsl`, `setLightness`, `setSaturation`, `setHue` | 6 `hsl()` | JS | 10 | вычислительные цвета |
| lab_core.js | 54–85 | `TOKEN_GROUPS` | ~45 ролей с русскими подписями: Поверхности (bg, surface, surface-2, surface-3, sel), Текст (text-1/2/3), Заголовки (h2/h3/h4), Ссылки (link, link-hover), Границы/фокус (line, line-soft, focus), Акцент/кнопки (accent…btn-ink, btn-secondary-bg, switch-thumb), Пузыри (msg-user-bg/ink, msg-asst-bg/line), Статусы (info/warn/danger + tint/text), Код (code-bg/ink/line), Подсветка поиска (mark, mark-ink, mark-active) | JS | 10 | справочник ролей |
| lab_core.js | 94–110 | `TOKEN_DEFAULTS` | `text-3:"#6f6f6f"`, `focus:"#282880"`, hover-функции (`adjust(p["btn-green"],-12,0,0)` else `#004d00`/`#1e1e66`/`#940000`), `btn-ink:"#ffffff"`, `btn-secondary-bg:"transparent"`, `switch-thumb:"#ffffff"`; status tint/text по режим: `rgba(58,169,255,.12)`/`#e8f4ff`, `#7cc4ff`/`#0668c2`, `rgba(245,181,61,.12)`/`#fff6e0`, `#f8c96a`/`#8a5a00`, `rgba(185,0,0,.18)`/`#f6e9e9`, `#e69a9a`/`#9c0000` | JS | 10/11 | **16 HEX + 5 rgba + 6 hsl** |
| lab_core.js | 123+ | `WCAG_PAIRS` | пары токен→токен, мин. контраст 4.5 | JS | 10 | проверка контраста |
| lab_core.js | 226–275 | `CSS_MAP` | роль → `--st-*`; `none`: `surface-3` (230), `h2` (236), `link-hover` (245), `mark` (272), `mark-ink` (273), `mark-active` (274), `sel` (275); `partial`: text-1 (233), h3 (237), h4 (238), link (244), msg-asst-bg (258), msg-asst-line (259), code-bg (269), code-ink (270), code-line (271) | JS | 10 | карта применимости |
| lab_core.js | 280 / 290 / 300 | `CSS_PRIMARY` / `CSS_FORCES` / `CSS_MERGES` | соответствия / принудительные правила / объединения ролей | JS | 10 | |
| lab_core.js | 313–356 | `buildThemeCss(pal, mode, meta)` | scope `html[data-theme="${m}"]`, переменные + комментарий владельца, `color-scheme:${m}`, `CSS_FORCES` как `${scope} ${sel}{…!important;}`; для light: `.st-msg--assistant .st-bubble{ background:var(--st-surface); border-color:var(--st-line); }` | JS | 10/11 | генератор `custom-theme.css` |
| palettes.js | 2, 44, 86, 128, 170, 212, 257, 302, 347, 392, 437, 482, 527, 572, 617, 662, 707, 752 | 18 объектов `LAB_PALETTES` | 31–32 ключа-роли с HEX (всего **630 HEX**) | JS literal | 10 | id: graphite, warm-charcoal, soft-slate, deep-muted, paper (светлая), graphite-c1/c2/c3, warm-charcoal-c1/c2/c3, soft-slate-c1/c2/c3, deep-muted-c1/c2/c3, baseline |
| palettes.js | 9–41 / 51–83 / 93–125 / 135–167 / 177+ / … / 759–791 | значения палитр | HEX по ролям | JS literal | 10 | `baseline` = «As-is: тёмная тема из web/tokens.css» |
| palettes.js | 794 | `module.exports` / `r.LAB_PALETTES` | экспорт | JS | 10 | |
| themes.css | 7–50 / 53–96 / 99–142 / 145–188 / 191–234 / 237–280 / 283–326 / 329–372 / 375–418 / 421–464 / 467–510 / 513–556 / 559–602 / 605–648 / 651–694 / 697–740 / 743–786 / 789–832 | 18 блоков `[data-theme="…"]` | **630 HEX + 108 `var()`-производных, 738 объявлений `--st-*`** | custom property | 10 | производные в каждом блоке: `--st-h2/h3/h4: var(--st-text-3)`, `--st-ink: var(--st-text-3)`, `--st-ink-soft: var(--st-text-1)`, `--st-ink-muted: var(--st-text-2)`, `--st-icon: var(--st-text-1)`, `--st-focus: var(--st-link)` |
| themes.css | 820–823 | блок `baseline` | `--st-mark:#ff9800`, `--st-mark-ink:#000000`, `--st-mark-active:#ff9800`, `--st-sel:#282880` | custom property | 10/6 | **эти 4 роли не применяются в приложении** (см. раздел 8) |
| theme-lab.html | 2 | `<html lang="ru" data-theme="graphite-c1">` | тема по умолчанию | атрибут | 10 | |
| theme-lab.html | 7–841 | `<style>` с 18 блоками палитр | строки 14, 60, 106, 152, 198, 244, 290, 336, 382, 428, 474, 520, 566, 612, 658, 704, 750, 796 + объявления 16–56, 62–80 … | custom property | 10 | **631 HEX / 739 объявлений — копия palettes.js/themes.css внутри Lab** |
| theme-lab.html | 847–921 | UI Lab | только `var(--st-*)` (без HEX): 847 `--st-bg`/`--st-text-1`; 849–854 `--st-surface/-line/-surface-2/-text-1/-h3/-text-2`; 855 `[aria-pressed="true"]` → `--st-btn-green`, `--st-accent-hover`, `--st-accent-ink`; 862 `#scores b` → `--st-warn`; 874–875 пузыри `--st-msg-user-bg/-msg-user-ink/-msg-asst-bg/-msg-asst-line`; 877–879 `--st-h2/-h3/-h4`; 882–883 ссылки `--st-link` / `:hover --st-link-hover`; 889–890 `mark` → `--st-mark`/`--st-mark-ink`, `mark.hot` → `--st-mark-active`; 891–893 код `--st-code-line/-code-bg/-code-ink`; 896–901 кнопки `--st-btn-green/-blue/-red`, `--st-accent-ink`; 904–907 тумблер `--st-line`/`--st-btn-green`/`--st-accent-ink`; 912 `:focus` → `--st-link`; 913–914 чип `--st-accent-tint`/`--st-accent-text`; 916–919 `.bg.ok/.warn/.err` → `--st-accent-tint/-text`, `--st-warn`, `--st-danger` | var | 10 | в UI Lab роли `mark`, `link-hover`, `sel`, `h2` **используются**, хотя в приложении не применяются |
| theme-lab.html | 1143 | утилита rgb→hex | `"#" + … : "#000000"` | JS literal | 10 | единственный литерал UI |
| theme-lab.html | 1184, 1199, 1207, 1211 | `document.documentElement.style.setProperty(k, v)`, `cssText = ""`, `setProperty("--"+i.dataset.t, i.value)` | JS | 10 | живое применение палитры |
| theme-editor.src.html | 9–10 | `:root` | `--st-font`, `--st-mono`, `--st-r:12px`, `--st-r-sm:8px`, `--st-r-pill:9999px` | custom property | 10 | без цветов |
| theme-editor.src.html | 14–16 | вторая `:root` — **собственная палитра `--ui-*`** | `--ui-bg:#1f2328`, `--ui-surface:#252a30`, `--ui-surface-2:#2b3138`, `--ui-line:#3d454e`, `--ui-line-soft:#32383f`, `--ui-text-1:#d3d9de`, `--ui-text-2:#9aa3ab`, `--ui-accent:#7aa7d9`, `--ui-tint:#2a3440`, `--ui-primary:#3f7a58`, `--ui-primary-ink:#eef4f0`, `--ui-h:#c6d2dc` | custom property (HEX ×12) | 10 | независима от темы приложения |
| theme-editor.src.html | 18 | применение `--ui-*` | `body{background:var(--ui-bg); …}` | var | 10 | |
| theme-editor.src.html | 34–88 | компоненты редактора | `.swatches i`, `.tbtn[aria-pressed="true"]{border-color:var(--ui-accent)}`, `.btn.primary` (`--ui-primary`/`--ui-primary-ink`), `.tok.changed{background:var(--ui-tint)}`, `.tok input[type=range]{accent-color:var(--ui-accent)}` | var + `accent-color` | 10/4 | |
| theme-editor.src.html | 85–87 | `.bad` / `.warned` / `.ok` | `var(--st-danger)` / `var(--st-warn)` / `var(--st-accent-text)` | var | 10/11 | **токены приложения в Lab-документе: в Lab не объявлены** → работают только если подключён tokens.css |
| theme-editor.src.html | 138–139 | секции | `var(--st-link)`, `var(--st-text-2)` | var | 10/11 | те же необъявленные токены |
| theme-editor.src.html | 140–142, 148 | подсветка выбора в Lab | `.pick:hover{outline:1px dashed rgba(255,214,64,.9)}`, `.pick.sel{outline:2px solid #ffd640}`, `.tok.hilite{outline:1px solid #ffd640}`, `.chk tbody tr.sel td{outline:1px solid #ffd640}` | rgba + HEX | 10 | жёлтая рамка выбора |
| theme-editor.src.html | 306–307 | применение палитры | `const st = document.documentElement.style; for (…) st.setProperty(cssVar(k), v)` | JS `setProperty` | 10 | |
| theme-editor.src.html | 187 | `<select id="cssMode">` | `dark` / `light` | — | 10 | режим темы |
| lab_links.js | 85 | `const sample = C.evaluate(Object.fromEntries(C.TOKENS.map(([k]) => [k, "#808080"])))` | `"#808080"` | JS literal | 10/11 | единственный цвет — серый-заглушка для оценки контраста |

---

## 3. Все объявления CSS-переменных (файл, строка, имя, значение, где определено)

### 3.1 `web/tokens.css` — 70 объявлений

**`:root` (light), строки 29–69:**

| Строка | Имя | Значение |
|---|---|---|
| 29 | `--st-bg` | `#f9fafb` |
| 30 | `--st-surface` | `#ffffff` |
| 31 | `--st-surface-2` | `#f7f7f7` |
| 32 | `--st-line` | `#dee5ee` |
| 33 | `--st-line-soft` | `#eeeeee` |
| 34 | `--st-ink` | `#221e1f` |
| 35 | `--st-ink-soft` | `#303030` |
| 36 | `--st-ink-muted` | `#6f6f6f` |
| 37 | `--st-icon` | `#2F384C` |
| 39 | `--st-accent` | `#006400` |
| 40 | `--st-accent-hover` | `#004d00` |
| 41 | `--st-accent-ink` | `#ffffff` |
| 42 | `--st-accent-tint` | `#e8efe8` |
| 43 | `--st-accent-text` | `#006400` |
| 44 | `--st-focus` | `#282880` |
| 45 | `--st-btn-green` | `#006400` |
| 46 | `--st-btn-green-hover` | `#004d00` |
| 47 | `--st-btn-blue` | `#282880` |
| 48 | `--st-btn-blue-hover` | `#1e1e66` |
| 49 | `--st-btn-red` | `#b90000` |
| 50 | `--st-btn-red-hover` | `#940000` |
| 51 | `--st-btn-ink` | `#ffffff` |
| 52 | `--st-btn-secondary-bg` | `transparent` |
| 53 | `--st-toggle-thumb` | `#ffffff` |
| 54 | `--st-msg-user-bg` | `#006400` |
| 55 | `--st-msg-user-ink` | `#ffffff` |
| 57 | `--st-info` | `#0f97ff` |
| 58 | `--st-info-tint` | `#e8f4ff` |
| 59 | `--st-info-text` | `#0668c2` |
| 60–61 | `--st-warn` / `--st-warn-tint` / `--st-warn-text` | `#e39b0b` / `#fff6e0` / `#8a5a00` |
| 62–63 | `--st-danger` / `--st-danger-tint` / `--st-danger-text` | `#b90000` / `#f6e9e9` / `#9c0000` |
| 64 | `--st-code-bg` | `#1b1f23` |
| 65 | `--st-code-ink` | `#e6e9ec` |
| 66–68 | `--st-sh-card` / `--st-sh-bar` / `--st-sh-pop` | `rgba(0,0,0,.01) … rgba(0,0,0,.06)`, `rgba(15,23,42,.08)`, `rgba(15,23,42,.06)` |
| 69 | `color-scheme` | `light` |

**`[data-theme="dark"]`, строки 74–113:**

| Строка | Имя | Значение |
|---|---|---|
| 75 | `--st-bg` | `#0e1113` |
| 76 | `--st-surface` | `#161a1d` |
| 77 | `--st-surface-2` | `#1d2226` |
| 78 | `--st-line` | `#2a3036` |
| 79 | `--st-line-soft` | `#22272c` |
| 80 | `--st-ink` | `#eef1f3` |
| 81 | `--st-ink-soft` | `#c7cdd3` |
| 82 | `--st-ink-muted` | `#8e979f` |
| 83 | `--st-icon` | `#c7cdd3` |
| 84 | `--st-accent` | `#006400` |
| 85 | `--st-accent-hover` | `#007d00` |
| 86 | `--st-accent-tint` | `rgba(0,100,0,.20)` |
| 87 | `--st-accent-text` | `#6fae6f` |
| 88 | `--st-focus` | `#4b4bb0` |
| 89–91 | `--st-btn-green-hover` / `--st-btn-blue-hover` / `--st-btn-red-hover` | `#007d00` / `#3a3aa8` / `#d41414` |
| 92–94 | `--st-info` / `--st-info-tint` / `--st-info-text` | `#3aa9ff` / `rgba(58,169,255,.12)` / `#7cc4ff` |
| 95–97 | `--st-warn` / `--st-warn-tint` / `--st-warn-text` | `#f5b53d` / `rgba(245,181,61,.12)` / `#f8c96a` |
| 98–100 | `--st-danger` / `--st-danger-tint` / `--st-danger-text` | `#b90000` / `rgba(185,0,0,.18)` / `#e69a9a` |
| 101 | `--st-code-bg` | `#0a0c0e` |
| 102 | `--st-code-ink` | `#e6e9ec` |
| 103–105 | `--st-sh-card` / `--st-sh-bar` / `--st-sh-pop` | `rgba(0,0,0,.22)`, `rgba(0,0,0,.28)`, `rgba(0,0,0,.45)` |
| 106 | `color-scheme` | `dark` |

### 3.2 `web/app.css` — 3 объявления (переопределение light-темы)

`html[data-theme="light"]` (строки 462–466):

| Строка | Имя | Значение |
|---|---|---|
| 463 | `--st-surface` | `#f8f9fa` |
| 464 | `--st-bg` | `#f0f2f5` |
| 465 | `--st-surface-2` | `#e9ecef` |

### 3.3 `web/custom-theme.css` — 21 объявление в `html[data-theme="dark"]` (строки 15–36)

| Строка | Имя | Значение |
|---|---|---|
| 15 | `--st-bg` | `#1d1a17` |
| 16 | `--st-surface` | `#24201c` |
| 17 | `--st-surface-2` | `#2b2621` |
| 18 | `--st-line` | `#d3ccc5` |
| 19 | `--st-line-soft` | `#5d7974` |
| 20 | `--st-ink` | `#b1a18b` |
| 21 | `--st-ink-soft` | `#a2988b` |
| 22 | `--st-ink-muted` | `#a2988b` |
| 23 | `--st-accent` | `#4d833a` |
| 24 | `--st-accent-hover` | `#4f7f3b` |
| 25 | `--st-accent-ink` | `#f3f2ec` |
| 26 | `--st-accent-text` | `#97c760` |
| 27 | `--st-accent-tint` | `#2f3527` |
| 28 | `--st-btn-green` | `#a3990f` |
| 29 | `--st-btn-blue` | `#5a4a6b` |
| 30 | `--st-btn-red` | `#a84a35` |
| 31 | `--st-info` | `#7fa9c4` |
| 32 | `--st-warn` | `#d0a05a` |
| 33 | `--st-danger` | `#d08069` |
| 34 | `--st-code-bg` | `#171410` |
| 35 | `--st-code-ink` | `#d8cfc2` |
| 36 | `color-scheme` | `dark` |

Inline-объявлений переменных (`style="--x: …"`) в HTML/JS **не найдено** (0).

### 3.4 Theme Lab

* `ThemeLab/themes.css` — **738 объявлений**, 18 блоков `[data-theme="…"]` (см. диапазоны строк в 2.11).
  Каждый блок: 31–33 прямых HEX-роли + 6 производных (`--st-h2/h3/h4: var(--st-text-3)`, `--st-ink: var(--st-text-3)`,
  `--st-ink-soft: var(--st-text-1)`, `--st-ink-muted: var(--st-text-2)`, `--st-icon: var(--st-text-1)`, `--st-focus: var(--st-link)`).
* `ThemeLab/theme-lab.html` строки 14–840 — **739 объявлений** (те же палитры, встроенные в Lab-страницу),
  + `:root` строка 844 (`--st-font`, `--st-mono`).
* `ThemeLab/theme-editor.src.html` — 3 объявления: строки 9–10 `:root` (шрифты/радиусы),
  строки 14–16 вторая `:root` (12 переменных `--ui-*`, HEX — см. 2.11).
* `ThemeLab/lab_core.js` строки 313–356 — генератор, создающий объявления вида `--st-*: <HEX>` внутри
  `html[data-theme="<mode>"]`; конкретные значения берутся из палитры + `TOKEN_DEFAULTS`.

---

## 4. Повторяющиеся значения и все места

| Значение | Кол-во | Все места |
|---|---:|---|
| `#fff` | 24 | app.css:445, 508 · components.css:82, 106, 107, 108, 110, 124 · index.html:157 · app.js:1935, 1940, 1941, 1945, 1958, 1959, 1996, 2007, 2015, 2313, 2647, 2806 · history-module.js:1003, 1103, 1642 — **все это fallback'ы, а не реальные цвета** |
| `#006400` | 20 | tokens.css:39, 40, 44, 50, 58, 86, 87, 94, 101 · app.css:444 · index.html:168, 320 · app.js:2016 · history-module.js:349, 354, 369, 374, 395, 401, 464 |
| `#ffffff` | 15 | tokens.css:30, 42, 55, 57, 59, 89, 98, 100, 102 · app.css:470 · index.html:169, 321, 322, 323, 324 |
| `#8b5cf6` | 11 | app.js:1954 (×2: border+color), 1963, 1973 (×2), 2649, 2769, 2852, 2853 · history-module.js:983, 1003 |
| `#f5b301` | 10 | app.js:1951 (×2), 1977, 1991 (×2), 2042, 2043, 2808, 2852, 2853 |
| `#333` | 10 | app.css:480 · app.js:1927, 1929, 1941, 1959, 1996, 2007, 2015, 2310 (все — fallback) |
| `#282880` | 8 | tokens.css:45, 51, 95 · app.css:327 · index.html:156, 158 · app.js:1931, 2070 |
| `#b90000` | 8 | tokens.css:52, 63, 96, 106 · index.html:324 · app.js:1945 (×2), 2017 |
| `#1e1e1e` | 8 | app.css:479 · app.js:1927, 1941, 1959, 1982, 1996, 2007, 2015 (все — fallback) |
| `#004d00` | 6 | tokens.css:41, 50 · index.html:170, 320, 322, 323 |
| `#888` | 5 | app.js:1969, 1970, 1986, 2314 · history-module.js:477 |
| `#000` | 5 | index.html:211 · app.js:1991, 2044 · history-module.js:1103, 1642 |
| `#6f6f6f` | 4 | tokens.css:36 · app.css:207, 291, 303 (fallback) |
| `#2a2a2a` | 3 | app.css:488 · app.js:1963, 1977 (fallback) |
| `#f59e0b` | 3 | app.css:260, 450, 457 |
| `#ff9800` | 2 | index.html:210, 212 · (также themes.css:820, 822 `--st-mark`/`--st-mark-active`) |
| `#9aa3ab` | 2 | components.css:80, 82 |
| `#ccc` | 2 | history-module.js:461, 1114 (fallback) |
| `#e8e8ea` / `#0f1013` / `#33363d` / `#2b2e34` / `#8b8f98` | 2 each | import-module.js:22, 25, 26/25, 36/22, 26/27, 36/30, 37 |
| `#c7cdd3` | 2 | tokens.css:81, 83 |
| `#007d00` | 2 | tokens.css:88, 94 (один и тот же HEX = `--st-accent-hover` и `--st-btn-green-hover`) |
| `#a2988b` | 2 | custom-theme.css:21, 22 (`--st-ink-soft` = `--st-ink-muted`) |
| `#e6e9ec` | 2 | tokens.css:65, 102 (code-ink одинаков в light и dark) |

Одинаковый HEX в разных ролях (не автоматическое объединение, значения значат разное):
`#006400` = `--st-accent` = `--st-accent-text` = `--st-btn-green` = `--st-msg-user-bg` (tokens.css:39/43/45/54);
`#282880` = `--st-focus` = `--st-btn-blue` (tokens.css:44/47);
`#b90000` = `--st-btn-red` = `--st-danger` (tokens.css:51/62);
`#ffffff` = `--st-surface` = `--st-accent-ink` = `--st-btn-ink` = `--st-msg-user-ink` = `--st-toggle-thumb` (tokens.css:30/41/53/57/59).

---

## 5. Конфликтующие определения одного элемента/токена

1. **`--st-bg` / `--st-surface` / `--st-surface-2` для light.**
   `tokens.css:29–31` = `#f9fafb / #ffffff / #f7f7f7`, но `app.css:463–465`
   (`html[data-theme="light"]`) = `#f0f2f5 / #f8f9fa / #e9ecef`.
   `app.css` подключается после `tokens.css` (index.html:8–10) → **побеждает app.css**;
   значения в `tokens.css:29–31` фактически мёртвы для светлой темы.
2. **Блоки кода (`.st-code`, `.st-code__head`, `.st-code pre`).**
   `components.css:79` = `var(--st-code-bg)` / `var(--st-code-ink)`;
   `app.css:478–509` переопределяет через `var(--st-surface,#1e1e1e)`, `var(--st-surface-2,#2a2a2a)`,
   `var(--st-ink,#fff)` с `!important`;
   `custom-theme.css:38–42` независимо задаёт те же селекторы через `var(--st-code-bg/-code-line/-code-ink)` тоже с `!important`.
   Итог: токен `--st-code-bg` в приложении применяется только если правило custom-theme идёт позже app.css
   (custom-theme подключён строкой 270 — позже app.css:10, значит **побеждает custom-theme**).
3. **Пользовательский пузырь.**
   `components.css:66` (`var(--st-msg-user-bg,var(--st-accent))`) и
   `app.css:443–446` (`… !important` с вложенным fallback `var(--st-msg-user-bg, var(--st-accent, #006400))`) —
   дублирование одного правила, force-версия с `!important`.
4. **`color` шапки кода.** `components.css:80` = жёсткий `#9aa3ab`,
   `app.css:489` = `var(--st-ink-muted,#aaa) !important` → конфликт «хардкод vs токен».
5. **`--st-text` (index.html:513)** — обращается к необъявленной переменной: ни в `tokens.css`,
   ни в `custom-theme.css`, ни в Lab нет `--st-text` (есть `--st-text-1/2/3` только в Lab).
   Значение не применяется → цвет наследуется.
6. **Lab-роли без токена** (`surface-3, h2, link-hover, mark, mark-ink, mark-active, sel`)
   объявляются в `themes.css`/`theme-lab.html` и генерируются в CSS, но нигде в `web\*.css` не читаются —
   «конфликт» ожидание/факт, зафиксирован в `lab_core.js:230, 236, 245, 272–275` и в хедере `custom-theme.css:4`.
7. **Lab UI vs токены приложения.** `theme-editor.src.html:85–87, 138–139` читают `--st-danger`,
   `--st-warn`, `--st-accent-text`, `--st-link`, `--st-text-2`, но сам документ определляет только `--ui-*`
   (строки 14–16) → при отсутствии подключённого `tokens.css` эти цвета пусты.

---

## 6. Цвета, не зависящие от пользовательской темы (жёстко зашитые)

| Файл:строка | Значение | Что красит |
|---|---|---|
| index.html:94 | `#d4af37 !important` | золото закреплённых чатов |
| index.html:119 | `rgba(255,200,0,0.6)` | `<mark>` в сниппетах истории |
| index.html:204 | `rgba(255,200,0,0.4)` | `mark.search-highlight` в чате |
| index.html:210 | `#ff9800` | `mark.search-highlight-active` (фон) |
| index.html:211 | `#000` | текст активного совпадения |
| index.html:212 | `#ff9800` (в `box-shadow`) | свечение активного совпадения |
| index.html:220 | `rgba(80,160,255,.35)` | вспышка `history-item--flash` |
| index.html:248 | `rgba(0,0,0,0.15)` | тень тултипа |
| index.html:320 | `#006400`, `rgba(0,0,0,0.3)`, `#004d00` | панель `#search-nav` |
| index.html:321 | `#ffffff` | счётчик совпадений |
| index.html:322–323 | `#004d00`, `#ffffff` | кнопки ▲ ▼ |
| index.html:324 | `#b90000`, `#ffffff` | кнопка ✕ |
| app.css:113 | `black` (в `color-mix`) | prefill графика скорости |
| app.css:168 | `rgba(15,23,42,.18)` | `.scrim` |
| app.css:247–250 | `rgba(255,165,0,0.06)` | фон `.history-item--current` |
| app.css:260 | `#f59e0b` | метка текущего чата |
| app.css:450, 457 | `#f59e0b` | outline + keyframes `.st-msg--highlighted` |
| app.css:471 | `rgba(0,0,0,0.05)` | тень ассистентского пузыря (light) |
| components.css:80 | `#9aa3ab`, `rgba(255,255,255,.06)` | шапка блока кода |
| components.css:82 | `#9aa3ab`, `rgba(255,255,255,.08)`, `#fff` | иконка копирования в коде |
| components.css:100 | `rgba(0,100,0,.28)`, `rgba(255,255,255,.18)` | тень/блик primary-кнопки (зелёный зашит) |
| components.css:124 | `rgba(0,0,0,.2)` | тень тумблера |
| import-module.js:19–37 | `rgba(0,0,0,.55)`, `#15161a`, `#e8e8ea`, `#33363d`, `#0f1013`, `#2b2e34`, `#8b8f98`, `#6b4f22`, `#211c12`, `#3a3f48` | всё окно импорта |
| app.js:1926, 2647, 2806 | `rgba(0,0,0,0.5)`, `rgba(0,0,0,0.7)` | оверлеи/скрины |
| app.js:1945 | `#b90000` | кнопка Edit |
| app.js:1951, 1977, 1991, 2042–2044 | `#f5b301`, `#000` | «💡 ламповый» жёлтый |
| app.js:1954, 1963, 1973, 2649, 2769, 2852–2853 | `#8b5cf6` | «⚡ по ключам» фиолетовый |
| app.js:1986, 2314 | `#888` | серые подписи в модалке |
| app.js:2016 | `#006400` + `white` | Approve Selected |
| app.js:2017 | `#b90000` + `white` | Reject Selected |
| app.js:2315 | `#444` | бейдж категории факта |
| app.js:2649, 2808 | `rgba(255,255,255,0.2)` | спиннер (фон кольца) |
| history-module.js:983, 1003 | `#8b5cf6`, `#fff` | AI-сниппет и AI-бейдж |
| history-module.js:1099, 1640 | `rgba(0,0,0,0.5)` | оверлеи модалок |
| history-module.js:1103, 1642 | `rgba(0,0,0,.3)` | тень модалок |

---

## 7. Цвета, заданные динамически через JS

| Файл | Строка | Контекст создаваемого элемента | Значение | Способ |
|---|---|---|---|---|
| app.js | 59–70 | `<html data-theme>` + иконка `#i-sun/#i-moon` | имя темы (`light`/`dark`), `localStorage["strata.theme"]`, `matchMedia` | `dataset.theme =` |
| app.js | 1926–2021 | модалка «Факты о тебе» (`createMemoryModalHTML`, вставка `insertAdjacentHTML` 2023) | см. таблицу 2.6 | inline-шаблон HTML |
| app.js | 2042–2044 | `#lamp-build` сброс формы | `#f5b301`, `#f5b301`, `#000` | `element.style.*` |
| app.js | 2070 | активная вкладка модалки | `var(--st-btn-blue, #282880)` | `style.background` |
| app.js | 2310–2315 | карточка предложенного факта | `var(--st-line,#333)`, `var(--st-ink,#fff)`, `#888`, `#444` | inline-шаблон |
| app.js | 2647–2649 | overlay+спиннер «⚡ генерация» | `rgba(0,0,0,0.7)`, `#fff`, `rgba(255,255,255,0.2)`, `#8b5cf6` | `cssText` + inline |
| app.js | 2769 | `#lamp-build` после анализа | `#8b5cf6` | `style.background` |
| app.js | 2806–2808 | overlay+спиннер «💡 ламповый» | `rgba(0,0,0,0.7)`, `#fff`, `rgba(255,255,255,0.2)`, `#f5b301` | `cssText` + inline |
| app.js | 2852–2853 | `#lamp-build` в `finally` | `#8b5cf6` / `#f5b301` (тернарник по `lampRouted`) | `style.background`, `style.borderColor` |
| app.js | 177–181, 899 | sparkline / иконки SVG | `currentColor`, `opacity .12` | атрибуты |
| app.js | 479–480 | `#ctx-fill` gauge | `stroke-dasharray`, `opacity` | `setAttribute`/style |
| history-module.js | 349, 354, 369, 374, 395, 401 | кнопки фильтров истории (★/AI/Обсуждение) | `var(--st-btn-green, #006400)` или `""` | `style.background` |
| history-module.js | 461, 471, 477 | чипы фильтра и кнопка удаления | `var(--st-line,#ccc)`, `var(--st-surface-2,transparent)`, `var(--st-ink-soft,inherit)`, `var(--st-ink-muted,#888)` | `style.cssText` |
| history-module.js | 463–464 | активный чип фильтра | `var(--st-accent-tint, rgba(0,100,0,.16))`, `var(--st-btn-green,#006400)` | `style.background`, `style.borderColor` |
| history-module.js | 920–929, 1847–1948 | подсветка поиска: `highlightSnippet()`, `mark.className='search-highlight'` (1923–1927), `search-highlight-active` (1862/1871), `#search-nav` (1938, prev/next 1945–1946) | цвета берутся из `index.html:203–213` | классы |
| history-module.js | 983, 986, 1003 | AI-сниппет, «Зацепки», AI-бейдж | `#8b5cf6`, `var(--st-ink-soft)`, `#8b5cf6`/`#fff` | inline-шаблон |
| history-module.js | 1099–1114, 1640–1699 | модалки переименования / выбора | `rgba(0,0,0,0.5)`, `var(--st-surface,#fff)`, `rgba(0,0,0,.3)`, `var(--st-ink,#000)`, `var(--st-line,#ccc/#ddd/#eee)`, `var(--st-surface-2,#f5f5f5)` | `style.cssText` |
| history-module.js | 854/996, 855/997, 1178–1179, 1392/1401/1501/1523 | классы `history-item--current`, `data-pinned`, `history-item--flash`, `history-item__popup--up` | — | `classList` |
| import-module.js | 17–39 | инъекция `<style>` окна импорта (`css.textContent`) | полная тёмная палитра (см. 2.8) | `textContent` |
| monitor.js | 5, 106 | `<html data-theme>` монитора | `localStorage.getItem("strata.theme") || "dark"` | `dataset.theme =` |
| theme-lab.html | 1184, 1199, 1207, 1211 | живое применение палитры в Lab | все роли палитры | `style.setProperty`, `cssText=""` |
| theme-editor.src.html | 306–307 | применение палитры в редакторе | все роли палитры | `setProperty(cssVar(k), v)` |
| lab_core.js | 313–356 | генерация `custom-theme.css` | переменные + `CSS_FORCES` с `!important` | строковая сборка CSS |
| lab_links.js | 85 | оценка контраста | `"#808080"` (заглушка для всех токенов) | JS |

---

## 8. Цвета/роли без токена (что нельзя перекрасить темой)

**8.1 Роли Theme Lab, не имеющие применения в приложении** (`lab_core.js:230, 236, 245, 272–275`,
подтверждено хедером `custom-theme.css:4`):
`surface-3` · `h2` · `link-hover` · `mark` · `mark-ink` · `mark-active` · `sel`.
→ палитры их содержат (630 HEX), но в `web\*.css` ни один селектор их не читает.
Единственный след применения — `theme-lab.html:889–890` (`mark`/`mark.hot`) и `883` (`link-hover`).

**8.2 Цвета приложения, которые не покрыты ни одним токеном** (все — категория 6/8/9):

* Подсветка поиска: `index.html:119, 204, 210, 211, 212` (роли `mark`/`mark-ink`/`mark-active` есть в Lab, но не подключены).
* Текущий/вспышка чата: `app.css:247–250, 260`, `index.html:220`.
* Найденное сообщение: `app.css:450, 457`.
* Закреплённые чаты: `index.html:94` (`#d4af37`) — роли «pinned» нет ни в токенах, ни в Lab.
* Акцент «по ключам» `#8b5cf6`: `app.js:1954, 1963, 1973, 2649, 2769, 2852, 2853`, `history-module.js:983, 1003`.
* Акцент «ламп» `#f5b301`: `app.js:1951, 1977, 1991, 2042, 2043, 2808, 2852, 2853`.
* Серые текстовые мелочи: `app.js:1986, 2314` (`#888`), `app.js:2315` (`#444`).
* Оверлеи/затемнения: `app.css:168`, `app.js:1926, 2647, 2806`, `history-module.js:1099, 1640`, `import-module.js:19`.
* Тени вне токенов: `app.css:471`, `index.html:248, 320`, `components.css:100, 124`, `history-module.js:1103, 1642`.
* Блок кода в `components.css:80, 82` (`#9aa3ab`, rgba-белый) — обход `--st-code-*`.
* Всё окно импорта `import-module.js:19–37` — ни одного токена.
* `index.html:513` — обращение к несуществующему токену `--st-text`.

---

## 9. Приложение: проверенные файлы и результат

| Файл | Проверено | Найдено |
|---|---|---|
| `web/tokens.css` | да, полностью | 70 объявлений `--st-*` (light `:root` 29–69, dark 74–113), 71 HEX, 19 rgba, `color-scheme` 69/106, `@font-face` 6–7 |
| `web/app.css` | да, полностью | 192 `var()`, 22 fallback-обращения, 20 HEX (в т.ч. `#f59e0b` 260/450/457, `#d3ccc5`-нет), 3 переопределения light-токенов (463–465), 3 `color-mix` (60, 113, +), `!important`-блок кода 478–509 |
| `web/components.css` | да, полностью | 169 `var()`, 8 fallback, 8 HEX (`#9aa3ab` ×2, `#fff` ×6), 5 rgba (тени), `currentColor` (56), `accent-color` (122) |
| `web/custom-theme.css` | да, полностью | 21 токен + `color-scheme`, 4 `!important`-правила кода (38–42), хедер-комментарий 1–13 |
| `web/index.html` | да (все цветовые строки) | 19 HEX, 5 rgba, 23 `var()`, 4 fallback; inline-стили 320–324; битый токен 513; `<link>` 8–10 и 270 |
| `web/app.js` | да (grep + участки) | 61 реальный HEX, 6 rgba, 3 именованных `white`, 33 `var()`, 30 fallback; `!important` нет; динамика 2042–2044, 2070, 2769, 2852–2853; `currentColor` 177–181/899 |
| `web/history-module.js` | да (grep + участки) | 20 HEX, 5 rgba, 22 `var()`, 21 fallback; `#8b5cf6` 983/1003; подсветка поиска 920–929, 1847–1948 |
| `web/import-module.js` | да | 14 HEX + 1 rgba, **0 токенов** — отдельная тёмная палитра (17–39) |
| `web/monitor.html` | да | 59 `var()`, **0 HEX/rgba/fallback** — полностью тематизируемая страница |
| `web/monitor.js` | да (grep) | цветов нет; только смена темы (5, 106) |
| `web/connections.js` | да (grep) | цветов нет |
| `web/providers.js` | да (grep) | цветов нет |
| `web/transport.js` | да (grep) | цветов нет |
| `web/image-adapters.js` | да (grep) | цветов нет (1 ложное «black» в тексте) |
| `web/lamp-profile.js` | да (grep, 13 байт) | цветов нет |
| `web/sprite.svg` | да, полностью | **0 цветов** — только `currentColor` + `opacity` |
| `web/fonts/` | только упоминание | `OFL.txt`, 2 × woff2; подключение `tokens.css:6–7` |
| `ThemeLab/lab_core.js` | да | 16 HEX, 5 rgba, 6 hsl; `TOKEN_GROUPS`/`TOKEN_DEFAULTS`/`CSS_MAP`/`CSS_PRIMARY`/`CSS_FORCES`/`CSS_MERGES`/`buildThemeCss` |
| `ThemeLab/palettes.js` | да (границы + роли) | 18 палитр, 630 HEX, 0 токенов |
| `ThemeLab/themes.css` | да (18 блоков построчно по диапазонам) | 738 объявлений, 630 HEX, 108 `var()`-производных |
| `ThemeLab/theme-editor.src.html` | да (grep + `<style>`) | своя палитра `--ui-*` (12 HEX), жёлтая подсветка `#ffd640`/`rgba(255,214,64,.9)`, обращения к `--st-*` 85–87/138–139, `setProperty` 306–307 |
| `ThemeLab/theme-lab.html` | да (структура + UI-стили) | 739 объявлений (18 блоков, строки 14–840), UI только на `var(--st-*)` (847–921), `setProperty`/`cssText` 1184–1211, 1 литерал `#000000` (1143) |
| `ThemeLab/lab_links.js` | да (grep) | 1 литерал `#808080` (85) |
| `ThemeLab/theme-editor.html` | **не аудитирован** | 130 419 байт; **Предположение:** сборка из `.src.html` |

### 9.1 Сводные счётчики

* Токенов `--st-*` объявлено: `tokens.css` 70 (35 светлых + 35 тёмных), `custom-theme.css` 21, `app.css` 3, `themes.css` 738, `theme-lab.html` 739.
* Уникальных имён токенов в приложении: **35** (`bg, surface, surface-2, line, line-soft, ink, ink-soft, ink-muted, icon, accent, accent-hover, accent-ink, accent-tint, accent-text, focus, btn-green, btn-green-hover, btn-blue, btn-blue-hover, btn-red, btn-red-hover, btn-ink, btn-secondary-bg, toggle-thumb, msg-user-bg, msg-user-ink, info, info-tint, info-text, warn, warn-tint, warn-text, danger, danger-tint, danger-text, code-bg, code-ink`) + `--st-font/-font-mono/-fs-*/-s-*/-r-*/-sh-*/-dur/-ease/-fw-*` (не цвет).
* Обращений `var()` в приложении: **495**, из них **85 с fallback**.
* Реальных цветовых литералов в приложении: **283** (HEX 234 + rgba 49 + именованных 4 − 4 пересечения в `color-mix`).
* Литералов в Theme Lab: **1 919** (HEX 1 907 + rgba 5 + hsl 6 + `#808080`).
* Цветов, полностью независимых от темы: **57** адресов «файл:строка» (раздел 6).
* Ролей Lab без токена: **7** · ролей с частичным применением: **9** · объединённых ролей: **6 групп**.

### 9.2 Примечание о неизменности

Изменений в файлы приложения и Theme Lab не вносилось; единственная запись —
`G:\Strawberry\ThemeLab\Reports\STAGE9_AGENT1_COLOR_INVENTORY.md`.
Git в `G:\Strawberry` отсутствует, контроль — по baseline `Reports\.stage9-baseline.txt`.
