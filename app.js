// ===== 基本資料 =====
const PEOPLE = {
  zhaopeng: { name: "炤朋", bw: 64, color: "var(--c-zp)" },
  yingqiao: { name: "映橋", bw: 79, color: "var(--c-yq)" },
};
const PROGRAM_START = "2026-12-08"; // 第一週起始（RPE7）
const WEEK_NOTES = { 1: "RPE 7" };

// type: "w" 重量, "bw" 自身體重, "time" 秒數
const PROGRAM = {
  1: { title: "下肢・背", items: [
    { name: "槓鈴深蹲", reps: 5, sets: 5 },
    { name: "哈克深蹲機", reps: 6, sets: 3 },
    { name: "踢腿機", note: "股四頭機", reps: 8, sets: 3 },
    { name: "划船機", reps: 10, sets: 3 },
    { name: "滑輪下拉", reps: 10, sets: 3 },
  ]},
  2: { title: "胸・背", items: [
    { name: "槓鈴臥推", reps: 5, sets: 3 },
    { name: "槓鈴腳不踩地臥推", reps: 5, sets: 3 },
    { name: "啞鈴臥推", reps: 8, sets: 3 },
    { name: "啞鈴中束飛鳥", reps: 10, sets: 3 },
    { name: "引體向上", reps: 8, sets: 3, type: "bw" },
  ]},
  3: { title: "後鏈・核心", items: [
    { name: "傳統硬舉", reps: 6, sets: 4 },
    { name: "羅馬尼亞硬舉", reps: 8, sets: 3 },
    { name: "腿外展機", reps: 8, sets: 3 },
    { name: "腿後勾機", reps: 10, sets: 3 },
    { name: "棒式", reps: 60, sets: 4, type: "time" },
  ]},
  4: { title: "推・肩・三頭", items: [
    { name: "槓鈴臥推", reps: 5, sets: 3 },
    { name: "槓鈴站姿肩推", reps: 6, sets: 3 },
    { name: "肩推機", reps: 8, sets: 3 },
    { name: "側平舉機", reps: 10, sets: 3 },
    { name: "滑輪三頭下壓", reps: 10, sets: 3 },
  ]},
};

const SEED = [{
  id: "zhaopeng_2026-12-08", person: "zhaopeng", date: "2026-12-08", day: 2,
  exercises: [
    ex("槓鈴臥推", [[50,5],[50,5],[50,5]]),
    ex("槓鈴腳不踩地臥推", [[40,5],[40,5],[40,5]]),
    ex("啞鈴臥推", [[12,5],[12,5],[12,5]]),
    ex("啞鈴中束飛鳥", [[2,10],[2,10],[2,10]]),
    ex("引體向上", [[64,6],[64,6],[64,8]], "bw"),
  ],
}];
function ex(name, sets, type = "w") {
  return { name, type, sets: sets.map(([kg, reps]) => ({ kg, reps, done: true })) };
}

// ===== 小工具 =====
const $ = (s, el = document) => el.querySelector(s);
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date()); // 台北時間
const WD = ["日", "一", "二", "三", "四", "五", "六"];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtDate = (s) => { const d = parse(s); return `${d.getMonth() + 1}/${d.getDate()}（${WD[d.getDay()]}）`; };
const weekOf = (s) => Math.floor((parse(s) - parse(PROGRAM_START)) / 864e5 / 7) + 1;
const num = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);
const fmtKg = (n) => (Math.round(n * 10) / 10).toLocaleString("en-US");
const fmtTime = (sec) => { sec = +sec || 0; const m = Math.floor(sec / 60), r = sec % 60; return m ? `${m}分${String(r).padStart(2, "0")}秒` : `${r}秒`; };
const rowSecs = (row, usePh) => {
  const g = (k) => { const el = row.querySelector(`[data-k="${k}"]`); return num(el.value) ?? (usePh ? num(el.placeholder) : null); };
  const m = g("min"), sc = g("sec");
  return m == null && sc == null ? "" : (m || 0) * 60 + (sc || 0);
};
const findItem = (day, name) => PROGRAM[day]?.items.find((i) => i.name === name)
  || Object.values(PROGRAM).flatMap((p) => p.items).find((i) => i.name === name); // 自己新增的課表動作也套用預設
const TIME_RE = /棒式|平板支撐/;
// 名稱是棒式的動作一律用分秒記錄；舊資料若是空的公斤格式就換成預設 4 組
function normEx(e) {
  if (!TIME_RE.test(e.name) || e.type === "time") return false;
  const empty = e.sets.every((s) => num(s.reps) == null && !s.done);
  e.type = "time";
  e.sets = empty ? Array.from({ length: 4 }, () => ({ kg: "", reps: "", done: false })) : e.sets.map((s) => ({ ...s, kg: "" }));
  return true;
}

function volume(rec) {
  if (!rec) return 0;
  let v = 0;
  for (const e of rec.exercises || []) {
    if (e.type === "time") continue;
    for (const s of e.sets) if (num(s.kg) && num(s.reps)) v += s.kg * s.reps;
  }
  return v;
}
const hasData = (rec) => rec && (rec.exercises || []).some((e) => e.sets.some((s) => num(s.reps) || s.done));

// ===== 資料層 =====
const CFG = window.FITNESS_CONFIG || {};
const CLOUD = !!(CFG.supabaseUrl && CFG.supabaseKey);
const LS_KEY = "fitlog.records.v1";
const state = {
  person: localStorage.getItem("fitlog.person") || "zhaopeng",
  records: {},
  month: null,
};

function headers(extra = {}) {
  const h = { apikey: CFG.supabaseKey, "Content-Type": "application/json", ...extra };
  if (!CFG.supabaseKey.startsWith("sb_")) h.Authorization = `Bearer ${CFG.supabaseKey}`;
  return h;
}
const api = (q = "") => `${CFG.supabaseUrl.replace(/\/$/, "")}/rest/v1/workouts${q}`;

function saveLocal() { localStorage.setItem(LS_KEY, JSON.stringify(state.records)); }
function loadLocal() { try { state.records = JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch { state.records = {}; } }

async function loadAll() {
  loadLocal();
  if (CLOUD) {
    try {
      setSync("同步中…");
      const r = await fetch(api("?select=*"), { headers: headers() });
      if (!r.ok) throw new Error(r.status);
      const rows = await r.json();
      state.records = {};
      for (const row of rows) state.records[row.id] = row;
      saveLocal();
      setSync("已同步", "ok");
    } catch (e) {
      setSync("離線，使用本機資料", "warn");
    }
  }
  // 本機模式才自動放入第一筆紀錄（雲端資料庫已預先寫入）
  if (!CLOUD && !localStorage.getItem("fitlog.seeded.local")) {
    for (const s of SEED) if (!state.records[s.id]) state.records[s.id] = s;
    saveLocal();
    localStorage.setItem("fitlog.seeded.local", "1");
  }
}

const timers = {};
const pending = new Set();
function queueSave(rec) {
  rec.updated_at = new Date().toISOString();
  state.records[rec.id] = rec;
  saveLocal();
  setSync("儲存中…");
  clearTimeout(timers[rec.id]);
  pending.add(rec.id);
  timers[rec.id] = setTimeout(() => persist(rec), 600);
}
async function persist(rec) {
  pending.delete(rec.id);
  saveLocal();
  if (!CLOUD) { setSync("已存在這台裝置", "ok"); return; }
  try {
    const r = await fetch(api(), {
      method: "POST",
      headers: headers({ Prefer: "resolution=merge-duplicates,return=minimal" }),
      body: JSON.stringify({ id: rec.id, person: rec.person, date: rec.date, day: rec.day, exercises: rec.exercises, updated_at: rec.updated_at || new Date().toISOString() }),
    });
    if (!r.ok) throw new Error(r.status);
    setSync("已同步", "ok");
  } catch { setSync("同步失敗，稍後再試", "warn"); }
}
async function removeRec(id) {
  delete state.records[id];
  saveLocal();
  if (CLOUD) {
    try { await fetch(api(`?id=eq.${encodeURIComponent(id)}`), { method: "DELETE", headers: headers() }); setSync("已同步", "ok"); }
    catch { setSync("同步失敗", "warn"); }
  }
}

let syncTimer;
function setSync(text, cls = "") {
  const el = $("#sync");
  el.textContent = (CLOUD ? "☁︎ " : "") + text;
  el.className = "sync show " + cls;
  clearTimeout(syncTimer);
  if (cls === "ok") syncTimer = setTimeout(() => (el.className = "sync " + cls), 1600);
}

const recOf = (person, date) => state.records[`${person}_${date}`];
function lastFor(person, name, before) {
  let best = null;
  for (const r of Object.values(state.records)) {
    if (r.person !== person || r.date >= before) continue;
    const e = (r.exercises || []).find((x) => x.name === name);
    if (!e || !e.sets.some((s) => num(s.reps))) continue;
    if (!best || r.date > best.date) best = { date: r.date, ex: e };
  }
  return best;
}

function newRecord(person, date, day) {
  return {
    id: `${person}_${date}`, person, date, day,
    exercises: PROGRAM[day].items.map((it) => ({
      name: it.name, type: it.type || "w",
      sets: Array.from({ length: it.sets }, () => ({ kg: it.type === "bw" ? PEOPLE[person].bw : "", reps: "", done: false })),
    })),
  };
}

// ===== 外框 =====
function renderPeople() {
  $("#people").innerHTML = Object.entries(PEOPLE).map(([k, p]) =>
    `<button class="pp ${k === state.person ? "on" : ""}" data-p="${k}" style="--pc:${p.color}">
      <span class="dot"></span>${p.name}<small>${p.bw}kg</small></button>`).join("");
}
$("#people").addEventListener("click", (e) => {
  const b = e.target.closest("[data-p]"); if (!b) return;
  state.person = b.dataset.p; localStorage.setItem("fitlog.person", state.person);
  renderPeople(); route();
});
function setTab(t) { document.querySelectorAll("#tabs a").forEach((a) => a.classList.toggle("on", a.dataset.tab === t)); }

// ===== 月曆 =====
function viewCalendar() {
  setTab("cal");
  const base = state.month || today().slice(0, 7);
  state.month = base;
  const [y, m] = base.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const startOffset = (first.getDay() + 6) % 7; // 週一開始
  const days = new Date(y, m, 0).getDate();
  const t = today();

  let monthVol = 0, sessions = 0;
  let cells = "";
  for (let i = 0; i < startOffset; i++) cells += `<div class="cell empty"></div>`;
  for (let d = 1; d <= days; d++) {
    const date = `${y}-${pad(m)}-${pad(d)}`;
    const rec = recOf(state.person, date);
    const other = recOf(state.person === "zhaopeng" ? "yingqiao" : "zhaopeng", date);
    const v = volume(rec);
    if (hasData(rec)) { monthVol += v; sessions++; }
    const wk = weekOf(date);
    cells += `<a class="cell ${date === t ? "today" : ""} ${hasData(rec) ? "has d" + rec.day : ""}" href="#/log/${date}">
      <span class="dn">${d}</span>
      ${hasData(rec) ? `<span class="tag">D${rec.day}</span><span class="vol">${v >= 1000 ? (v / 1000).toFixed(1) + "t" : Math.round(v) + (v ? "kg" : "")}</span>` : ""}
      ${hasData(other) ? `<span class="other" title="另一位有練"></span>` : ""}
    </a>`;
  }

  const p = PEOPLE[state.person];
  $("#app").innerHTML = `
  <section class="hero">
    <div>
      <p class="eyebrow">${p.name}・${y}</p>
      <h1>${m}<span>月</span></h1>
    </div>
    <div class="stats">
      <div><b>${sessions}</b><span>次訓練</span></div>
      <div><b>${fmtKg(monthVol)}</b><span>總容量 kg</span></div>
    </div>
  </section>
  <div class="cal-nav">
    <button class="ghost" data-mv="-1">‹ 上個月</button>
    <button class="ghost" data-mv="0">今天</button>
    <button class="ghost" data-mv="1">下個月 ›</button>
  </div>
  <div class="cal">
    ${["一", "二", "三", "四", "五", "六", "日"].map((w) => `<div class="wh">${w}</div>`).join("")}
    ${cells}
  </div>
  <div class="legend">
    <span><i class="lg d1"></i>第一天</span><span><i class="lg d2"></i>第二天</span>
    <span><i class="lg d3"></i>第三天</span><span><i class="lg d4"></i>第四天</span>
    <span><i class="lg oth"></i>另一位有練</span>
  </div>
  ${recentList()}`;
  $("#app").querySelectorAll("[data-mv]").forEach((b) => b.onclick = () => {
    const mv = +b.dataset.mv;
    if (mv === 0) state.month = today().slice(0, 7);
    else { const d = new Date(y, m - 1 + mv, 1); state.month = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; }
    viewCalendar();
  });
}

function recentList() {
  const list = Object.values(state.records).filter((r) => r.person === state.person && hasData(r))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  if (!list.length) return `<p class="muted center">還沒有紀錄，點月曆上的日期開始記錄。</p>`;
  return `<h3 class="sec">最近訓練</h3><div class="recent">` + list.map((r) => `
    <a class="rc d${r.day}" href="#/log/${r.date}">
      <span class="rc-tag">D${r.day}</span>
      <span class="rc-main"><b>${fmtDate(r.date)}</b><small>${PROGRAM[r.day]?.title || ""}</small></span>
      <span class="rc-vol">${fmtKg(volume(r))}<small>kg</small></span>
    </a>`).join("") + `</div>`;
}

// ===== 記錄頁 =====
function viewLog(date) {
  setTab("log");
  date = date || today();
  const person = state.person;
  const rec = recOf(person, date);
  const wk = weekOf(date);
  const head = `
  <section class="log-head">
    <div class="date-nav">
      <a class="ghost sq" href="#/log/${shift(date, -1)}">‹</a>
      <label class="date-pick"><b>${fmtDate(date)}</b><input type="date" value="${date}" id="dp"></label>
      <a class="ghost sq" href="#/log/${shift(date, 1)}">›</a>
    </div>
    <div class="meta">
      <span class="who" style="--pc:${PEOPLE[person].color}">${PEOPLE[person].name}</span>
      ${WEEK_NOTES[wk] ? `<span class="pill hot">${WEEK_NOTES[wk]}</span>` : ""}
    </div>
  </section>`;

  if (!rec) {
    $("#app").innerHTML = head + `
    <h3 class="sec">今天練哪一天的課表？</h3>
    <div class="pick">
      ${Object.entries(PROGRAM).map(([d, p]) => `
      <button class="pick-card d${d}" data-day="${d}">
        <span class="pk-n">DAY ${d}</span>
        <span class="pk-t">${p.title}</span>
        <span class="pk-l">${p.items.map((i) => i.name).join("・")}</span>
      </button>`).join("")}
    </div>`;
    bindDate();
    $("#app").querySelectorAll("[data-day]").forEach((b) => b.onclick = () => {
      const r = newRecord(person, date, +b.dataset.day);
      queueSave(r); viewLog(date);
    });
    return;
  }

  const fixed = rec.exercises.map(normEx).some(Boolean);
  $("#app").innerHTML = head + `
  <div class="day-bar d${rec.day}">
    <span><b>DAY ${rec.day}</b>${PROGRAM[rec.day]?.title || ""}</span>
    <span class="tv">總容量 <b id="tv">${fmtKg(volume(rec))}</b> kg</span>
  </div>
  <div id="exs">${rec.exercises.map((e, i) => exCard(rec, e, i)).join("")}</div>
  <div class="add-ex">
    <select id="pickEx" aria-label="新增動作">${exOptions()}</select>
    <div class="add-custom" hidden>
      <input id="newEx" placeholder="輸入動作名稱">
      <button class="btn" id="addEx">新增</button>
    </div>
  </div>
  <div class="log-foot">
    <a class="btn" href="#/">完成，回月曆</a>
    <button class="ghost danger" id="del">刪除這天紀錄</button>
  </div>`;
  bindDate();
  bindLog(rec);
  if (fixed) queueSave(rec);
}

function exCard(rec, e, i) {
  const item = findItem(rec.day, e.name) || {};
  const last = lastFor(rec.person, e.name, rec.date);
  const unit = e.type === "time" ? "秒" : "次";
  const target = item.sets ? `${e.type === "time" ? fmtTime(item.reps) : item.reps + "下"} × ${item.sets}組` : "";
  return `
  <article class="ex" data-i="${i}">
    <header>
      <div><h4>${esc(e.name)}</h4>${item.note ? `<small>${esc(item.note)}</small>` : ""}</div>
      <div class="ex-r">
        ${e.type === "bw" ? `<span class="pill">自重 ${PEOPLE[rec.person].bw}kg</span>` : ""}
        ${/啞鈴/.test(e.name) ? `<span class="pill">單手</span>` : ""}
        <span class="target">${target}</span>
        <button class="ex-del" data-del aria-label="刪除動作">✕</button>
      </div>
    </header>
    <div class="sets">
      <div class="row hd"><span>組</span><span>上次</span><span>${e.type === "time" ? "分" : "公斤"}</span><span>${e.type === "time" ? "秒" : unit}</span><span>✓</span></div>
      ${e.sets.map((s, j) => {
        const ls = last?.ex.sets[j];
        const prev = ls && num(ls.reps) ? (e.type === "time" ? fmtTime(ls.reps) : `${fmtKg(+ls.kg || 0)}kg×${ls.reps}下`) : "—";
        return `<div class="row ${s.done ? "done" : ""}" data-j="${j}">
          <span class="sn">${j + 1}</span>
          <span class="prev" data-fill="${j}" title="${last ? "上次 " + last.date : ""}">${prev}</span>
          ${e.type === "time" ? (() => {
            const t = num(s.reps), ph = num(ls?.reps) ?? item.reps ?? 60;
            return `<input inputmode="numeric" data-k="min" value="${t == null ? "" : Math.floor(t / 60)}" placeholder="${Math.floor(ph / 60)}">
          <input inputmode="numeric" data-k="sec" value="${t == null ? "" : t % 60}" placeholder="${ph % 60}">`;
          })() : `<input inputmode="decimal" data-k="kg" value="${s.kg ?? ""}" placeholder="${ls && num(ls.kg) != null ? ls.kg : "kg"}">
          <input inputmode="numeric" data-k="reps" value="${s.reps ?? ""}" placeholder="${item.reps || ""}">`}
          <button class="chk" data-k="done" aria-label="完成">✓</button>
        </div>`;
      }).join("")}
    </div>
    <div class="ex-foot">
      <button class="ghost sm" data-add>＋ 加一組</button>
      ${e.sets.length > 1 ? `<button class="ghost sm" data-rm>－ 刪最後一組</button>` : ""}
      ${last ? `<span class="muted sm">上次：${fmtDate(last.date)}</span>` : ""}
    </div>
  </article>`;
}

function bindLog(rec) {
  const box = $("#exs");
  const update = () => { $("#tv").textContent = fmtKg(volume(rec)); queueSave(rec); };
  box.addEventListener("input", (ev) => {
    const inp = ev.target; if (inp.tagName !== "INPUT") return;
    const i = +inp.closest(".ex").dataset.i, j = +inp.closest(".row").dataset.j;
    if (/min|sec/.test(inp.dataset.k)) rec.exercises[i].sets[j].reps = rowSecs(inp.closest(".row"), false);
    else rec.exercises[i].sets[j][inp.dataset.k] = inp.value === "" ? "" : inp.value;
    update();
  });
  box.addEventListener("change", (ev) => {
    const inp = ev.target; if (inp.tagName !== "INPUT") return;
    const v = num(inp.value);
    const i = +inp.closest(".ex").dataset.i, j = +inp.closest(".row").dataset.j;
    if (/min|sec/.test(inp.dataset.k)) rec.exercises[i].sets[j].reps = rowSecs(inp.closest(".row"), false);
    else rec.exercises[i].sets[j][inp.dataset.k] = v == null ? "" : v;
    update();
  });
  box.addEventListener("click", (ev) => {
    const exEl = ev.target.closest(".ex"); if (!exEl) return;
    const i = +exEl.dataset.i, e = rec.exercises[i];
    if (ev.target.closest(".chk")) {
      const row = ev.target.closest(".row"), j = +row.dataset.j, s = e.sets[j];
      s.done = !s.done;
      // 打勾時若沒填，自動帶入目標/上一組
      if (s.done) {
        // 沒填的欄位帶入畫面上的灰字（上次重量／目標次數）
        if (e.type === "time" && num(s.reps) == null) s.reps = rowSecs(row, true);
        if (e.type !== "time") row.querySelectorAll("input").forEach((inp) => {
          if (num(s[inp.dataset.k]) == null && num(inp.placeholder) != null) s[inp.dataset.k] = num(inp.placeholder);
        });
        const item = findItem(rec.day, e.name) || {};
        const prevSet = e.sets[j - 1];
        if (num(s.reps) == null) s.reps = num(prevSet?.reps) ?? item.reps ?? "";
        if (e.type !== "time" && num(s.kg) == null && prevSet && num(prevSet.kg) != null) s.kg = prevSet.kg;
      }
      rerenderEx(rec, i); update(); return;
    }
    if (ev.target.closest("[data-fill]")) {
      const j = +ev.target.closest("[data-fill]").dataset.fill;
      const last = lastFor(rec.person, e.name, rec.date)?.ex.sets[j];
      if (last) { e.sets[j].kg = last.kg; e.sets[j].reps = last.reps; rerenderEx(rec, i); update(); }
      return;
    }
    if (ev.target.closest("[data-add]")) {
      const ls = e.sets[e.sets.length - 1] || {};
      e.sets.push({ kg: ls.kg ?? "", reps: "", done: false });
      rerenderEx(rec, i); update(); return;
    }
    if (ev.target.closest("[data-rm]")) { e.sets.pop(); rerenderEx(rec, i); update(); }
    if (ev.target.closest("[data-del]")) {
      if (!confirm(`刪除「${e.name}」這個動作？`)) return;
      rec.exercises.splice(i, 1); renderExs(rec); update();
    }
  });
  $("#addEx").onclick = () => {
    addEx($("#newEx").value.trim());
  };
  $("#pickEx").onchange = () => {
    const v = $("#pickEx").value; $("#pickEx").value = "";
    if (v === "__custom") { $(".add-custom").hidden = false; $("#newEx").focus(); return; }
    addEx(v);
  };
  const addEx = (name) => {
    if (!name) return;
    const item = findItem(rec.day, name), time = TIME_RE.test(name);
    const bw = !time && (item?.type === "bw" || /引體|雙槓|伏地挺身/.test(name));
    rec.exercises.push({ name, type: time ? "time" : bw ? "bw" : "w",
      sets: Array.from({ length: item?.sets || (time ? 4 : 3) }, () => ({ kg: bw ? PEOPLE[rec.person].bw : "", reps: "", done: false })) });
    $("#newEx").value = ""; $(".add-custom").hidden = true; renderExs(rec); update();
    $(`#exs .ex[data-i="${rec.exercises.length - 1}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  $("#del").onclick = async () => {
    if (!confirm(`確定刪除 ${PEOPLE[rec.person].name} ${fmtDate(rec.date)} 的紀錄？`)) return;
    await removeRec(rec.id); viewLog(rec.date);
  };
}
function renderExs(rec) { if (rec.exercises.map(normEx).some(Boolean)) queueSave(rec); $("#exs").innerHTML = rec.exercises.map((e, i) => exCard(rec, e, i)).join(""); }
function exOptions() {
  const prog = new Set(), groups = Object.entries(PROGRAM).map(([d, p]) => {
    p.items.forEach((i) => prog.add(i.name));
    return `<optgroup label="第${d}天">${p.items.map((i) => `<option value="${esc(i.name)}">${esc(i.name)}</option>`).join("")}</optgroup>`;
  });
  const extra = allExNames().filter((n) => !prog.has(n));
  return `<option value="" selected>＋ 新增動作（點這裡選）</option>${groups.join("")}`
    + (extra.length ? `<optgroup label="之前加過的">${extra.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join("")}</optgroup>` : "")
    + `<option value="__custom">其他（自己輸入）…</option>`;
}
function allExNames() {
  const set = new Set(Object.values(PROGRAM).flatMap((p) => p.items.map((i) => i.name)));
  for (const r of Object.values(state.records)) for (const e of r.exercises || []) set.add(e.name);
  return [...set];
}
function rerenderEx(rec, i) {
  const old = $(`#exs .ex[data-i="${i}"]`);
  const tmp = document.createElement("div"); tmp.innerHTML = exCard(rec, rec.exercises[i], i);
  old.replaceWith(tmp.firstElementChild);
}
function bindDate() {
  const dp = $("#dp"); if (dp) dp.onchange = () => dp.value && (location.hash = `#/${location.hash.includes("coach") ? "coach" : "log"}/${dp.value}`);
}
function shift(date, n) { const d = parse(date); d.setDate(d.getDate() + n); return ymd(d); }

// ===== 教練並排 =====
function viewCoach(date) {
  setTab("coach");
  const dates = [...new Set(Object.values(state.records).filter(hasData).map((r) => r.date))].sort();
  date = date || today();
  const idx = dates.indexOf(date);
  const prevD = shift(date, -1), nextD = shift(date, 1);
  const wk = weekOf(date);

  const col = (pk) => {
    const p = PEOPLE[pk], r = recOf(pk, date);
    if (!hasData(r)) return `<div class="cc empty-c" style="--pc:${p.color}"><h3><span class="dot"></span>${p.name}</h3><p class="muted">這天沒有紀錄</p></div>`;
    return `<div class="cc" style="--pc:${p.color}">
      <h3><span class="dot"></span>${p.name}<small>${p.bw}kg</small></h3>
      <div class="cc-sum"><span class="tag d${r.day}">DAY ${r.day}</span><span>${fmtKg(volume(r))} kg</span></div>
      ${r.exercises.map((e) => {
        const sets = e.sets.filter((s) => num(s.reps) != null);
        const v = e.type === "time" ? 0 : sets.reduce((a, s) => a + (+s.kg || 0) * s.reps, 0);
        return `<div class="cx">
          <div class="cx-h"><b>${esc(e.name)}${/啞鈴/.test(e.name) ? `<small>（單手）</small>` : ""}</b>${v ? `<small>${fmtKg(v)}kg</small>` : ""}</div>
          <div class="chips">${sets.length ? sets.map((s) => `<span class="chip">${e.type === "time" ? fmtTime(s.reps) : `${fmtKg(+s.kg || 0)}<i>kg ×</i>${s.reps}<i>下</i>`}</span>`).join("") : `<span class="muted sm">未做</span>`}</div>
        </div>`;
      }).join("")}
    </div>`;
  };

  $("#app").innerHTML = `
  <section class="log-head">
    <div class="date-nav">
      ${prevD ? `<a class="ghost sq" href="#/coach/${prevD}" title="前一天">‹</a>` : `<span class="ghost sq off">‹</span>`}
      <label class="date-pick"><b>${fmtDate(date)}</b><input type="date" value="${date}" id="dp"></label>
      ${nextD ? `<a class="ghost sq" href="#/coach/${nextD}" title="後一天">›</a>` : `<span class="ghost sq off">›</span>`}
    </div>
    <div class="meta">
      ${date !== today() ? `<a class="pill hot" href="#/coach/${today()}">回到今天</a>` : `<span class="pill">今天</span>`}
      <span class="pill">教練檢視</span>
      ${WEEK_NOTES[wk] ? `<span class="pill hot">${WEEK_NOTES[wk]}</span>` : ""}
    </div>
  </section>
  <div class="coach">${col("zhaopeng")}${col("yingqiao")}</div>
  ${dates.length ? `<h3 class="sec">所有訓練日</h3><div class="dchips">${dates.slice().reverse().map((d) => `<a class="dchip ${d === date ? "on" : ""}" href="#/coach/${d}">${fmtDate(d)}${["zhaopeng", "yingqiao"].filter((p) => hasData(recOf(p, d))).map((p) => `<i style="background:${PEOPLE[p].color}"></i>`).join("")}</a>`).join("")}</div>` : ""}`;
  bindDate();
}

// ===== 課表 =====
function viewPlan() {
  setTab("plan");
  $("#app").innerHTML = `<section class="hero"><div><p class="eyebrow">兩人共用</p><h1>課表</h1></div></section>
  <div class="plan">${Object.entries(PROGRAM).map(([d, p]) => `
    <div class="pc d${d}"><div class="pc-h"><span>DAY ${d}</span><b>${p.title}</b></div>
    <ol>${p.items.map((i) => `<li><span>${i.name}${i.note ? `<small>（${i.note}）</small>` : ""}</span><em>${i.type === "time" ? "1min" : i.reps + "下"} × ${i.sets}組</em></li>`).join("")}</ol></div>`).join("")}
  </div>
  <p class="muted center sm">引體向上預設自身體重</p>`;
}

// ===== 路由 =====
function route() {
  const [, page, arg] = (location.hash || "#/").split("/");
  window.scrollTo(0, 0);
  if (page === "log") viewLog(arg);
  else if (page === "coach") viewCoach(arg);
  else if (page === "plan") viewPlan();
  else viewCalendar();
}
window.addEventListener("hashchange", route);
document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState === "visible" && CLOUD && !pending.size && !document.activeElement?.matches("input")) { await loadAll(); route(); }
});

// ===== 下拉重新整理 =====
async function flushPending() {
  for (const id of [...pending]) { clearTimeout(timers[id]); await persist(state.records[id]); }
}
const ptr = document.createElement("div");
ptr.className = "ptr";
ptr.innerHTML = `<div class="ptr-in"><svg class="ptr-ic" viewBox="0 0 24 24"><circle class="ptr-bg" cx="12" cy="12" r="9"/><circle class="ptr-arc" cx="12" cy="12" r="9"/><path class="ptr-ok" d="M7.5 12.5l3 3 6-6.5"/></svg><span class="ptr-tx"></span></div>`;
document.body.prepend(ptr);
const ptrArc = ptr.querySelector(".ptr-arc"), ptrIc = ptr.querySelector(".ptr-ic"), ptrTx = ptr.querySelector(".ptr-tx");
const ARC = 56.55, PULL = 110;
let ptrY = null, ptrD = 0, ptrBusy = false;
const ptrSet = (h, cls, text) => { ptr.style.height = h + "px"; ptr.className = "ptr " + cls; ptrTx.textContent = text; };
window.addEventListener("touchstart", (e) => {
  ptrY = window.scrollY <= 0 && !ptrBusy ? e.touches[0].clientY : null; ptrD = 0;
}, { passive: true });
window.addEventListener("touchmove", (e) => {
  if (ptrY == null) return;
  if (window.scrollY > 0) { ptrY = null; ptrSet(0, "", ""); return; }
  ptrD = Math.max(0, e.touches[0].clientY - ptrY);
  const p = Math.min(ptrD / PULL, 1);
  ptrArc.style.strokeDashoffset = ARC * (1 - p);
  ptrIc.style.transform = `rotate(${ptrD * 2}deg) scale(${0.6 + p * 0.4})`;
  ptrSet(Math.min(ptrD * 0.5, 64), "pull" + (p >= 1 ? " ready" : ""), p >= 1 ? "放開重新整理" : "下拉重新整理");
}, { passive: true });
window.addEventListener("touchend", async () => {
  if (ptrY == null) return;
  const go = ptrD >= PULL; ptrY = null;
  if (!go) { ptrSet(0, "", ""); return; }
  ptrBusy = true;
  ptrIc.style.transform = ""; ptrArc.style.strokeDashoffset = "";
  ptrSet(52, "spin", "同步中…");
  document.activeElement?.blur?.();
  await flushPending();
  await Promise.all([loadAll(), new Promise((r) => setTimeout(r, 600))]);
  route();
  ptrSet(52, "done", "已更新");
  await new Promise((r) => setTimeout(r, 700));
  ptrSet(0, "done", "已更新");
  setTimeout(() => { ptrBusy = false; }, 250);
});

renderPeople();
await loadAll();
route();
