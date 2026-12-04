// import-module.js — окно импорта поверх /api/import/* (этап D).
// Кнопка «Импорт пакетов» появляется рядом со старой кнопкой импорта (v1),
// старое поведение v1 не меняется. Работает с import_api.py на сервере.
(function () {
  "use strict";
  const $id = (i) => document.getElementById(i);
  const toast = (k, t, x, ms) => (window.toast || function () {})(k, t, x || "", ms || 3500);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const mb = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + " МБ"
    : n >= 1024 ? (n / 1024).toFixed(0) + " КБ" : (n || 0) + " Б");

  let chosen = [];          // [{path, name, bytes}]
  let plan = null;          // ответ /api/import/plan
  let picks = {};           // ambiguityId -> выбранный source

  const css = document.createElement("style");
  css.textContent = `
  .sbimp-wrap{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;
    display:flex;align-items:center;justify-content:center;}
  .sbimp-box{width:min(980px,94vw);max-height:88vh;overflow:auto;background:#15161a;
    color:#e8e8ea;border:1px solid #33363d;border-radius:10px;padding:16px;
    font-size:13px;line-height:1.45;}
  .sbimp-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0;}
  .sbimp-box input[type=text]{flex:1;min-width:240px;background:#0f1013;color:#e8e8ea;
    border:1px solid #33363d;border-radius:6px;padding:7px 9px;}
  .sbimp-list{max-height:200px;overflow:auto;border:1px solid #2b2e34;border-radius:8px;
    padding:6px 8px;margin:6px 0;}
  .sbimp-item{display:flex;gap:8px;align-items:center;padding:3px 0;}
  .sbimp-item span.p{color:#8b8f98;margin-left:auto;font-size:11px;}
  .sbimp-sum{display:flex;gap:14px;flex-wrap:wrap;margin:10px 0;}
  .sbimp-sum b{display:block;font-size:18px;}
  .sbimp-amb{border:1px solid #6b4f22;background:#211c12;border-radius:8px;padding:10px;margin:8px 0;}
  .sbimp-cand{border:1px solid #3a3f48;border-radius:8px;padding:8px;margin:6px 0;}
  .sbimp-code{font-family:ui-monospace,Consolas,monospace;white-space:pre-wrap;
    background:#0f1013;border:1px solid #2b2e34;border-radius:8px;padding:8px;margin:8px 0;}
  .sbimp-note{color:#8b8f98;font-size:12px;}
  .sbimp-btn[disabled]{opacity:.45;cursor:not-allowed;}`;
  document.head.appendChild(css);

  function btn(label, cls) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "st-btn " + (cls || "st-btn--secondary");
    b.textContent = label;
    return b;
  }

  function renderItems() {
    const box = $id("sbimp-items");
    if (!box) return;
    box.innerHTML = chosen.length ? "" : '<div class="sbimp-note">ничего не выбрано</div>';
    chosen.forEach((it, i) => {
      const row = document.createElement("label");
      row.className = "sbimp-item";
      row.innerHTML = `<input type="checkbox" data-i="${i}" ${it.on ? "checked" : ""}>
        <b>${esc(it.name)}</b> <span class="sbimp-note">${mb(it.bytes)}</span>
        <span class="p">${esc(it.path)}</span>`;
      row.querySelector("input").onchange = (e) => { chosen[i].on = e.target.checked; update(); };
      box.appendChild(row);
    });
    update();
  }

  function renderPlan() {
    const box = $id("sbimp-planbox");
    if (!box) return;
    if (!plan) { box.innerHTML = '<div class="sbimp-note">план ещё не построен</div>'; update(); return; }
    const c = plan.counts || {}, a = plan.attachments || {};
    const tiles = [["новых", c.NEW || 0], ["обновлено", (c.UPDATE || 0) + (c.DATE_UPDATE || 0) + (c.MIGRATE || 0)],
      ["пропущено", c.SKIP || 0], ["дублей", c.DUP || 0],
      ["коллизий", c.SAME_ID_CONFLICT || 0], ["вложений", a.records || 0]];
    let html = '<div class="sbimp-sum">' + tiles.map(([k, v]) =>
      `<div class="st-card"><span class="sbimp-note">${k}</span><b>${v}</b></div>`).join("") + "</div>";
    html += `<div class="sbimp-note">байт вложений к переносу: ${mb(plan.plannedBytes || 0)} ·
      записей чата в плане: ${plan.planEntries || 0} · код плана: ${plan.code}</div>`;
    (plan.warnings || []).slice(0, 8).forEach((w) =>
      html += `<div class="sbimp-note">⚠ ${esc(w)}</div>`);
    (plan.errors || []).slice(0, 5).forEach((e) =>
      html += `<div class="sbimp-note">✖ ${esc(e.file)}: ${esc(e.error)}</div>`);
    (plan.planErrors || []).forEach((pe) =>
      html += `<div class="sbimp-note">✖ план: ${esc(pe.reason)} — ${esc(pe.detail)}</div>`);
    (plan.ambiguities || []).forEach((am) => {
      picks[am.ambiguityId] = picks[am.ambiguityId] || null;
      html += `<div class="sbimp-amb"><b>Одна и та же беседа в двух версиях</b>
        <div class="sbimp-note">${esc(am.note || "")}</div>`;
      am.candidates.forEach((cd, i) => {
        const sel = picks[am.ambiguityId] === am.options[i];
        html += `<div class="sbimp-cand"><label><input type="radio" data-amb="${esc(am.ambiguityId)}"
          data-src="${esc(am.options[i])}" ${sel ? "checked" : ""}>
          <b>${esc((cd.path || "").split(/[\\/]/).pop())}</b> — сообщений ${cd.messages || 0},
          картинок ${cd.images || 0}, файлов ${cd.files || 0}, байт ${mb(cd.bytes)},
          время источника ${esc(cd.updated_at || "—")}</label></div>`;
      });
      html += "</div>";
    });
    box.innerHTML = html;
    box.querySelectorAll("input[type=radio]").forEach((r) => {
      r.onchange = () => { picks[r.dataset.amb] = r.dataset.src; update(); };
    });
    update();
  }

  function update() {
    const ambLeft = ((plan && plan.ambiguities) || []).filter((a) => !picks[a.ambiguityId]).length;
    const canApply = !!plan && chosen.some((i) => i.on) && (plan.code === 0 || ambLeft === 0)
      && ambLeft === 0;
    const imp = $id("sbimp-apply");
    if (imp) imp.disabled = !canApply;
    const hint = $id("sbimp-hint");
    if (hint) {
      if (!plan) hint.textContent = "найдите пакеты и нажмите «Проверить»";
      else if (ambLeft) hint.textContent = `нужно выбрать версию в ${ambLeft} коллизии(ях)`;
      else if (plan.code !== 0) hint.textContent = `план закончился кодом ${plan.code}: сначала разберитесь с причинами`;
      else hint.textContent = "план чист — можно импортировать";
    }
  }

  async function api(path, body, isForm) {
    const opt = { method: body ? "POST" : "GET" };
    if (body) opt.body = isForm ? body : JSON.stringify(body);
    if (body && !isForm) opt.headers = { "Content-Type": "application/json" };
    const r = await fetch(path, opt);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j && (j.detail && (typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail)))) || `HTTP ${r.status}`);
    return j;
  }

  function open() {
    if ($id("sbimp-wrap")) return;
    const wrap = document.createElement("div");
    wrap.className = "sbimp-wrap";
    wrap.id = "sbimp-wrap";
    wrap.innerHTML = `<div class="sbimp-box">
      <h3 style="margin:0 0 6px">Импорт пакетов в архив StrawBerry</h3>
      <div class="sbimp-note">Сначала «Проверить» — будет план без единой записи. Потом «Импортировать».</div>
      <div class="sbimp-row">
        <input type="text" id="sbimp-dir" value="G:\\Strawberry\\import" placeholder="каталог с пакетами">
        <button class="st-btn st-btn--secondary" id="sbimp-find" type="button">Найти пакеты</button>
        <button class="st-btn st-btn--secondary" id="sbimp-pick" type="button">Загрузить файлы…</button>
        <input type="file" id="sbimp-file" multiple accept=".zip,.json,.jsonl,.html,.htm,.md,.txt,.csv" style="display:none">
        <button class="st-btn st-btn--secondary" id="sbimp-clear" type="button">Сбросить список</button>
      </div>
      <div class="sbimp-list" id="sbimp-items"></div>
      <div class="sbimp-row">
        <button class="st-btn st-btn--secondary" id="sbimp-plan" type="button">Проверить</button>
        <button class="st-btn" id="sbimp-apply" type="button" disabled>Импортировать</button>
        <span id="sbimp-hint" class="sbimp-note"></span>
      </div>
      <div id="sbimp-planbox"></div>
      <div id="sbimp-result"></div>
      <div class="sbimp-row" style="justify-content:flex-end">
        <button class="st-btn st-btn--secondary" id="sbimp-close" type="button">Закрыть</button>
      </div>
    </div>`;
    document.body.appendChild(wrap);

    $id("sbimp-find").onclick = async () => {
      try {
        const j = await api("/api/import/scan?path=" + encodeURIComponent($id("sbimp-dir").value));
        const add = (j.items || []).map((i) => ({ ...i, on: true }));
        const seen = new Set(chosen.map((c) => c.path));
        add.forEach((i) => { if (!seen.has(i.path)) chosen.push(i); });
        renderItems();
        plan = null;
        $id("sbimp-planbox").innerHTML = '<div class="sbimp-note">план устарел: набор файлов изменился</div>';
        toast("info", "Найдено пакетов: " + (j.items || []).length,
          j.truncated ? "список обрезан, уточните каталог" : $id("sbimp-dir").value, 4000);
      } catch (e) { toast("error", "Каталог не прочитан", String(e.message || e), 6000); }
    };
    $id("sbimp-pick").onclick = () => $id("sbimp-file").click();
    $id("sbimp-file").onchange = async (e) => {
      const fs = [...e.target.files];
      if (!fs.length) return;
      try {
        const fd = new FormData();
        fs.forEach((f) => fd.append("files", f, f.name));
        const st = await api("/api/import/stage", fd, true);
        st.items.forEach((p) => chosen.push({ path: p, name: p.split(/[\\/]/).pop(),
          bytes: (fs.find((f) => f.name === p.split(/[\\/]/).pop()) || {}).size || 0, on: true }));
        st.items.forEach((p, i) => { chosen[chosen.length - st.items.length + i].uploadId = st.uploadId; });
        renderItems();
        plan = null;
        toast("info", "Файлы переданы на сервер", `${st.items.length} шт., карман: ${st.dir}`, 4000);
      } catch (er) { toast("error", "Загрузка не удалась", String(er.message || er), 6000); }
      e.target.value = "";
    };
    $id("sbimp-clear").onclick = () => {
      chosen.filter((c) => c.uploadId).map((c) => c.uploadId).filter((v, i, s) => s.indexOf(v) === i)
        .forEach((u) => api("/api/import/discard", { uploadId: u }).catch(() => {}));
      chosen = []; plan = null; picks = {};
      renderItems();
      $id("sbimp-planbox").innerHTML = "";
      $id("sbimp-result").innerHTML = "";
    };
    $id("sbimp-plan").onclick = async (ev) => {
      const items = chosen.filter((i) => i.on).map((i) => i.path);
      if (!items.length) { toast("warn", "Нечего проверять", "отметьте пакеты", 4000); return; }
      const b = ev.target; b.disabled = true; b.textContent = "Проверяю…";
      try {
        plan = await api("/api/import/plan", { items });
        picks = {};
        renderPlan();
        toast(plan.code === 0 ? "success" : "warn", "План готов",
          `код ${plan.code}, записей ${plan.planEntries || 0}`, 5000);
      } catch (e) { plan = null; renderPlan(); toast("error", "Проверка не удалась", String(e.message || e), 8000); }
      b.disabled = false; b.textContent = "Проверить";
    };
    $id("sbimp-apply").onclick = async (ev) => {
      const b = ev.target; b.disabled = true; b.textContent = "Импортирую…";
      const answers = Object.keys(picks).filter((k) => picks[k])
        .map((k) => ({ ambiguityId: k, source: picks[k] }));
      try {
        const j = await api("/api/import/apply", { planId: plan.planId, answers });
        const box = $id("sbimp-result");
        const cc = j.counts || {}, aa = j.attachments || {};
        box.innerHTML = `<div class="sbimp-code">код ${j.code}
новых ${(cc.NEW || 0)} · обновлено ${(cc.UPDATE || 0) + (cc.DATE_UPDATE || 0) + (cc.MIGRATE || 0)} · пропущено ${(cc.SKIP || 0)} · дублей ${(cc.DUP || 0)} · коллизий ${(cc.SAME_ID_CONFLICT || 0)}
вложений: записей ${aa.records || 0}, перенесено ${aa.staged || 0}, уже было ${aa.reused || 0}, не найдено ${aa.missing || 0}
ответов принято: ${j.answersApplied || 0}${j.reportPath ? "\nотчёт: " + esc(j.reportPath) : ""}</div>`;
        toast(j.code === 0 ? "success" : "warn", "Импорт закончен",
          `код ${j.code}, новых ${(cc.NEW || 0)}, обновлено ${(cc.UPDATE || 0)}, пропущено ${(cc.SKIP || 0)}`, 8000);
        plan = null; picks = {}; renderPlan();
        if (window.loadHistoryFromServer) { await window.loadHistoryFromServer(); }
      } catch (e) { toast("error", "Импорт не выполнен", String(e.message || e), 9000); }
      b.disabled = false; b.textContent = "Импортировать";
    };
    $id("sbimp-close").onclick = () => wrap.remove();
    wrap.onclick = (e) => { if (e.target === wrap) wrap.remove(); };
    renderItems();
    update();
  }

  function mount() {
    const old = $id("import-btn");
    const b = btn("Импорт пакетов", "st-btn--secondary");
    b.id = "sbimp-open";
    b.title = "Импорт ZIP-пакетов strawberry.v1 с планом и выбором версии";
    b.onclick = open;
    if (old && old.parentNode) old.parentNode.insertBefore(b, old.nextSibling);
    else document.body.appendChild(b);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
