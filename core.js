/* 核心：牌面繪製、特效、進度、測驗引擎、路由 */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function on(el, ev, sel, fn) { el.addEventListener(ev, e => { const t = e.target.closest(sel); if (t && el.contains(t)) fn(t, e); }); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const money = n => (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString();

/* ---------- 牌面 ---------- */
const PIN = {
  1: { p: [[20, 28, 14]], c: ['r'] },
  2: { p: [[20, 14, 9], [20, 42, 9]], c: ['g', 'b'] },
  3: { p: [[9, 10, 7.5], [20, 28, 7.5], [31, 46, 7.5]], c: ['b', 'r', 'g'] },
  4: { p: [[11, 14, 8], [29, 14, 8], [11, 42, 8], [29, 42, 8]], c: ['b', 'g', 'g', 'b'] },
  5: { p: [[11, 12, 7.5], [29, 12, 7.5], [20, 28, 7.5], [11, 44, 7.5], [29, 44, 7.5]], c: ['b', 'g', 'r', 'g', 'b'] },
  6: { p: [[11, 10, 7], [29, 10, 7], [11, 28, 7], [29, 28, 7], [11, 46, 7], [29, 46, 7]], c: ['g', 'g', 'r', 'r', 'r', 'r'] },
  7: { p: [[8, 8, 5.5], [20, 14, 5.5], [32, 20, 5.5], [11, 35, 6.5], [29, 35, 6.5], [11, 48, 6.5], [29, 48, 6.5]], c: ['g', 'g', 'g', 'r', 'r', 'r', 'r'] },
  8: { p: [[12, 8, 6], [28, 8, 6], [12, 21, 6], [28, 21, 6], [12, 35, 6], [28, 35, 6], [12, 48, 6], [28, 48, 6]], c: ['b', 'b', 'b', 'b', 'b', 'b', 'b', 'b'] },
  9: { p: [[8, 10, 6], [20, 10, 6], [32, 10, 6], [8, 28, 6], [20, 28, 6], [32, 28, 6], [8, 46, 6], [20, 46, 6], [32, 46, 6]], c: ['g', 'b', 'r', 'g', 'b', 'r', 'g', 'b', 'r'] }
};
const PC = { r: '#d6342b', g: '#16914f', b: '#1f5cc0' };
function pinSVG(n) {
  const d = PIN[n]; let s = '<svg viewBox="0 0 40 56">';
  d.p.forEach(([x, y, r], i) => { const c = PC[d.c[i]]; s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * .66}" fill="#fff" opacity=".92"/><circle cx="${x}" cy="${y}" r="${r * .38}" fill="${c}"/>`; });
  return s + '</svg>';
}
const SOU = {
  2: [[20, 15, 20, 'g'], [20, 41, 20, 'g']],
  3: [[20, 14, 20, 'g'], [11, 41, 20, 'g'], [29, 41, 20, 'g']],
  4: [[11, 15, 22, 'g'], [29, 15, 22, 'g'], [11, 41, 22, 'g'], [29, 41, 22, 'g']],
  5: [[10, 14, 20, 'g'], [30, 14, 20, 'g'], [20, 28, 20, 'r'], [10, 42, 20, 'g'], [30, 42, 20, 'g']],
  6: [[8, 15, 22, 'g'], [20, 15, 22, 'g'], [32, 15, 22, 'g'], [8, 41, 22, 'g'], [20, 41, 22, 'g'], [32, 41, 22, 'g']],
  7: [[20, 9, 14, 'r'], [8, 32, 14, 'g'], [20, 32, 14, 'g'], [32, 32, 14, 'g'], [8, 48, 14, 'g'], [20, 48, 14, 'g'], [32, 48, 14, 'g']],
  8: [[6, 15, 21, 'g', 0], [15, 15, 21, 'g', -17], [25, 15, 21, 'g', 17], [34, 15, 21, 'g', 0], [6, 41, 21, 'g', 0], [15, 41, 21, 'g', 17], [25, 41, 21, 'g', -17], [34, 41, 21, 'g', 0]],
  9: [[8, 9, 15, 'g'], [20, 9, 15, 'r'], [32, 9, 15, 'g'], [8, 28, 15, 'g'], [20, 28, 15, 'r'], [32, 28, 15, 'g'], [8, 47, 15, 'g'], [20, 47, 15, 'r'], [32, 47, 15, 'g']]
};
function souSVG(n) {
  if (n === 1) return '<svg viewBox="0 0 40 56"><path d="M8 38c4-14 14-24 26-22-6 2-8 6-8 10 4 2 6 6 4 10-4 6-14 6-22 2z" fill="#16914f"/><circle cx="31" cy="14" r="5" fill="#d6342b"/><path d="M34 12l5 1-5 3z" fill="#e8a317"/><path d="M12 40l-8 12M18 42l-4 12" stroke="#d6342b" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="32" r="4" fill="#fff" opacity=".8"/></svg>';
  let s = '<svg viewBox="0 0 40 56">';
  for (const [x, y, h, c, rot] of SOU[n]) {
    const col = c === 'g' ? '#16914f' : '#d6342b', dk = c === 'g' ? '#0b5a31' : '#8d1c16';
    s += `<g${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}><rect x="${x - 2.9}" y="${y - h / 2}" width="5.8" height="${h}" rx="2.6" fill="${col}"/><rect x="${x - 1}" y="${y - h / 2 + 1.5}" width="1.2" height="${h - 3}" rx=".6" fill="#fff" opacity=".35"/><rect x="${x - 3.2}" y="${y - 1}" width="6.4" height="2" fill="${dk}"/></g>`;
  }
  return s + '</svg>';
}
const HCOL = ['#1c2733', '#1c2733', '#1c2733', '#1c2733', '#d6342b', '#16914f', '#2a5cc4'];
const FCOL = ['#d6342b', '#e08a00', '#a35a00', '#2a6bd6', '#c2185b', '#7b3fe4', '#c79100', '#1c8a4a'];
function face(t) {
  if (t < 9) return `<div class="col"><span class="m1">${NUMCH[t]}</span><span class="m2">萬</span></div>`;
  if (t < 18) return pinSVG(t - 8);
  if (t < 27) return souSVG(t - 17);
  if (t === 33) return '<div class="bai"></div>';
  if (t < 34) return `<span class="zi" style="color:${HCOL[t - 27]}">${['東', '南', '西', '北', '中', '發'][t - 27]}</span>`;
  return `<span class="zi" style="color:${FCOL[t - 34]}">${FLOWER_NAMES[t - 34]}</span><span class="ftag" style="color:${FCOL[t - 34]}">${(t - 34) % 4 + 1}</span>`;
}
function T(t, o = {}) {
  if (o.back) return `<div class="tile back ${o.size || ''} ${o.cls || ''}"></div>`;
  return `<div class="tile ${t >= 34 ? 'flower' : ''} ${o.size || ''} ${o.cls || ''} ${o.click ? 'click' : ''}" data-t="${t}" ${o.attr || ''}>${face(t)}</div>`;
}
const TS = (arr, o) => arr.map(t => T(t, o)).join('');
function group(tiles, o = {}) { return `<div class="group ${o.cls || ''}">${TS(tiles, o)}</div>`; }

/* ---------- 特效：彩帶、金幣、煙火 ---------- */
const FX = {
  cv: null, c: null, ps: [], run: false,
  init() { this.cv = $('#fx'); this.c = this.cv.getContext('2d'); const rs = () => { this.cv.width = innerWidth * devicePixelRatio; this.cv.height = innerHeight * devicePixelRatio; }; rs(); addEventListener('resize', rs); },
  burst(x, y, n = 40, o = {}) {
    const cols = o.colors || ['#f6c85f', '#ff4d5e', '#3df5d0', '#ff5cb0', '#9b7bff', '#fff'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (o.speed || 9) * (.3 + Math.random());
      this.ps.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 3), g: .28, life: 0, max: 60 + Math.random() * 50, rot: Math.random() * 6, vr: (Math.random() - .5) * .4, w: 6 + Math.random() * 7, h: 4 + Math.random() * 5, col: cols[rnd(cols.length)], coin: o.coin && Math.random() < .5 });
    }
    this.go();
  },
  at(el, n, o) { const r = el.getBoundingClientRect(); this.burst(r.left + r.width / 2, r.top + r.height / 2, n, o); },
  rain(n = 120) { for (let i = 0; i < n; i++) setTimeout(() => { this.ps.push({ x: Math.random() * innerWidth, y: -20, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 4, g: .06, life: 0, max: 200, rot: 0, vr: (Math.random() - .5) * .3, w: 8, h: 6, col: ['#f6c85f', '#ff4d5e', '#3df5d0', '#ff5cb0'][rnd(4)], coin: Math.random() < .35 }); this.go(); }, i * 14); },
  fireworks() { for (let i = 0; i < 6; i++) setTimeout(() => { this.burst(innerWidth * (.15 + Math.random() * .7), innerHeight * (.15 + Math.random() * .4), 70, { speed: 12, up: 0, coin: true }); AU.noise(.3, { f: 3000, q: 1, vol: .2 }); }, i * 260); },
  go() { if (this.run) return; this.run = true; requestAnimationFrame(() => this.loop()); },
  loop() {
    const c = this.c, d = devicePixelRatio; c.clearRect(0, 0, this.cv.width, this.cv.height);
    this.ps = this.ps.filter(p => p.life < p.max && p.y < innerHeight + 40);
    for (const p of this.ps) {
      p.life++; p.vy += p.g; p.vx *= .992; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      c.save(); c.translate(p.x * d, p.y * d); c.rotate(p.rot); c.globalAlpha = Math.min(1, (p.max - p.life) / 25);
      if (p.coin) { c.fillStyle = '#f6c85f'; c.beginPath(); c.arc(0, 0, 7 * d, 0, 7); c.fill(); c.fillStyle = '#c98e1a'; c.beginPath(); c.arc(0, 0, 4.4 * d, 0, 7); c.fill(); }
      else { c.fillStyle = p.col; c.fillRect(-p.w / 2 * d, -p.h / 2 * d, p.w * d, p.h * d); }
      c.restore();
    }
    if (this.ps.length) requestAnimationFrame(() => this.loop()); else { this.run = false; c.clearRect(0, 0, this.cv.width, this.cv.height); }
  }
};
function callfx(text) { const d = document.createElement('div'); d.className = 'callfx'; d.textContent = text; document.body.appendChild(d); setTimeout(() => d.remove(), 1000); }
function toast(msg) { const w = $('#toast'), d = document.createElement('div'); d.textContent = msg; w.appendChild(d); setTimeout(() => d.remove(), 2600); }

/* ---------- 進度（localStorage） ---------- */
const STAGES = [
  { id: 's1', no: 1, icon: '', name: '認識牌', desc: '144 張牌一次搞懂：萬、筒、條、風、三元、花', time: '5 分鐘', keys: ['find', 'listen'] },
  { id: 's2', no: 2, icon: '', name: '順子・刻子・吃碰槓', desc: '麻將的基本積木，還有什麼時候能喊「碰」', time: '6 分鐘', keys: ['quiz'] },
  { id: 's3', no: 3, icon: '', name: '胡牌與聽牌', desc: '5 組＋1 對、拆牌、看出自己聽什麼', time: '8 分鐘', keys: ['split', 'wait', 'judge'] },
  { id: 's4', no: 4, icon: '', name: '算台數', desc: '門清、自摸、碰碰胡、清一色… 一眼算出幾台', time: '8 分鐘', keys: ['tai'] },
  { id: 's5', no: 5, icon: '', name: '算錢', desc: '底/台、放槍、自摸、莊家連莊怎麼付', time: '5 分鐘', keys: ['quiz'] },
  { id: 's6', no: 6, icon: '', name: '實戰演練', desc: '跟 3 位電腦對手打整局，教練即時提示', time: '不限時', keys: ['win'] },
  { id: 's7', no: 7, icon: '', name: '贏錢心法', desc: '防守、進攻、看牌技巧與新手地雷', time: '3 分鐘', keys: ['read'] }
];
const TITLES = ['麻將小白', '摸牌新手', '吃碰學徒', '聽牌達人', '台數博士', '莊家預備役', '賭神候補', '麻將之神'];
let S = (() => { try { return Object.assign({ xp: 0, p: {}, st: { wins: 0, games: 0, net: 0, best: 0 } }, JSON.parse(localStorage.getItem('mj-coach-v1') || '{}')); } catch (e) { return { xp: 0, p: {}, st: { wins: 0, games: 0, net: 0, best: 0 } }; } })();
const save = () => { try { localStorage.setItem('mj-coach-v1', JSON.stringify(S)); } catch (e) { } };
const lvlOf = xp => 1 + Math.floor(xp / 120);
function gain(n, anchor) {
  const before = lvlOf(S.xp); S.xp += n; save(); hud();
  const d = document.createElement('div'); d.className = 'xpfloat'; d.textContent = '+' + n + ' XP';
  const r = anchor ? anchor.getBoundingClientRect() : { left: innerWidth / 2 - 30, top: innerHeight / 2 };
  d.style.left = (r.left + (r.width || 0) / 2) + 'px'; d.style.top = r.top + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 1200);
  if (lvlOf(S.xp) > before) { AU.level(); FX.fireworks(); toast(`升級！Lv.${lvlOf(S.xp)}「${TITLES[Math.min(lvlOf(S.xp) - 1, 7)]}」`); }
}
function setStar(stage, key, stars) { const k = stage + '.' + key; if ((S.p[k] || 0) < stars) { S.p[k] = stars; save(); hud(); } }
function stageStars(s) { const v = s.keys.map(k => S.p[s.id + '.' + k] || 0); const avg = v.reduce((a, b) => a + b, 0) / v.length; return v.every(x => x >= 1) ? Math.max(1, Math.floor(avg)) : (v.some(x => x >= 1) ? 0 : 0); }
let combo = 0;
function hit(anchor) { combo++; S.st.best = Math.max(S.st.best, combo); if (combo >= 3) { const c = $('#combo'); c.textContent = `連擊 ×${combo}`; c.classList.remove('show'); void c.offsetWidth; c.classList.add('show'); } if (anchor) FX.at(anchor, 14, { speed: 6 }); }
function miss() { combo = 0; $('#combo').classList.remove('show'); }
function hud() {
  const l = lvlOf(S.xp), pr = (S.xp % 120) / 120 * 100;
  $('#lvtxt').textContent = `Lv.${l} ${TITLES[Math.min(l - 1, 7)]}`; $('#xptxt').textContent = S.xp + ' XP'; $('#xpbar').style.width = pr + '%';
  $$('#nav button[data-go]').forEach(b => { const s = STAGES.find(x => x.id === b.dataset.go); if (s) { const st = stageStars(s); b.querySelector('.done').textContent = st >= 2 ? '（完成）' : ''; } });
}

/* ---------- 測驗引擎 ---------- */
// gen(i) { text, html, opts:[], ans, explain, say, choices:[tile], listen }
function quiz(el, { n = 10, gen, stage, key, pass = 8, title = '', next }) {
  let i = 0, score = 0, locked = false;
  const t0 = Date.now();
  function show() {
    if (i >= n) return done();
    const q = gen(i); locked = false;
    el.innerHTML = `<div class="qwrap rise"><div class="qhead"><b>${title}</b><div class="bar"><i style="width:${i / n * 100}%"></i></div><span class="pill">${i + 1}/${n}</span><span class="pill cy">${score}</span></div>
      <div class="card glow qbox"><div class="qtext">${q.listen ? '聽語音，找出這張牌 <button class="btn" id="rep" style="padding:4px 12px">再聽一次</button>' : q.text}</div>
      <div class="scene" style="background:none;padding:6px">${q.html || ''}</div>
      ${q.choices ? `<div class="row" style="justify-content:center;gap:12px;--tw:46px">${q.choices.map(t => T(t, { click: 1, size: 'lg' })).join('')}</div>` : `<div class="opts">${q.opts.map((o, k) => `<button class="opt" data-k="${k}">${o}</button>`).join('')}</div>`}
      <div id="ex"></div></div></div>`;
    if (q.say) setTimeout(() => AU.say(q.say), 250);
    const rep = $('#rep', el); if (rep) rep.onclick = () => AU.say(q.say);
    const finish = (ok, anchor) => {
      if (locked) return; locked = true;
      if (ok) { score++; AU.good(); hit(anchor); } else { AU.bad(); miss(); if (anchor) anchor.classList.add('shake'); }
      const ex = $('#ex', el); if (q.explain) ex.innerHTML = `<div class="explain">${ok ? '答對了！' : '再想想：'} ${q.explain}</div>`;
      if (ok && !q.explain) setTimeout(() => { i++; show(); }, 600);
      else ex.insertAdjacentHTML('beforeend', `<div style="margin-top:14px"><button class="btn pri" id="nx">${i + 1 >= n ? '看成績' : '下一題 '}</button></div>`), $('#nx', el).onclick = () => { i++; show(); };
    };
    if (q.choices) $$('.tile', el).forEach(tl => tl.onclick = () => { const t = +tl.dataset.t; AU.clack(); const ok = t === q.ans; tl.classList.add(ok ? 'good' : 'bad'); if (!ok) $$('.tile', el).forEach(x => +x.dataset.t === q.ans && x.classList.add('good')); finish(ok, tl); });
    else $$('.opt', el).forEach(b => b.onclick = () => { const k = +b.dataset.k, ok = k === q.ans; b.classList.add(ok ? 'right' : 'wrong'); if (!ok) $$('.opt', el)[q.ans].classList.add('right'); finish(ok, b); });
  }
  function done() {
    const sec = Math.round((Date.now() - t0) / 1000), perfect = score === n, ok = score >= pass, stars = perfect ? 3 : ok ? 2 : score >= pass - 3 ? 1 : 0;
    if (stage) setStar(stage, key, stars);
    const xp = score * 4 + (perfect ? 25 : 0); gain(xp);
    if (ok) { AU.win(); FX.rain(perfect ? 160 : 80); callfx(perfect ? '滿分!' : '過關!'); } else AU.lose();
    el.innerHTML = `<div class="qwrap"><div class="card glow result rise"><div class="big">${score} / ${n}</div>
      <div class="gold" style="font-size:22px;font-weight:900">評價 ${stars} / 3</div>
      <p>${perfect ? '完美無缺！你已經是高手了 ' : ok ? '過關！再多練幾次就能滿分' : '還差一點，看完解說再挑戰一次！'}</p><p class="muted">花了 ${sec} 秒・獲得 ${xp} XP</p>
      <button class="btn pri" id="again">再玩一次</button> ${next ? `<button class="btn cy" id="nextb">${next.label} </button>` : ''}</div></div>`;
    $('#again', el).onclick = () => quiz(el, { n, gen, stage, key, pass, title, next });
    if (next) $('#nextb', el).onclick = next.fn;
  }
  show();
}

/* ---------- 路由 / 外框 ---------- */
let CLEAN = [];
function go(id) { if (location.hash !== '#' + id) location.hash = id; else route(); }
function route() {
  CLEAN.forEach(f => { try { f(); } catch (e) { } }); CLEAN = [];
  const id = (location.hash || '#home').slice(1), app = $('#app');
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.go === id));
  window.scrollTo(0, 0); app.innerHTML = '';
  const v = VIEWS[id] || VIEWS.home; v(app); hud();
}
function stageShell(app, id, sub, tabs, start = 0) {
  const s = STAGES.find(x => x.id === id);
  app.innerHTML = `<div class="stage-head rise"><div><div class="badge">STAGE ${s.no} ・ ${/分鐘/.test(s.time) ? '約 ' : ''}${s.time}</div><h1 class="serif">${s.name}</h1></div><div class="muted" style="max-width:520px">${sub}</div></div>
    <div class="tabs" id="tabs">${tabs.map((t, i) => `<button data-i="${i}">${t.name}</button>`).join('')}</div><div id="tabbody"></div>`;
  const open = i => {
    CLEAN.forEach(f => { try { f(); } catch (e) { } }); CLEAN = [];
    $$('#tabs button').forEach((b, k) => b.classList.toggle('on', k === i));
    const host = $('#tabbody'); host.innerHTML = ''; const body = document.createElement('div'); host.appendChild(body); tabs[i].run(body, { next: s.no < 7 ? { label: '下一關：' + STAGES[s.no].name, fn: () => go(STAGES[s.no].id) } : null, open });
    AU.click();
  };
  on($('#tabs'), 'click', 'button', b => open(+b.dataset.i));
  open(start);
}
const VIEWS = {};
function nextOf(id) { const s = STAGES.find(x => x.id === id); return s.no < 7 ? { label: '下一關：' + STAGES[s.no].name, fn: () => go(STAGES[s.no].id) } : null; }

/* ---------- 首頁 ---------- */
VIEWS.home = app => {
  const done = STAGES.filter(s => stageStars(s) >= 1).length;
  app.innerHTML = `<section class="hero rise">
    <div class="floaters">${T(32, { size: '' })}${T(31, { size: '' })}${T(33, { size: '' })}</div>
    <div class="pill cy" style="margin-bottom:12px">台灣 16 張麻將 ・ 新手 30 分鐘速成</div>
    <h1 class="serif">麻將速成道場</h1>
    <p>從「這張是什麼牌」到「這手幾台、該收多少錢」，七個關卡邊玩邊學。每個動作都有音效與語音，眼睛、耳朵一起記，下次上桌秒懂、還能贏錢。</p>
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:22px"><button class="btn pri" id="start" style="font-size:18px;padding:14px 28px">開始闖關</button><button class="btn" id="jump">直接實戰</button></div>
    <p class="note" style="margin-top:16px">第一次點擊畫面後，背景音樂與音效就會開始（瀏覽器規定）。右上角可開關音效、語音、音樂。</p></section>
  <div style="display:flex;gap:12px;flex-wrap:wrap;margin:18px 0"><div class="stat"><b>Lv.${lvlOf(S.xp)}</b><span>${TITLES[Math.min(lvlOf(S.xp) - 1, 7)]}</span></div><div class="stat"><b>${S.xp}</b><span>總經驗值</span></div><div class="stat"><b>${done}/7</b><span>關卡進度</span></div><div class="stat"><b>${S.st.wins}</b><span>實戰勝場</span></div><div class="stat"><b>${S.st.best}</b><span>最高連擊</span></div></div>
  <h2 class="sec serif">闖關地圖</h2>
  <div class="grid g3">${STAGES.map(s => `<div class="card stage-card rise" data-go="${s.id}"><div class="no">${s.no}</div><h3 class="serif">${s.name}</h3><div class="muted" style="font-size:14px;min-height:44px">${s.desc}</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><span class="gold" style="font-weight:800">評價 ${stageStars(s)} / 3</span><span class="pill">${s.time}</span></div></div>`).join('')}</div>
  <h2 class="sec serif">先知道的 3 件事</h2>
  <div class="grid g3"><div class="card"><b class="gold">① 打的是 16 張</b><p class="muted">台灣麻將每人 16 張，摸到第 17 張後胡牌：<b class="k">5 組 + 1 對</b>。</p></div><div class="card"><b class="gold">② 贏錢看「台」</b><p class="muted">牌越漂亮台數越多：門清自摸 3 台起跳，清一色 8 台，大三元 8 台…</p></div><div class="card"><b class="gold">③ 規則因地而異</b><p class="muted">本站用最常見的規則。上桌前跟牌友確認：底/台、有沒有連莊、詐胡罰什麼。</p></div></div>`;
  $('#start', app).onclick = () => { AU.init(); AU.shuffle(); go('s1'); };
  $('#jump', app).onclick = () => { AU.init(); go('s6'); };
  on(app, 'click', '.stage-card', c => { AU.init(); AU.clack(); go(c.dataset.go); });
};

/* ---------- 初始化 ---------- */
function boot() {
  $('#nav').innerHTML = STAGES.map(s => `<button data-go="${s.id}">${s.no}. ${s.name.split('・')[0].replace('順子', '組合')}<span class="done"></span></button>`).join('');
  on($('#nav'), 'click', 'button', b => { AU.init(); go(b.dataset.go); });
  $('.logo').onclick = () => go('home');
  const tg = (id, key, fn) => { const b = $(id); b.onclick = () => { AU.init(); AU[key] = !AU[key]; b.classList.toggle('off', !AU[key]); if (fn) fn(); AU.click(); }; };
  tg('#bSfx', 'sfxOn'); tg('#bVoice', 'voiceOn'); tg('#bMusic', 'musicOn', () => AU.musicOn ? AU.musicStart() : AU.musicStop());
  const kick = () => { AU.init(); if (AU.musicOn) AU.musicStart(); };
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, kick, { once: true }));
  FX.init(); addEventListener('hashchange', route);
  if (window.speechSynthesis) speechSynthesis.getVoices();
  route();
}
