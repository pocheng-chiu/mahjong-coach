/* 關卡 6：實戰演練（你 vs 3 位電腦，16 張台灣麻將） */
VIEWS.s6 = app => stageShell(app, 's6', '跟 3 位電腦對手打整局：摸牌、打牌、吃碰槓、胡牌、算台、算錢。教練會即時提示你能做什麼。', [{ name: '對戰', run: gameSetup }]);

const G = { id: 0 };
const SEAT = ['你', '下家', '對家', '上家'], WIND = '東南西北';
const windOf = i => (i - G.dealer + 4) % 4;

function gameSetup(el) {
  G.id++;
  el.innerHTML = `<div class="card glow" style="max-width:640px;margin:auto"><h3 class="serif gold" style="font-size:24px">開局設定</h3>
  <p class="muted">每人 16 張，摸到第 17 張湊成「5 組 + 1 對」就胡。有花牌、吃碰槓、連莊。</p>
  <div style="display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:center;margin:14px 0"><span>底 / 台</span><select id="gst" class="sel">${STAKES.map(([b, p]) => `<option value="${b}/${p}">${b} / ${p}</option>`).join('')}</select>
  <span>教練提示</span><label><input type="checkbox" id="gco" checked style="accent-color:#f6c85f;width:18px;height:18px"> 顯示聽牌與出牌建議</label></div>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><div class="stat"><b>${S.st.games}</b><span>已打局數</span></div><div class="stat"><b>${S.st.wins}</b><span>你的勝場</span></div><div class="stat"><b class="${S.st.net >= 0 ? '' : 'red'}">${money(S.st.net)}</b><span>累計輸贏（模擬）</span></div></div>
  <div style="margin-top:18px;text-align:center"><button class="btn pri" id="gs" style="font-size:20px;padding:14px 34px">開打！</button></div>
  <p class="note" style="margin-top:12px">操作：輪到你時點一張手牌打出。別人打牌時，如果你能吃/碰/槓/胡，會跳出按鈕。滑鼠移到手牌上，教練會告訴你「打這張會聽什麼」。</p></div>`;
  $('#gs', el).onclick = () => {
    AU.init(); const [b, p] = $('#gst', el).value.split('/').map(Number);
    Object.assign(G, { base: b, per: p, coachOn: $('#gco', el).checked, dealer: 0, lian: 0, rot: 0, quan: 0, net: [0, 0, 0, 0], rounds: 0 });
    el.innerHTML = '<div id="gwrap"></div>'; newRound(el);
  };
}
function newRound(el) {
  const id = ++G.id; CLEAN.push(() => { G.id++; });
  const wall = []; for (let t = 0; t < 34; t++) for (let k = 0; k < 4; k++) wall.push(t); for (let t = 34; t < 42; t++) wall.push(t);
  G.wall = shuffle(wall); G.players = Array.from({ length: 4 }, () => ({ hand: [], melds: [], flowers: [], discards: [], drawn: null }));
  for (let i = 0; i < 4; i++) for (let k = 0; k < 16; k++) G.players[i].hand.push(G.wall.shift());
  for (let k = 0; k < 4; k++) { const p = G.players[(G.dealer + k) % 4]; let ix; while ((ix = p.hand.findIndex(t => t >= 34)) >= 0) { p.flowers.push(p.hand.splice(ix, 1)[0]); let n; do { n = G.wall.pop(); if (n >= 34) p.flowers.push(n); } while (n >= 34); p.hand.push(n); } }
  G.players.forEach(p => p.hand.sort((a, b) => a - b));
  Object.assign(G, { turn: G.dealer, skipDraw: false, gangshang: false, last: null, phase: '', hint: null, coach: '', el, fresh: false, over: false });
  G.rounds++; AU.shuffle(); render(); run(id);
}
const mTiles = p => p.melds.flatMap(m => m.tiles);
const handOf = p => p.drawn != null ? p.hand.concat([p.drawn]) : p.hand.slice();
function drawTile(i, back) { const p = G.players[i]; for (; ;) { const t = back ? G.wall.pop() : G.wall.shift(); if (t >= 34) { p.flowers.push(t); back = true; AU.flower(); if (i === 0) toast('摸到花牌「' + tname(t) + '」，補一張！'); continue; } return t; } }
const ask = () => new Promise(r => { G.resolve = r; });
const answer = v => { const r = G.resolve; G.resolve = null; if (r) r(v); };

/* ---------- AI ---------- */
function tileScore(c, t, j) {
  let v = 0; const n = c[t];
  if (n >= 3) v += 7; else if (n === 2) v += 4;
  if (t < 27) { const k = numOf(t); if (k > 0 && c[t - 1]) v += 3; if (k < 8 && c[t + 1]) v += 3; if (k > 1 && c[t - 2]) v += 1.4; if (k < 7 && c[t + 2]) v += 1.4; if (k === 0 || k === 8) v -= .4; if (k >= 2 && k <= 6) v += .4; }
  else if (t >= 31 || t === 27 + G.quan || t === 27 + windOf(j)) v += .6;
  return v;
}
function pickDiscard(j, tiles, noise) {
  const p = G.players[j], c = counts(tiles), mt = mTiles(p); let best = null, bs = -1e9, info = {};
  for (const t of new Set(tiles)) {
    const rest = tiles.slice(); rest.splice(rest.indexOf(t), 1);
    let s = -tileScore(c, t, j); const w = waitsOf(rest, p.melds.length, mt);
    if (w.length) s += 30 + w.reduce((a, x) => a + (4 - counts(rest.concat(mt, G.players.flatMap(q => q.discards)))[x]), 0) * 3;
    if (noise) s += Math.random() * 1.3;
    if (s > bs) { bs = s; best = t; info = { waits: w }; }
  }
  return { t: best, waits: info.waits };
}
const chiOpts = (hand, t) => { if (t >= 27) return []; const c = counts(hand), n = numOf(t), o = []; if (n >= 2 && c[t - 2] && c[t - 1]) o.push([t - 2, t - 1]); if (n >= 1 && n <= 7 && c[t - 1] && c[t + 1]) o.push([t - 1, t + 1]); if (n <= 6 && c[t + 1] && c[t + 2]) o.push([t + 1, t + 2]); return o; };
const canRon = (j, t) => isWinTiles(G.players[j].hand.concat([t]), G.players[j].melds.length);
function botClaim(j, t, from) {
  const p = G.players[j], c = counts(p.hand);
  if (c[t] >= 2) { const good = t >= 31 || t === 27 + G.quan || t === 27 + windOf(j); if (Math.random() < (good ? .9 : .22)) return { k: 'pon' }; }
  if (j === (from + 1) % 4) { const o = chiOpts(p.hand, t); if (o.length && Math.random() < .2) return { k: 'chi', opt: pick(o) }; }
  return null;
}

/* ---------- 主迴圈 ---------- */
async function run(id) {
  while (G.id === id) {
    const i = G.turn, p = G.players[i];
    if (!G.skipDraw) {
      if (G.wall.length <= 16) return endDraw(id);
      p.drawn = drawTile(i, false); G.gangshang = false; G.fresh = true; render(); AU.draw(); await sleep(i === 0 ? 120 : 450);
      if (G.id !== id) return;
    }
    G.skipDraw = false;
    let t;
    for (; ;) {
      const canWin = p.drawn != null && isWinTiles(handOf(p), p.melds.length);
      if (i === 0) {
        G.phase = 'act'; G.opts = { win: canWin, kans: kanOptions(p) }; coachTurn(canWin); render();
        const a = await ask(); if (G.id !== id) return; G.phase = ''; G.hint = null;
        if (a.k === 'win') return winRound(0, p.drawn, true, null);
        if (a.k === 'kan') { doKan(0, a); callfx('槓!'); AU.call(); AU.say('槓'); p.drawn = drawTile(0, true); G.gangshang = true; G.fresh = true; render(); await sleep(400); continue; }
        t = discardUser(a);
      } else {
        if (canWin) return winRound(i, p.drawn, true, null);
        const all = handOf(p), d = pickDiscard(i, all, true).t; all.splice(all.indexOf(d), 1); p.hand = all.sort((a, b) => a - b); p.drawn = null; p.discards.push(d); G.last = { t: d, from: i }; t = d;
      }
      break;
    }
    G.last = { t, from: i }; G.fresh = false; render(); AU.place(); if (i !== 0) AU.say(tname(t), .95);
    await sleep(i === 0 ? 350 : 500); if (G.id !== id) return;
    const res = await resolveClaims(i, t, id); if (G.id !== id) return;
    if (res === 'win') return;
    if (res) { G.turn = res.by; G.skipDraw = true; render(); await sleep(350); continue; }
    G.turn = (i + 1) % 4;
  }
}
function discardUser(a) {
  const p = G.players[0]; let t;
  if (a.fromDrawn) { t = p.drawn; p.drawn = null; } else { t = p.hand.splice(a.idx, 1)[0]; if (p.drawn != null) { p.hand.push(p.drawn); p.drawn = null; } }
  p.hand.sort((x, y) => x - y); p.discards.push(t); G.last = { t, from: 0 }; return t;
}
function kanOptions(p) {
  const all = handOf(p), c = counts(all), o = [];
  for (let t = 0; t < 34; t++) if (c[t] === 4) o.push({ k: 'kan', kind: 'an', t });
  for (const m of p.melds) if (m.type === 'pon' && c[m.t] >= 1) o.push({ k: 'kan', kind: 'add', t: m.t });
  return o;
}
function doKan(i, a) {
  const p = G.players[i], all = handOf(p);
  if (a.kind === 'an') { for (let k = 0; k < 4; k++) all.splice(all.indexOf(a.t), 1); p.melds.push({ type: 'kan', t: a.t, tiles: [a.t, a.t, a.t, a.t], closed: true }); }
  else { all.splice(all.indexOf(a.t), 1); const m = p.melds.find(m => m.type === 'pon' && m.t === a.t); m.type = 'kan'; m.tiles = [a.t, a.t, a.t, a.t]; }
  p.hand = all.sort((x, y) => x - y); p.drawn = null;
}
async function resolveClaims(from, t, id) {
  const order = [1, 2, 3].map(k => (from + k) % 4);
  const rons = order.filter(j => canRon(j, t));
  if (rons.includes(0)) {
    G.phase = 'claim'; G.claim = { t, from, win: true, ...claimOpts(0, t, from) }; G.coach = `${SEAT[from]}打的 <b>${tname(t)}</b> 你可以胡！`; render(); const a = await ask(); G.phase = ''; if (G.id !== id) return;
    if (a.k === 'win') { G.players[from].discards.pop(); winRound(0, t, false, from); return 'win'; }
  }
  const br = rons.find(j => j !== 0); if (br != null) { G.players[from].discards.pop(); winRound(br, t, false, from); return 'win'; }
  const o0 = claimOpts(0, t, from);
  if (o0.pon || o0.kan || o0.chi.length) {
    G.phase = 'claim'; G.claim = { t, from, win: false, ...o0 }; G.coach = `${SEAT[from]}打出 <b>${tname(t)}</b>，你可以：${[o0.kan && '槓', o0.pon && '碰', o0.chi.length && '吃'].filter(Boolean).join('、')}。<span class="note">（不想要就按「過」）</span>`; render();
    const a = await ask(); G.phase = ''; if (G.id !== id) return;
    if (a.k !== 'pass') { applyClaim(0, from, t, a); return { by: 0 }; }
  }
  for (const j of order) { if (j === 0) continue; const b = botClaim(j, t, from); if (b) { applyClaim(j, from, t, b); return { by: j }; } }
  return null;
}
function claimOpts(j, t, from) { const p = G.players[j], c = counts(p.hand); const isUp = j === (from + 1) % 4; return { pon: c[t] >= 2, kan: c[t] >= 3 && !isUp, chi: j === (from + 1) % 4 ? chiOpts(p.hand, t) : [] }; }
function applyClaim(j, from, t, a) {
  const p = G.players[j], rm = x => p.hand.splice(p.hand.indexOf(x), 1); G.players[from].discards.pop();
  if (a.k === 'pon') { rm(t); rm(t); p.melds.push({ type: 'pon', t, tiles: [t, t, t], closed: false }); }
  else if (a.k === 'kan') { rm(t); rm(t); rm(t); p.melds.push({ type: 'kan', t, tiles: [t, t, t, t], closed: false }); }
  else { a.opt.forEach(rm); const tiles = sortT([t, ...a.opt]); p.melds.push({ type: 'chi', t: tiles[0], tiles, closed: false }); }
  const word = { pon: '碰', kan: '槓', chi: '吃' }[a.k]; callfx(word + '!'); AU.call(); AU.say(word); G.last = null;
  if (a.k === 'kan') { p.drawn = drawTile(j, true); G.gangshang = true; G.fresh = true; }
  p.hand.sort((x, y) => x - y);
}

/* ---------- 教練 ---------- */
function coachTurn(canWin) {
  const p = G.players[0], all = handOf(p);
  if (canWin) { G.coach = '<b>你胡了！</b>按下「自摸」！'; return; }
  const r = pickDiscard(0, all, false);
  if (r.waits.length) G.coach = `打 <b>${tname(r.t)}</b> 就<b class="cyan">聽牌</b>了！等：<b class="gold">${r.waits.map(tname).join('、')}</b>`;
  else G.coach = `目前還沒聽牌。建議先打 <b>${tname(r.t)}</b>（最孤立的牌）。把滑鼠移到牌上看看「打這張會聽什麼」。`;
  G.suggest = r.t;
}

/* ---------- 結算 ---------- */
function winRound(w, tile, zimo, from) {
  if (G.over) return; G.over = true; G.phase = 'over';
  const p = G.players[w], conc = zimo ? handOf(p) : p.hand.concat([tile]);
  const r = scoreHand({ melds: p.melds.map(m => ({ type: m.type, closed: m.closed, t: m.t })), concealed: conc, win: tile, zimo, dealer: w === G.dealer, lian: w === G.dealer ? G.lian : 0, quan: G.quan, men: windOf(w), flowers: p.flowers, flags: { haidi: G.wall.length <= 16, gangshang: zimo && G.gangshang } });
  const d = payout({ base: G.base, per: G.per, tai: r.base, winner: w, payer: zimo ? null : from, dealer: G.dealer, lian: G.lian });
  d.forEach((v, i) => G.net[i] += v); S.st.games++; if (w === 0) S.st.wins++; S.st.net += d[0]; save();
  if (S.st.wins >= 1) setStar('s6', 'win', S.st.wins >= 5 ? 3 : S.st.wins >= 3 ? 2 : 1);
  render();
  const me = w === 0, dealerPays = !me && (G.dealer === w ? 0 : (zimo || from === G.dealer || true) ? 0 : 0);
  const rest = sortT(conc.filter((_, i) => i !== conc.indexOf(tile)));
  const modal = document.createElement('div'); modal.className = 'modal';
  modal.innerHTML = `<div class="panel"><div class="note">${zimo ? '自摸' : SEAT[from] + '放槍'}</div><h2 class="serif">${me ? '胡牌！' : SEAT[w] + ' 胡了'}</h2>
  <div class="row" style="justify-content:center;gap:8px;--tw:clamp(20px,4vw,34px);margin:10px 0">${p.melds.map(m => `<div class="group">${m.type === 'kan' && m.closed ? T(0, { back: 1 }) + T(m.t) + T(m.t) + T(0, { back: 1 }) : TS(m.tiles)}</div>`).join('')}<div class="group">${TS(rest)}</div><div class="group" style="border-color:var(--gold)">${T(tile, { cls: 'hint' })}</div></div>
  ${p.flowers.length ? `<div class="row" style="justify-content:center;--tw:24px">${TS(p.flowers)}</div>` : ''}
  <div class="bd" id="bd">${r.items.length ? '' : '<div>無台（平胡以外沒有任何台）<b>0</b></div>'}</div>
  <div class="note" id="nt"></div><div class="pay" id="pay"></div>
  <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:10px"><button class="btn pri" id="nr"> 下一局</button><button class="btn" id="qt">結束</button></div></div>`;
  document.body.appendChild(modal);
  const bd = $('#bd', modal);
  r.items.forEach((it, k) => setTimeout(() => { bd.insertAdjacentHTML('beforeend', `<div><span>${it.key} <span class="note">${it.desc}</span></span><b>${it.tai} 台</b></div>`); AU.tick(k); }, 500 + k * 380));
  const T2 = 500 + r.items.length * 380 + 300;
  setTimeout(() => {
    bd.insertAdjacentHTML('beforeend', `<div class="tot"><span>合計</span><b>${r.total} 台</b></div>`);
    const extra = (!me || true) && w !== G.dealer && (zimo || from === G.dealer) ? `<br>莊家（連 ${G.lian}）那一份多算 ${1 + 2 * G.lian} 台` : '';
    $('#nt', modal).innerHTML = `底 ${G.base} / 台 ${G.per}｜基本 ${r.base} 台${extra}`;
    $('#pay', modal).innerHTML = d.map((v, i) => `<div class="${v > 0 ? 'plus' : v < 0 ? 'minus' : ''}">${SEAT[i]}<br><span style="font-size:22px">${v > 0 ? '+' : ''}${v || '—'}</span><br><span class="note">累計 ${money(G.net[i])}</span></div>`).join('');
    if (me) { AU.win(); callfx('胡!'); AU.say('胡了！'); FX.rain(160); FX.fireworks(); setTimeout(() => AU.coin(), 700); } else { AU.lose(); AU.say(SEAT[w] + '胡了'); }
    if (me && r.total >= 8) toast('大牌！' + r.total + ' 台');
    gain(me ? 25 + r.total * 2 : 6);
  }, T2);
  $('#nr', modal).onclick = () => { modal.remove(); if (w === G.dealer) G.lian++; else { G.dealer = (G.dealer + 1) % 4; G.lian = 0; G.rot++; G.quan = Math.floor(G.rot / 4) % 4; } newRound(G.el); };
  $('#qt', modal).onclick = () => { modal.remove(); G.id++; gameSetup(G.el); };
}
function endDraw(id) {
  if (G.over) return; G.over = true; G.phase = 'over'; AU.lose(); render();
  const modal = document.createElement('div'); modal.className = 'modal';
  modal.innerHTML = `<div class="panel"><h2 class="serif">流局</h2><p>牌山摸完了，沒有人胡。莊家連莊（連 ${G.lian + 1}）。</p><button class="btn pri" id="nr"> 下一局</button> <button class="btn" id="qt">結束</button></div>`;
  document.body.appendChild(modal);
  $('#nr', modal).onclick = () => { modal.remove(); G.lian++; newRound(G.el); };
  $('#qt', modal).onclick = () => { modal.remove(); G.id++; gameSetup(G.el); };
}

/* ---------- 畫面 ---------- */
function seatHTML(i, pos) {
  const p = G.players[i], n = p.hand.length + (p.drawn != null ? 1 : 0);
  const backs = Array.from({ length: Math.min(n, pos === 'top' ? 17 : 5) }, () => T(0, { back: 1 })).join('');
  const meld = p.melds.map(m => `<div class="group" style="padding:2px 3px">${m.type === 'kan' && m.closed ? T(0, { back: 1 }) + T(m.t) + T(m.t) + T(0, { back: 1 }) : TS(m.tiles)}</div>`).join('');
  return `<div class="seat pos-${pos} ${G.turn === i && !G.over ? 'turn' : ''}"><div class="who">${SEAT[i]}・${WIND[windOf(i)]}${i === G.dealer ? '・莊' : ''} <span class="${G.net[i] >= 0 ? '' : 'red'}">${money(G.net[i])}</span></div>
  <div class="fl">${TS(p.flowers)}</div><div class="melds">${meld}</div><div class="backs">${backs}</div><div class="note">${n} 張</div></div>`;
}
function render() {
  const el = $('#gwrap'); if (!el) return;
  const me = G.players[0], act = G.phase === 'act';
  const river = i => { const ds = G.players[i].discards, last = G.last && G.last.from === i ? ds.length - 1 : -1; return `<div class="river"><div class="lab">${SEAT[i]}</div>${ds.map((t, k) => T(t, { cls: k === last ? 'last' : '' })).join('')}</div>`; };
  const hint = G.hint, hand = me.hand.map((t, i) => T(t, { click: act, cls: hint && hint.kind === 'h' && hint.idx === i ? 'hint' : '', attr: `data-idx="${i}"` })).join('');
  const dr = me.drawn != null ? T(me.drawn, { click: act, cls: 'drawn ' + (G.fresh ? 'new ' : '') + (hint && hint.kind === 'd' ? 'hint' : ''), attr: 'data-d="1"' }) : '';
  let acts = '';
  if (G.phase === 'act') {
    acts += `<button class="btn ${G.opts.win ? 'red' : ''}" data-a="win" ${G.opts.win ? '' : 'style="opacity:.55"'}>胡牌${G.opts.win ? '（自摸）' : ''}</button>`;
    G.opts.kans.forEach((k, ix) => acts += `<button class="btn cy" data-a="kan" data-ix="${ix}">${k.kind === 'an' ? '暗槓' : '加槓'} ${tname(k.t)}</button>`);
    acts += `<button class="btn" data-a="hint">提示</button>`;
  } else if (G.phase === 'claim') {
    const c = G.claim;
    if (c.win) acts += `<button class="btn red" data-a="win">胡！</button>`;
    if (c.kan) acts += `<button class="btn cy" data-a="kan">槓（你有 3 張${tname(c.t)}）</button>`;
    if (c.pon) acts += `<button class="btn pri" data-a="pon">碰（你有 ${counts(G.players[0].hand)[c.t]} 張${tname(c.t)}）</button>`;
    c.chi.forEach((o, ix) => acts += `<button class="btn cy" data-a="chi" data-ix="${ix}">吃 ${sortT([c.t, ...o]).map(tname).join('')}</button>`);
    acts += `<button class="btn" data-a="pass">過</button>`;
  } else if (!G.over) acts = `<span class="muted">${SEAT[G.turn]}思考中…</span>`;
  const coach = G.coachOn ? `<div class="coach"><span class="av"></span><div id="coachtxt">${G.phase === 'act' || G.phase === 'claim' ? G.coach : '教練：觀察對手的打牌，想想你的牌要怎麼走。'}<div id="wtip" class="note"></div></div></div>` : '';
  el.innerHTML = `<div class="felt table">
    <div class="info"><span><span class="pill">${WIND[G.quan]}圈</span> <span class="pill">莊：${SEAT[G.dealer]}${G.lian ? `（連 ${G.lian}）` : ''}</span> <span class="pill cy">牌山剩 ${Math.max(0, G.wall.length - 16)}</span></span><span><span class="pill">底${G.base}/台${G.per}</span> <span class="pill ${G.net[0] >= 0 ? 'cy' : 'rd'}">你 ${money(G.net[0])}</span></span></div>
    ${seatHTML(2, 'top')}${seatHTML(3, 'left')}<div class="center"><div class="rv rv-top">${river(2)}</div><div class="rv rv-left">${river(3)}</div><div class="rv-mid">牌山剩<br><b>${Math.max(0, G.wall.length - 16)}</b></div><div class="rv rv-right">${river(1)}</div><div class="rv rv-me">${river(0)}</div></div>${seatHTML(1, 'right')}
    <div class="pos-me seat ${G.turn === 0 && !G.over ? 'turn' : ''}" style="width:100%"><div class="who">你・${WIND[windOf(0)]}${G.dealer === 0 ? '・莊' : ''}　<span>花牌：${me.flowers.length ? TS(me.flowers) : '無'}</span></div>
    <div class="mymelds">${me.melds.map(m => `<div class="group">${m.type === 'kan' && m.closed ? T(0, { back: 1 }) + T(m.t) + T(m.t) + T(0, { back: 1 }) : TS(m.tiles)}</div>`).join('')}</div>
    <div class="myhand" id="myhand">${hand}${dr}</div></div></div>
    <div class="actions" id="acts">${acts}</div>${coach}`;
  G.fresh = false;
  const key = G.phase + (G.claim ? G.claim.t + ':' + G.claim.from : '') + G.turn + me.hand.length + (me.drawn ?? '');
  if ((G.phase === 'act' || G.phase === 'claim') && G.lastKey !== key) {
    G.lastKey = key; AU.tick(4); const a = $('#acts'); if (a) { a.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); a.classList.remove('flash'); void a.offsetWidth; a.classList.add('flash'); }
  }
}
document.addEventListener('click', e => {
  const w = $('#gwrap'); if (!w || !w.contains(e.target)) return;
  const tl = e.target.closest('.tile.click');
  if (tl && G.phase === 'act') { AU.clack(); return answer(tl.dataset.d ? { k: 'discard', fromDrawn: true } : { k: 'discard', idx: +tl.dataset.idx }); }
  const b = e.target.closest('[data-a]'); if (!b) return; AU.click();
  const a = b.dataset.a;
  if (a === 'hint') {
    const p = G.players[0], r = pickDiscard(0, handOf(p), false);
    if (p.drawn === r.t) G.hint = { kind: 'd' }; else G.hint = { kind: 'h', idx: p.hand.indexOf(r.t) };
    render(); return AU.good();
  }
  if (G.phase === 'act') { if (a === 'win') { if (G.opts.win) return answer({ k: 'win' }); AU.bad(); return toast('還沒胡！亂喊「詐胡」要賠三家。胡牌 = 5 組 + 1 對'); } if (a === 'kan') return answer(G.opts.kans[+b.dataset.ix]); }
  if (G.phase === 'claim') {
    if (a === 'chi') return answer({ k: 'chi', opt: G.claim.chi[+b.dataset.ix] });
    return answer({ k: a });
  }
});
document.addEventListener('mouseover', e => {
  const tl = e.target.closest('#myhand .tile'); if (!tl || G.phase !== 'act' || !G.coachOn) return;
  const p = G.players[0], all = handOf(p), t = +tl.dataset.t, rest = all.slice(); rest.splice(rest.indexOf(t), 1);
  const w = waitsOf(rest, p.melds.length, mTiles(p)), tip = $('#wtip');
  if (tip) tip.innerHTML = `打 <b>${tname(t)}</b> ${w.length ? `聽牌！等 <b class="gold">${w.map(tname).join('、')}</b>` : '還沒聽牌'}`;
});
