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
// 灰字重量：當天前面組已填的重量優先，沒有才用上次同一組
const kgPh = (e, j, ls) => {
  for (let k = j - 1; k >= 0; k--) if (num(e.sets[k].kg) != null) return e.sets[k].kg;
  return ls && num(ls.kg) != null ? ls.kg : "kg";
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
    if (e.type === "time" || e.type === "bw") continue; // 自重動作不算容量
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
      const local = state.records;
      state.records = {};
      for (const row of rows) if (!deleted.has(row.id)) state.records[row.id] = row;
      // 手機裡還沒上傳的保留下來（不被雲端蓋掉），接著補傳
      for (const id of dirty) if (local[id]) state.records[id] = local[id];
      saveLocal();
      if (dirty.size || deleted.size) syncDirty(); else setSync("已同步", "ok");
    } catch (e) {
      setSync("離線中，先用手機資料", "warn"); scheduleRetry();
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
// 還沒成功上傳的紀錄／刪除，存在手機裡，有網路就自動重傳，不會被雲端資料蓋掉
const DIRTY_KEY = "fitlog.dirty.v1", DEL_KEY = "fitlog.deleted.v1";
const loadSet = (k) => { try { return new Set(JSON.parse(localStorage.getItem(k)) || []); } catch { return new Set(); } };
const dirty = loadSet(DIRTY_KEY), deleted = loadSet(DEL_KEY);
const saveSets = () => { localStorage.setItem(DIRTY_KEY, JSON.stringify([...dirty])); localStorage.setItem(DEL_KEY, JSON.stringify([...deleted])); };
let retryTimer = null;
function scheduleRetry() { if (!retryTimer && (dirty.size || deleted.size)) retryTimer = setTimeout(() => { retryTimer = null; syncDirty(); }, 20000); }
async function syncDirty() {
  if (!CLOUD) return;
  for (const id of [...deleted]) await pushDelete(id);
  for (const id of [...dirty]) { if (pending.has(id)) continue; const r = state.records[id]; if (r) await persist(r); else { dirty.delete(id); saveSets(); } }
  scheduleRetry();
}
window.addEventListener("online", () => syncDirty());
function queueSave(rec) {
  rec.updated_at = new Date().toISOString();
  state.records[rec.id] = rec;
  saveLocal();
  setSync("儲存中…");
  clearTimeout(timers[rec.id]);
  pending.add(rec.id); dirty.add(rec.id); deleted.delete(rec.id); saveSets();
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
    if (state.records[rec.id]?.updated_at === rec.updated_at) { dirty.delete(rec.id); saveSets(); }
    setSync(dirty.size ? `還有 ${dirty.size} 筆待上傳` : "已同步", dirty.size ? "" : "ok");
  } catch { setSync("沒網路，已存手機，稍後自動上傳", "warn"); scheduleRetry(); }
}
async function pushDelete(id) {
  try {
    const r = await fetch(api(`?id=eq.${encodeURIComponent(id)}`), { method: "DELETE", headers: headers() });
    if (!r.ok) throw new Error(r.status);
    deleted.delete(id); saveSets(); return true;
  } catch { scheduleRetry(); return false; }
}
async function removeRec(id) {
  delete state.records[id];
  clearTimeout(timers[id]); pending.delete(id); dirty.delete(id);
  deleted.add(id); saveSets(); saveLocal();
  if (CLOUD) setSync((await pushDelete(id)) ? "已同步" : "沒網路，有網路會自動刪除", deleted.has(id) ? "warn" : "ok");
}

let syncTimer;
function setSync(text, cls = "") {
  const el = $("#sync");
  el.textContent = (CLOUD ? "☁︎ " : "") + text;
  el.className = "sync show " + cls;
  clearTimeout(syncTimer);
  if (cls === "ok" || cls === "warn") syncTimer = setTimeout(() => (el.className = "sync " + cls), cls === "ok" ? 1600 : 3500);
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
function viewLog(date, changeDay = false) {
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

  if (!rec || changeDay) {
    $("#app").innerHTML = head + `
    <h3 class="sec">${rec ? `要換成哪一天的課表？<small>已經記錄的動作會保留</small>` : "今天練哪一天的課表？"}</h3>
    <div class="pick">
      ${Object.entries(PROGRAM).map(([d, p]) => `
      <button class="pick-card d${d}" data-day="${d}">
        <span class="pk-n">DAY ${d}</span>
        <span class="pk-t">${p.title}</span>
        <span class="pk-l">${p.items.map((i) => i.name).join("・")}</span>
      </button>`).join("")}
    </div>${rec ? `<p class="center"><button class="ghost" id="cancelChg">取消，不換</button></p>` : ""}`;
    bindDate();
    $("#app").querySelectorAll("[data-day]").forEach((b) => b.onclick = () => {
      const r = newRecord(person, date, +b.dataset.day);
      if (rec) {
        // 換課表：新課表的動作若原本已有紀錄就沿用，原本有紀錄但新課表沒有的動作接在後面
        const used = (e) => e.sets.some((x) => num(x.reps) != null || x.done);
        const keep = rec.exercises.filter(used);
        r.exercises = r.exercises.map((e) => keep.find((k) => k.name === e.name) || e);
        r.exercises.push(...keep.filter((k) => !r.exercises.includes(k)));
      }
      queueSave(r); viewLog(date);
    });
    if (rec) $("#cancelChg").onclick = () => viewLog(date);
    return;
  }

  const fixed = rec.exercises.map(normEx).some(Boolean);
  $("#app").innerHTML = head + `
  <div class="day-bar d${rec.day}">
    <span class="day-act"><span><b>DAY ${rec.day}</b>${PROGRAM[rec.day]?.title || ""}</span><button class="chg" id="chgDay">換課表</button></span>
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
  $("#chgDay").onclick = () => viewLog(date, true);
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
        const prev = ls && num(ls.reps) ? (e.type === "time" ? fmtTime(ls.reps) : `${fmtKg(+ls.kg || 0)}kg×${ls.reps}`) : "—";
        return `<div class="row ${s.done ? "done" : ""}" data-j="${j}">
          <span class="sn">${j + 1}</span>
          <span class="prev" data-fill="${j}" title="${last ? "上次 " + last.date : ""}">${prev}</span>
          ${e.type === "time" ? (() => {
            const t = num(s.reps), ph = num(ls?.reps) ?? item.reps ?? 60;
            return `<input inputmode="numeric" data-k="min" value="${t == null ? "" : Math.floor(t / 60)}" placeholder="${Math.floor(ph / 60)}">
          <input inputmode="numeric" data-k="sec" value="${t == null ? "" : t % 60}" placeholder="${ph % 60}">`;
          })() : `<input inputmode="decimal" data-k="kg" value="${s.kg ?? ""}" placeholder="${kgPh(e, j, ls)}">
          <input inputmode="numeric" data-k="reps" value="${s.reps ?? ""}" placeholder="${item.reps || ""}">`}
          <button class="chk" data-k="done" aria-label="完成">✓</button>
        </div>`;
      }).join("")}
    </div>
    ${e.type === "time" ? `<button class="timer-go" data-timer>⏱ 開始計時${e.sets.some((s) => !s.done) ? `（第 ${e.sets.findIndex((s) => !s.done) + 1} 組）` : ""}</button>` : ""}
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
    if (inp.dataset.k === "kg") refreshKgPh(rec, i);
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
    if (ev.target.closest("[data-timer]")) { openTimer(rec, i); return; }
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
function refreshKgPh(rec, i) {
  const e = rec.exercises[i], last = lastFor(rec.person, e.name, rec.date);
  document.querySelectorAll(`#exs .ex[data-i="${i}"] .row[data-j]`).forEach((row) => {
    const j = +row.dataset.j, k = row.querySelector('[data-k="kg"]');
    if (k) k.placeholder = kgPh(e, j, last?.ex.sets[j]);
  });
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
        const v = e.type === "time" || e.type === "bw" ? 0 : sets.reduce((a, s) => a + (+s.kg || 0) * s.reps, 0);
        // 連續相同重量／次數的組合併顯示
        const groups = [];
        for (const s of sets) { const g = groups.at(-1); if (g && +g.s.kg === +s.kg && +g.s.reps === +s.reps) g.n++; else groups.push({ s, n: 1 }); }
        return `<div class="cx">
          <div class="cx-h"><b>${esc(e.name)}${/啞鈴/.test(e.name) ? `<small>（單手）</small>` : ""}</b>${v ? `<small>${fmtKg(v)}kg</small>` : ""}</div>
          <div class="chips">${sets.length ? groups.map(({ s, n }) => `<span class="chip">${e.type === "time" ? fmtTime(s.reps) : `${fmtKg(+s.kg || 0)}<i>kg ×</i>${s.reps}<i>下</i>`}${n > 1 ? `<i>×</i>${n}<i>組</i>` : ""}</span>`).join("") : `<span class="muted sm">未做</span>`}</div>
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

// ===== 統計 =====
const SC = { zhaopeng: "#1272B8", yingqiao: "#E0567E" }; // 圖表用色（已檢查色盲可分辨）
const METRICS = {
  w: [["top", "最大重量", "kg"], ["e1rm", "估計 1RM", "kg"], ["vol", "單次容量", "kg"]],
  bw: [["maxReps", "單組最多", "下"], ["totReps", "總次數", "下"]],
  time: [["maxReps", "最長一組", "秒"], ["totReps", "總時間", "秒"]],
};
const RANGES = [["all", "全部"], ["12w", "近 12 週"], ["4w", "近 4 週"]];
const st = { range: localStorage.getItem("fitlog.sr") || "all", cmp: localStorage.getItem("fitlog.sc") === "1", metric: {} };
const rangeFrom = () => (st.range === "4w" ? shift(today(), -27) : st.range === "12w" ? shift(today(), -83) : "");
const weekStart = (d) => shift(d, -((parse(d).getDay() + 6) % 7));
const mdOf = (d) => { const x = parse(d); return `${x.getMonth() + 1}/${x.getDate()}`; };
const fmtSec = (v) => `${Math.floor(v / 60)}:${pad(Math.round(v % 60))}`;
const fmtM = (v, u) => (u === "秒" ? fmtTime(Math.round(v)) : `${fmtKg(v)}${u}`);
const fmtAxis = (v, u) => (u === "秒" ? fmtSec(v) : fmtKg(v));
const statPeople = () => (st.cmp ? ["zhaopeng", "yingqiao"] : [state.person]);
const exKind = (name, e) => (TIME_RE.test(name) ? "time" : e?.type === "bw" || findItem(0, name)?.type === "bw" ? "bw" : "w");

function sessionsOf(person, name, from = "") {
  const out = [];
  for (const r of Object.values(state.records)) {
    if (r.person !== person || r.date < from) continue;
    const e = (r.exercises || []).find((x) => x.name === name); if (!e) continue;
    const sets = e.sets.filter((s) => num(s.reps) > 0); if (!sets.length) continue;
    const kg = (s) => +s.kg || 0;
    out.push({ date: r.date, kind: exKind(name, e), sets,
      top: Math.max(...sets.map(kg)),
      e1rm: Math.max(...sets.map((s) => kg(s) * (1 + s.reps / 30))),
      vol: sets.reduce((a, s) => a + kg(s) * s.reps, 0),
      maxReps: Math.max(...sets.map((s) => +s.reps)),
      totReps: sets.reduce((a, s) => a + +s.reps, 0) });
  }
  out.sort((a, b) => a.date.localeCompare(b.date));
  // 破紀錄：跟「所有更早的紀錄」比（不受區間篩選影響）
  const before = from ? sessionsOf(person, name).filter((s) => s.date < from) : [];
  let best = Math.max(-1, ...before.map((s) => s[METRICS[s.kind][0][0]]));
  for (const s of out) { const v = s[METRICS[s.kind][0][0]]; s.pr = best >= 0 && v > best; if (v > best) best = v; }
  return out;
}
function exNamesWithData() {
  const order = [...new Set(Object.values(PROGRAM).flatMap((p) => p.items.map((i) => i.name)))];
  const has = new Set();
  for (const r of Object.values(state.records)) if (statPeople().includes(r.person))
    for (const e of r.exercises || []) if (e.sets.some((s) => num(s.reps) > 0)) has.add(e.name);
  return [...order.filter((n) => has.has(n)), ...[...has].filter((n) => !order.includes(n))];
}

function ticks(lo, hi, n = 4) {
  if (lo === hi) { lo = lo - Math.max(1, Math.abs(lo) * 0.1); hi = hi + Math.max(1, Math.abs(hi) * 0.1); }
  const raw = (hi - lo) / n, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw);
  const out = []; for (let v = Math.floor(lo / step) * step; v <= Math.ceil(hi / step) * step + step / 2; v += step) out.push(+v.toFixed(6));
  return out;
}
const CH = {}; let chN = 0;
// 折線圖（時間軸）。series: [{label, color, pts:[{d, v}]}]
function lineChart(series, unit) {
  const all = series.flatMap((s) => s.pts);
  if (!all.length) return `<p class="muted sm">這段期間沒有資料</p>`;
  const W = Math.max(300, Math.min(1060, ($("#app").clientWidth || 360))), H = 230, L = 46, R = 54, T = 18, B = 30;
  const ds = [...new Set(all.map((p) => p.d))].sort();
  const t0 = +parse(ds[0]), t1 = +parse(ds.at(-1));
  const X = (d) => (t1 === t0 ? (L + W - R) / 2 : L + ((+parse(d) - t0) / (t1 - t0)) * (W - L - R));
  const vs = all.map((p) => p.v), ty = ticks(Math.min(...vs), Math.max(...vs));
  const y0 = ty[0], y1 = ty.at(-1), Y = (v) => T + (1 - (v - y0) / (y1 - y0 || 1)) * (H - T - B);
  const step = Math.max(1, Math.ceil(ds.length / Math.floor((W - L - R) / 56)));
  const xl = ds.filter((_, i) => i % step === 0 || i === ds.length - 1).filter((d, i, a) => i === a.length - 1 || X(a.at(-1)) - X(d) > 40 || d === a.at(-1));
  let g = ty.map((v) => `<line class="gl" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="yl" x="${L - 8}" y="${Y(v) + 4}">${fmtAxis(v, unit)}</text>`).join("");
  g += xl.map((d) => `<text class="xl" x="${X(d)}" y="${H - 8}">${mdOf(d)}</text>`).join("");
  // 末端數值標籤，兩條太近就錯開
  const ends = series.filter((s) => s.pts.length).map((s) => ({ s, y: Y(s.pts.at(-1).v) }));
  if (ends.length === 2 && Math.abs(ends[0].y - ends[1].y) < 16) { const [a, b] = ends[0].y <= ends[1].y ? ends : [ends[1], ends[0]]; const m = (a.y + b.y) / 2; a.y = m - 8; b.y = m + 8; }
  for (const s of series) {
    if (!s.pts.length) continue;
    const pth = s.pts.map((p, i) => `${i ? "L" : "M"}${X(p.d).toFixed(1)},${Y(p.v).toFixed(1)}`).join("");
    g += `<path class="ln" d="${pth}" stroke="${s.color}"/>`;
    g += s.pts.map((p) => `<circle class="pt${p.pr ? " pr" : ""}" cx="${X(p.d)}" cy="${Y(p.v)}" r="${p.pr ? 5 : 4}" fill="${s.color}"/>`).join("");
    const e = ends.find((x) => x.s === s);
    g += `<text class="el" x="${X(s.pts.at(-1).d) + 9}" y="${e.y + 4}">${fmtAxis(s.pts.at(-1).v, unit)}</text>`;
  }
  const id = "ch" + ++chN;
  CH[id] = { W, T, B, H, cols: ds.map((d) => ({ x: X(d), title: fmtDate(d),
    rows: series.map((s) => { const p = s.pts.find((q) => q.d === d); return p ? { color: s.color, label: s.label, value: fmtM(p.v, unit) + (p.pr ? "　PR" : "") } : null; }).filter(Boolean) })) };
  return chartBox(id, W, H, g);
}
// 每週總容量長條圖
function barChart(weeks, series) {
  const vals = series.flatMap((s) => s.vals);
  if (!weeks.length || !vals.some((v) => v > 0)) return `<p class="muted sm">這段期間沒有資料</p>`;
  const W = Math.max(300, Math.min(1060, ($("#app").clientWidth || 360))), H = 210, L = 46, R = 10, T = 14, B = 30;
  const ty = ticks(0, Math.max(...vals)), y1 = ty.at(-1), Y = (v) => T + (1 - v / y1) * (H - T - B);
  const cw = (W - L - R) / weeks.length, n = series.length, gap = 2;
  const bw = Math.max(3, Math.min(28, (cw * 0.7 - gap * (n - 1)) / n));
  let g = ty.map((v) => `<line class="gl" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="yl" x="${L - 8}" y="${Y(v) + 4}">${v >= 1000 ? fmtKg(v / 1000) + "k" : fmtKg(v)}</text>`).join("");
  const step = Math.max(1, Math.ceil(weeks.length / Math.floor((W - L - R) / 48)));
  weeks.forEach((w, i) => {
    const cx = L + cw * (i + 0.5), x0 = cx - (bw * n + gap * (n - 1)) / 2;
    series.forEach((s, k) => {
      const v = s.vals[i]; if (!v) return;
      const x = x0 + k * (bw + gap), y = Y(v), h = Y(0) - y, r = Math.min(4, bw / 2, h);
      g += `<path class="bar" data-x="${cx}" fill="${s.color}" d="M${x},${Y(0)}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${Y(0)}Z"/>`;
    });
    if (i % step === 0) g += `<text class="xl" x="${cx}" y="${H - 8}">${mdOf(w)}</text>`;
  });
  g += `<line class="base" x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}"/>`;
  const id = "ch" + ++chN;
  CH[id] = { W, T, B, H, band: cw, cols: weeks.map((w, i) => ({ x: L + cw * (i + 0.5), title: `${mdOf(w)}–${mdOf(shift(w, 6))} 那週`,
    rows: series.map((s) => ({ color: s.color, label: s.label, value: `${fmtKg(s.vals[i])} kg` })) })) };
  return chartBox(id, W, H, g);
}
function chartBox(id, W, H, g) {
  return `<div class="chart" data-ch="${id}"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${g}<line class="xh" y1="0" y2="0"/></svg><div class="tip" hidden></div></div>`;
}
function bindCharts() {
  document.querySelectorAll(".chart").forEach((el) => {
    const c = CH[el.dataset.ch], svg = el.querySelector("svg"), xh = el.querySelector(".xh"), tip = el.querySelector(".tip");
    const show = (ev) => {
      const r = svg.getBoundingClientRect(), x = ((ev.clientX - r.left) / r.width) * c.W;
      let best = c.cols[0]; for (const col of c.cols) if (Math.abs(col.x - x) < Math.abs(best.x - x)) best = col;
      xh.setAttribute("x1", best.x); xh.setAttribute("x2", best.x); xh.setAttribute("y1", c.T); xh.setAttribute("y2", c.H - c.B);
      if (!c.band) xh.classList.add("on");
      el.querySelectorAll(".bar").forEach((b) => b.classList.toggle("hi", Math.abs(+b.dataset.x - best.x) < 1));
      tip.replaceChildren();
      const h = document.createElement("b"); h.textContent = best.title; tip.append(h);
      for (const row of best.rows) {
        const d = document.createElement("div"), k = document.createElement("i"), v = document.createElement("strong"), l = document.createElement("span");
        k.style.background = row.color; v.textContent = row.value; l.textContent = row.label; d.append(k, v, l); tip.append(d);
      }
      tip.hidden = false;
      const px = (best.x / c.W) * r.width, tw = tip.offsetWidth;
      tip.style.left = Math.max(0, Math.min(r.width - tw, px + (px > r.width / 2 ? -tw - 12 : 12))) + "px";
    };
    svg.addEventListener("pointermove", show); svg.addEventListener("pointerdown", show);
    svg.addEventListener("pointerleave", (ev) => { if (ev.pointerType === "mouse") { tip.hidden = true; xh.classList.remove("on"); } });
  });
}
const legend = () => (st.cmp ? `<div class="legend">${statPeople().map((p) => `<span><i style="background:${SC[p]}"></i>${PEOPLE[p].name}</span>`).join("")}</div>` : "");
const spark = (vals, color) => {
  if (vals.length < 2) return `<svg class="spark" viewBox="0 0 80 26"></svg>`;
  const lo = Math.min(...vals), hi = Math.max(...vals), X = (i) => 3 + (i / (vals.length - 1)) * 74, Y = (v) => 22 - ((v - lo) / (hi - lo || 1)) * 18;
  return `<svg class="spark" viewBox="0 0 80 26"><path d="${vals.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join("")}" stroke="${color}"/><circle cx="${X(vals.length - 1)}" cy="${Y(vals.at(-1))}" r="3" fill="${color}"/></svg>`;
};
const delta = (a, b, u) => {
  const d = b - a; if (!a || Math.abs(d) < 1e-9) return `<span class="dl">持平</span>`;
  return `<span class="dl ${d > 0 ? "up" : "dn"}">${d > 0 ? "▲" : "▼"} ${u === "秒" ? fmtTime(Math.abs(d)) : fmtKg(Math.abs(d)) + u}<small>${d > 0 ? "+" : "−"}${Math.round(Math.abs(d) / a * 100)}%</small></span>`;
};
function statFilters(extra = "") {
  return `<div class="sfilters">
    <div class="seg">${RANGES.map(([k, t]) => `<button data-range="${k}" class="${st.range === k ? "on" : ""}">${t}</button>`).join("")}</div>
    <button class="seg-tg ${st.cmp ? "on" : ""}" data-cmp>兩人比較</button>${extra}</div>`;
}
function bindFilters(re) {
  document.querySelectorAll("[data-range]").forEach((b) => b.onclick = () => { st.range = b.dataset.range; localStorage.setItem("fitlog.sr", st.range); re(); });
  const c = $("[data-cmp]"); if (c) c.onclick = () => { st.cmp = !st.cmp; localStorage.setItem("fitlog.sc", st.cmp ? "1" : "0"); re(); };
}

function viewStats() {
  setTab("stats");
  const from = rangeFrom(), ps = statPeople(), t = today();
  const recs = (p) => Object.values(state.records).filter((r) => r.person === p && r.date >= from && hasData(r));
  // 週容量
  const allDates = ps.flatMap((p) => recs(p).map((r) => r.date)).sort();
  const weeks = []; if (allDates.length) for (let w = weekStart(from || allDates[0]); w <= weekStart(t); w = shift(w, 7)) weeks.push(w);
  const wser = ps.map((p) => ({ label: PEOPLE[p].name, color: SC[p], vals: weeks.map((w) => recs(p).filter((r) => r.date >= w && r.date <= shift(w, 6)).reduce((a, r) => a + volume(r), 0)) }));
  const tiles = ps.map((p) => {
    const rs = recs(p), tw = weekStart(t);
    const thisW = rs.filter((r) => r.date >= tw).reduce((a, r) => a + volume(r), 0);
    const lastW = rs.filter((r) => r.date >= shift(tw, -7) && r.date < tw).reduce((a, r) => a + volume(r), 0);
    const prs = exNamesWithData().reduce((a, n) => a + sessionsOf(p, n, from).filter((s) => s.pr).length, 0);
    return `<div class="tiles">${st.cmp ? `<p class="tl-who"><i style="background:${SC[p]}"></i>${PEOPLE[p].name}</p>` : ""}
      <div><span>訓練天數</span><b>${rs.length}<small>天</small></b></div>
      <div><span>總容量</span><b>${fmtKg(rs.reduce((a, r) => a + volume(r), 0))}<small>kg</small></b></div>
      <div><span>本週容量</span><b>${fmtKg(thisW)}<small>kg</small></b><em>上週 ${fmtKg(lastW)} kg</em></div>
      <div><span>破紀錄</span><b>${prs}<small>次</small></b></div></div>`;
  }).join("");
  const names = exNamesWithData();
  const list = names.map((n) => {
    const rows = ps.map((p) => {
      const ss = sessionsOf(p, n, from); if (!ss.length) return "";
      const [k, , u] = METRICS[ss[0].kind][0], a = ss[0][k], b = ss.at(-1)[k], best = Math.max(...ss.map((s) => s[k]));
      return `<div class="sx-row">${st.cmp ? `<i class="pdot" style="background:${SC[p]}"></i>` : ""}
        <span class="sx-now"><b>${fmtM(b, u)}</b><small>最佳 ${fmtM(best, u)}・${ss.length} 次</small></span>
        ${delta(a, b, u)}${spark(ss.map((s) => s[k]), SC[p])}</div>`;
    }).join("");
    if (!rows) return "";
    const kind = exKind(n);
    return `<a class="sx" href="#/stats/${encodeURIComponent(n)}"><div class="sx-h"><b>${esc(n)}</b><small>${METRICS[kind][0][1]}</small><span class="go">›</span></div>${rows}</a>`;
  }).join("");
  $("#app").innerHTML = `<section class="hero"><div><p class="eyebrow">${st.cmp ? "炤朋 vs 映橋" : PEOPLE[state.person].name}</p><h1>統計</h1></div></section>
  ${statFilters()}
  ${tiles}
  <h3 class="sec">每週總容量</h3><div class="card-c">${legend()}${barChart(weeks, wser)}</div>
  <h3 class="sec">各動作重量變化 <small>第一次 → 最近一次，點進去看細節</small></h3>
  <div class="sxs">${list || `<p class="muted">這段期間還沒有紀錄</p>`}</div>
  <div class="backup"><p><b>資料備份</b>每 3 天自動備份一次到 GitHub，也可以隨時下載一份存起來</p><button class="btn" id="dlBackup">下載備份</button></div>`;
  bindFilters(viewStats); bindCharts();
  $("#dlBackup").onclick = () => {
    const blob = new Blob([JSON.stringify(Object.values(state.records).sort((a, b) => a.id.localeCompare(b.id)), null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `lift-backup-${today()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
}

function viewStatEx(name) {
  setTab("stats");
  const from = rangeFrom(), ps = statPeople();
  const data = ps.map((p) => ({ p, ss: sessionsOf(p, name, from) }));
  const kind = data.find((x) => x.ss.length)?.ss[0].kind || exKind(name);
  const ms = METRICS[kind], mk = ms.some((m) => m[0] === st.metric[name]) ? st.metric[name] : ms[0][0];
  const [, mLabel, u] = ms.find((m) => m[0] === mk);
  const series = data.map(({ p, ss }) => ({ label: PEOPLE[p].name, color: SC[p], pts: ss.map((s) => ({ d: s.date, v: s[mk], pr: mk === ms[0][0] && s.pr })) }));
  const tiles = data.filter((x) => x.ss.length).map(({ p, ss }) => {
    const vals = ss.map((s) => s[mk]), best = Math.max(...vals), bs = ss.find((s) => s[mk] === best);
    return `<div class="tiles">${st.cmp ? `<p class="tl-who"><i style="background:${SC[p]}"></i>${PEOPLE[p].name}</p>` : ""}
      <div><span>最近一次</span><b>${fmtM(vals.at(-1), u)}</b><em>${fmtDate(ss.at(-1).date)}</em></div>
      <div><span>最佳</span><b>${fmtM(best, u)}</b><em>${fmtDate(bs.date)}</em></div>
      <div><span>區間變化</span><b class="dlb">${delta(vals[0], vals.at(-1), u)}</b><em>從 ${fmtM(vals[0], u)}</em></div>
      <div><span>做過</span><b>${ss.length}<small>次</small></b><em>共 ${ss.reduce((a, s) => a + s.sets.length, 0)} 組</em></div></div>`;
  }).join("");
  const rows = data.flatMap(({ p, ss }) => ss.map((s) => ({ p, s }))).sort((a, b) => b.s.date.localeCompare(a.s.date) || a.p.localeCompare(b.p));
  const setTxt = (s) => (kind === "time" ? fmtTime(s.reps) : kind === "bw" ? `${s.reps}下` : `${fmtKg(+s.kg || 0)}×${s.reps}`);
  const table = rows.length ? `<table class="stab"><thead><tr><th>日期</th>${st.cmp ? "<th></th>" : ""}<th>每組</th><th class="r">${mLabel}</th></tr></thead><tbody>
    ${rows.map(({ p, s }) => `<tr><td class="nw">${fmtDate(s.date)}</td>${st.cmp ? `<td><i class="pdot" style="background:${SC[p]}"></i></td>` : ""}
      <td><span class="setl">${s.sets.map((x) => `<em>${setTxt(x)}</em>`).join("")}</span></td>
      <td class="r nw"><b>${fmtM(s[mk], u)}</b>${s.pr && mk === ms[0][0] ? `<span class="prb">PR</span>` : ""}</td></tr>`).join("")}
    </tbody></table>` : "";
  const note = { top: "每次訓練中最重的一組", e1rm: "用 Epley 公式從每組重量與次數推估的單次最大重量（重量 ×（1＋次數÷30）），取當天最高", vol: "當天這個動作所有組的 重量×次數 加總", maxReps: kind === "time" ? "當天撐最久的一組" : "當天做最多下的一組", totReps: kind === "time" ? "當天所有組的時間加總" : "當天所有組的次數加總" }[mk];
  $("#app").innerHTML = `<a class="back" href="#/stats">‹ 統計</a>
  <section class="hero"><div><p class="eyebrow">${st.cmp ? "炤朋 vs 映橋" : PEOPLE[state.person].name}</p><h1 class="h1-ex">${esc(name)}</h1></div></section>
  ${statFilters()}
  <div class="seg mseg">${ms.map(([k, t]) => `<button data-m="${k}" class="${k === mk ? "on" : ""}">${t}</button>`).join("")}</div>
  ${tiles || `<p class="muted">這段期間沒有這個動作的紀錄</p>`}
  <h3 class="sec">${mLabel}變化 <small>${note}${mk === ms[0][0] ? "；大圓點＝破紀錄" : ""}</small></h3>
  <div class="card-c">${legend()}${lineChart(series, u)}</div>
  ${table ? `<h3 class="sec">每次紀錄</h3><div class="card-c tw">${table}</div>` : ""}`;
  bindFilters(() => viewStatEx(name)); bindCharts();
  document.querySelectorAll("[data-m]").forEach((b) => b.onclick = () => { st.metric[name] = b.dataset.m; viewStatEx(name); });
}

// ===== 棒式計時器 =====
const TM = { mode: localStorage.getItem("fitlog.tmode") === "sw" ? "sw" : "goal", el: null, rec: null, i: 0, j: 0, st: "idle", acc: 0, t0: 0, prepEnd: 0, hit: false, raf: 0, ac: null, lock: null, tos: [] };
const tmrOpen = () => !!TM.el && !TM.el.hidden;
const fmtClock = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
function beep(freq = 880, dur = 0.15, vol = 0.25) {
  try {
    TM.ac = TM.ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = TM.ac.createOscillator(), g = TM.ac.createGain(), t = TM.ac.currentTime;
    o.frequency.value = freq; o.connect(g); g.connect(TM.ac.destination);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
  } catch {}
}
const buzz = (p) => { try { navigator.vibrate?.(p); } catch {} };
async function keepAwake(on) {
  try {
    if (on && !TM.lock && navigator.wakeLock) { TM.lock = await navigator.wakeLock.request("screen"); TM.lock.addEventListener("release", () => (TM.lock = null)); }
    if (!on && TM.lock) { await TM.lock.release(); TM.lock = null; }
  } catch {}
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && tmrOpen()) keepAwake(true); });
const tmrGoal = () => { const e = TM.rec.exercises[TM.i]; return (num(findItem(TM.rec.day, e.name)?.reps) || 60) * 1000; };
const tmrElapsed = () => TM.acc + (TM.st === "run" ? performance.now() - TM.t0 : 0);
function tmrBuild() {
  const el = document.createElement("div");
  el.className = "tmr"; el.hidden = true;
  el.innerHTML = `<div class="tmr-top"><div><b class="tmr-name"></b><span class="tmr-set"></span></div><button class="tmr-x" aria-label="關閉">✕</button></div>
  <div class="tmr-mode seg"><button data-mode="goal">倒數目標</button><button data-mode="sw">碼表</button></div>
  <div class="tmr-dial"><svg viewBox="0 0 220 220"><circle class="tmr-trk" cx="110" cy="110" r="96"/><circle class="tmr-arc" cx="110" cy="110" r="96"/></svg>
    <div class="tmr-mid"><small class="tmr-lbl"></small><b class="tmr-time">0:00</b><small class="tmr-goal"></small></div></div>
  <div class="tmr-btns"><button class="tmr-main"></button><button class="tmr-done">完成這組</button></div>
  <p class="tmr-tip"></p>`;
  document.body.append(el);
  el.querySelector(".tmr-x").onclick = tmrClose;
  el.querySelector(".tmr-main").onclick = tmrMain;
  el.querySelector(".tmr-done").onclick = tmrSave;
  el.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => {
    if (TM.st !== "idle" && TM.st !== "saved") return;
    TM.mode = b.dataset.mode; localStorage.setItem("fitlog.tmode", TM.mode);
    if (TM.st === "saved") TM.j = Math.min(TM.j + 1, TM.rec.exercises[TM.i].sets.length - 1);
    tmrReset();
  });
  TM.el = el;
}
function openTimer(rec, i) {
  if (!TM.el) tmrBuild();
  const e = rec.exercises[i];
  TM.rec = rec; TM.i = i;
  TM.j = Math.max(0, e.sets.findIndex((s) => !s.done)); if (e.sets.every((s) => s.done)) TM.j = e.sets.length - 1;
  tmrReset(); TM.el.hidden = false; document.body.classList.add("tmr-on"); keepAwake(true);
}
function tmrReset() { TM.st = "idle"; TM.acc = 0; TM.hit = false; TM.tos.forEach(clearTimeout); TM.tos = []; tmrDraw(); }
function tmrClose() {
  if ((TM.st === "run" || TM.st === "pause") && tmrElapsed() > 3000 && !confirm("這組還沒記錄，確定關閉？")) return;
  cancelAnimationFrame(TM.raf); TM.tos.forEach(clearTimeout); TM.st = "idle";
  TM.el.hidden = true; document.body.classList.remove("tmr-on"); keepAwake(false);
}
function tmrMain() {
  if (TM.st === "idle" || TM.st === "saved") {
    if (TM.st === "saved") { TM.j++; tmrReset(); }
    if (TM.mode === "sw") { TM.st = "run"; TM.t0 = performance.now(); beep(1175, 0.15); buzz(60); tmrLoop(); return; } // 碼表：按了就開始
    // 3 秒準備
    TM.st = "prep"; TM.prepEnd = performance.now() + 3000; beep(660, 0.12);
    TM.tos = [1000, 2000].map((d) => setTimeout(() => beep(660, 0.12), d));
    TM.tos.push(setTimeout(() => { if (TM.st !== "prep") return; TM.st = "run"; TM.t0 = performance.now(); beep(1175, 0.3); buzz(150); tmrArm(); }, 3000));
  } else if (TM.st === "prep") { tmrReset(); }
  else if (TM.st === "run") { TM.acc = tmrElapsed(); TM.st = "pause"; TM.tos.forEach(clearTimeout); }
  else if (TM.st === "pause") { TM.st = "run"; TM.t0 = performance.now(); tmrArm(); }
  tmrLoop();
}
function tmrArm() { // 預約「時間到」提醒（背景也盡量準時）
  if (TM.mode === "sw") return;
  const left = tmrGoal() - tmrElapsed();
  if (!TM.hit && left > 0) TM.tos.push(setTimeout(tmrHit, left));
  else if (!TM.hit) tmrHit();
}
function tmrHit() { if (TM.hit || TM.st !== "run") return; TM.hit = true; buzz([300, 120, 300]); beep(1320, 0.25); setTimeout(() => beep(1320, 0.4), 320); }
function tmrSave() {
  const secs = Math.floor(tmrElapsed() / 1000); if (secs < 1) return;
  TM.rec = state.records[TM.rec.id] || TM.rec; // 用畫面上正在用的那份紀錄
  const e = TM.rec.exercises[TM.i], s = e.sets[TM.j];
  s.reps = secs; s.done = true;
  TM.acc = tmrElapsed(); TM.st = "saved"; TM.tos.forEach(clearTimeout);
  queueSave(TM.rec);
  const card = $(`#exs .ex[data-i="${TM.i}"]`); if (card) rerenderEx(TM.rec, TM.i);
  const tv = $("#tv"); if (tv) tv.textContent = fmtKg(volume(TM.rec));
  buzz(80); tmrDraw();
}
function tmrLoop() { cancelAnimationFrame(TM.raf); tmrDraw(); if (TM.st === "prep" || TM.st === "run") TM.raf = requestAnimationFrame(tmrLoop); }
function tmrDraw() {
  const el = TM.el, e = TM.rec.exercises[TM.i], n = e.sets.length, goal = tmrGoal(), ms = tmrElapsed();
  const q = (s) => el.querySelector(s);
  q(".tmr-name").textContent = e.name;
  q(".tmr-set").textContent = `第 ${TM.j + 1} / ${n} 組`;
  q(".tmr-goal").textContent = `目標 ${fmtClock(goal)}`;
  const arc = q(".tmr-arc"), C = 2 * Math.PI * 96;
  let lbl = "", time = fmtClock(ms), p = Math.min(ms / goal, 1), main = "開始", cls = TM.st;
  const sw = TM.mode === "sw";
  if (sw) { p = (ms % 60000) / 60000; q(".tmr-goal").textContent = "碼表・自己按停"; }
  el.querySelectorAll("[data-mode]").forEach((b) => { b.classList.toggle("on", b.dataset.mode === TM.mode); b.disabled = !(TM.st === "idle" || TM.st === "saved"); });
  if (TM.st === "idle") lbl = sw ? "按開始馬上計時" : "準備好就按開始";
  if (TM.st === "prep") { const left = Math.ceil((TM.prepEnd - performance.now()) / 1000); lbl = "預備"; time = String(Math.max(1, left)); p = 0; main = "取消"; }
  if (TM.st === "run") { lbl = !sw && ms >= goal ? "達標！還可以繼續撐" : "計時中"; main = "暫停"; }
  if (TM.st === "pause") { lbl = "暫停中"; main = "繼續"; }
  if (TM.st === "saved") { lbl = "已記錄"; main = TM.j + 1 < n ? `下一組（第 ${TM.j + 2} 組）` : ""; }
  if (!sw && ms >= goal && TM.st !== "prep") cls += " hit";
  if (sw) cls += " sw";
  el.className = "tmr " + cls;
  arc.style.strokeDasharray = C; arc.style.strokeDashoffset = C * (1 - p);
  q(".tmr-lbl").textContent = lbl; q(".tmr-time").textContent = time;
  const mb = q(".tmr-main"); mb.textContent = main || "全部完成"; mb.hidden = false;
  if (TM.st === "saved" && !main) mb.onclick = tmrClose; else mb.onclick = tmrMain;
  q(".tmr-tip").textContent = sw ? "碼表模式：按開始就計時，撐完按「完成這組」。計時中螢幕不會自動關。" : "倒數目標：3 秒預備，時間到會震動並嗶一聲，超過會繼續計時。計時中螢幕不會自動關。";
  const db = q(".tmr-done"); db.hidden = !(TM.st === "run" || TM.st === "pause");
}

// ===== 路由 =====
function route() {
  const [, page, arg] = (location.hash || "#/").split("/");
  window.scrollTo(0, 0);
  if (page === "log") viewLog(arg);
  else if (page === "coach") viewCoach(arg);
  else if (page === "plan") viewPlan();
  else if (page === "stats") arg ? viewStatEx(decodeURIComponent(arg)) : viewStats();
  else viewCalendar();
}
window.addEventListener("hashchange", route);
document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState === "visible" && CLOUD && !pending.size && !tmrOpen() && !document.activeElement?.matches("input")) { await loadAll(); route(); }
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
  ptrY = window.scrollY <= 0 && !ptrBusy && !tmrOpen() ? e.touches[0].clientY : null; ptrD = 0;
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

// ===== 教練看／記錄／月曆：左右滑換日期或月份 =====
const swPage = () => { const pg = (location.hash || "#/").split("/")[1] || ""; return pg === "coach" || pg === "log" ? pg : pg === "" ? "cal" : null; };
let swX = null, swY = 0, swT = 0, swH = null;
document.documentElement.style.overflowX = "clip"; // 滑動時不出現橫向捲軸
const swApp = $("#app");
window.addEventListener("touchstart", (e) => {
  swX = swPage() && e.touches.length === 1 && !e.target.closest("input,select,.tmr") ? e.touches[0].clientX : null;
  swY = e.touches[0].clientY; swT = Date.now(); swH = null;
}, { passive: true });
window.addEventListener("touchmove", (e) => {
  if (swX == null) return;
  const dx = e.touches[0].clientX - swX, dy = e.touches[0].clientY - swY;
  if (swH == null && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) swH = Math.abs(dx) > Math.abs(dy) * 1.3;
  if (!swH) return;
  swApp.style.transition = "none";
  swApp.style.transform = `translateX(${dx * 0.45}px)`; swApp.style.opacity = 1 - Math.min(Math.abs(dx) / 600, 0.35);
}, { passive: true });
window.addEventListener("touchend", (e) => {
  if (swX == null || !swH) { swX = null; return; }
  const dx = e.changedTouches[0].clientX - swX; swX = null;
  const go = Math.abs(dx) > 70 || (Math.abs(dx) > 35 && Date.now() - swT < 250);
  swApp.style.transition = "transform .18s ease, opacity .18s ease";
  if (!go) { swApp.style.transform = ""; swApp.style.opacity = ""; return; }
  const dir = dx < 0 ? 1 : -1; // 往左滑＝下一天／下個月
  swApp.style.transform = `translateX(${-dir * 40}%)`; swApp.style.opacity = "0";
  setTimeout(() => {
    swApp.style.transition = "none"; swApp.style.transform = `translateX(${dir * 30}%)`;
    const pg = swPage();
    if (pg !== "cal") { document.activeElement?.blur?.(); location.hash = `#/${pg}/${shift(location.hash.split("/")[2] || today(), dir)}`; }
    else {
      const [y, m] = (state.month || today().slice(0, 7)).split("-").map(Number), d = new Date(y, m - 1 + dir, 1);
      state.month = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; viewCalendar();
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      swApp.style.transition = "transform .22s ease, opacity .22s ease";
      swApp.style.transform = ""; swApp.style.opacity = "";
    }));
  }, 170);
});

renderPeople();
await loadAll();
route();
