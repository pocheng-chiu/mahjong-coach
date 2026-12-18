/* 麻將引擎：牌編碼、胡牌判斷、聽牌、台數計算、隨機牌型產生（台灣 16 張麻將）
 * 牌編碼：0-8 萬｜9-17 筒｜18-26 條｜27-30 東南西北｜31 中 32 發 33 白｜34-37 春夏秋冬｜38-41 梅蘭菊竹
 */
const NUMCH = ['一','二','三','四','五','六','七','八','九'];
const HONOR_NAMES = ['東風','南風','西風','北風','紅中','發財','白板'];
const FLOWER_NAMES = ['春','夏','秋','冬','梅','蘭','菊','竹'];
const suitOf = t => t < 27 ? (t / 9 | 0) : (t < 34 ? 3 : 4);   // 0萬 1筒 2條 3字 4花
const numOf = t => t % 9;                                      // 0-8
const isHonor = t => t >= 27 && t < 34;
const isFlower = t => t >= 34;
function tname(t) {
  if (t < 9) return NUMCH[t] + '萬';
  if (t < 18) return NUMCH[t - 9] + '筒';
  if (t < 27) return NUMCH[t - 18] + '條';
  if (t < 34) return HONOR_NAMES[t - 27];
  return FLOWER_NAMES[t - 34];
}
// 迷你記法："123m456p789s11z" ; f=花
function P(s) {
  const out = [], re = /(\d+)([mpszf])/g; let m;
  while ((m = re.exec(s))) { const b = { m: 0, p: 9, s: 18, z: 27, f: 34 }[m[2]]; for (const d of m[1]) out.push(b + (+d) - 1); }
  return out;
}
const sortT = a => a.slice().sort((x, y) => x - y);
function counts(arr) { const c = new Array(34).fill(0); for (const t of arr) if (t < 34) c[t]++; return c; }
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* 拆牌：回傳所有「need 組面子 + 1 對」的拆法。 set = ['s'|'t', 起始牌] */
function decomp(c, need) {
  const res = [], sets = [];
  function rec(i, pair) {
    while (i < 34 && c[i] === 0) i++;
    if (i >= 34) { if (pair >= 0 && sets.length === need) res.push({ sets: sets.slice(), pair }); return; }
    if (sets.length > need) return;
    if (c[i] >= 3) { c[i] -= 3; sets.push(['t', i]); rec(i, pair); sets.pop(); c[i] += 3; }
    if (i < 27 && i % 9 <= 6 && c[i + 1] > 0 && c[i + 2] > 0) {
      c[i]--; c[i + 1]--; c[i + 2]--; sets.push(['s', i]); rec(i, pair); sets.pop(); c[i]++; c[i + 1]++; c[i + 2]++;
    }
    if (pair < 0 && c[i] >= 2) { c[i] -= 2; rec(i, i); c[i] += 2; }
  }
  rec(0, -1);
  return res;
}
function isWinTiles(tiles, meldCount = 0) {
  if (tiles.length !== (5 - meldCount) * 3 + 2) return false;
  return decomp(counts(tiles), 5 - meldCount).length > 0;
}
/* 聽牌：hand 為「少一張」的牌（16-3m 張）。 meldTiles 為已露出的牌（用來算每種牌剩幾張）。 */
function waitsOf(hand, meldCount = 0, meldTiles = []) {
  const seen = counts(hand.concat(meldTiles)), out = [];
  if (hand.length !== (5 - meldCount) * 3 + 1) return out;
  const c = counts(hand);
  for (let t = 0; t < 34; t++) {
    if (seen[t] >= 4) continue;
    c[t]++;
    if (decomp(c, 5 - meldCount).length) out.push(t);
    c[t]--;
  }
  return out;
}

/* ---------------- 台數計算 ----------------
 * o = { melds:[{type:'chi'|'pon'|'kan', closed:bool, t:起始牌或牌}], concealed:[...含胡的那張], win, zimo,
 *       dealer, lian, quan(0-3), men(0-3), flowers:[...], flags:{haidi,gangshang,qiangkan} }
 * 回傳 {items:[{key,name,tai,desc,dz}], total, base(不含莊/連莊), sets, pair} 或 null(沒胡)
 */
function scoreHand(o) {
  const melds = o.melds || [], m = melds.length, need = 5 - m;
  if (o.concealed.length !== need * 3 + 2) return null;
  const ds = decomp(counts(o.concealed), need);
  if (!ds.length) return null;
  let best = null;
  for (const d of ds) {
    const locs = [];
    d.sets.forEach((s, i) => { if (s[0] === 't' ? s[1] === o.win : (o.win >= s[1] && o.win <= s[1] + 2)) locs.push(i); });
    if (d.pair === o.win) locs.push(-1);
    if (!locs.length) locs.push(-2);
    for (const loc of locs) {
      const r = evalStruct(o, d, loc);
      if (!best || r.total > best.total) best = r;
    }
  }
  return best;
}
function evalStruct(o, d, loc) {
  const melds = o.melds || [];
  const sets = [];
  for (const mm of melds) sets.push({ k: mm.type === 'chi' ? 's' : mm.type === 'pon' ? 't' : 'k', t: mm.t, open: !mm.closed });
  d.sets.forEach((s, i) => {
    let open = false;
    if (i === loc && s[0] === 't' && !o.zimo) open = true;   // 放槍胡的刻子算明刻
    sets.push({ k: s[0], t: s[1], open, win: i === loc });
  });
  const items = [];
  const add = (key, tai, desc, dz) => items.push({ key, name: key, tai, desc, dz: !!dz });
  const quan = o.quan || 0, men = o.men || 0, flowers = o.flowers || [], flags = o.flags || {};
  const menzen = melds.every(mm => mm.closed);

  if (o.dealer) { add('莊家', 1, '你是莊家', true); if (o.lian > 0) add('連莊', 2 * o.lian, `連莊 ${o.lian} 拉 ${o.lian}`, true); }
  if (menzen) add('門清', 1, '沒有吃、碰、明槓');
  if (o.zimo) add('自摸', 1, '自己摸到的牌胡');
  if (menzen && o.zimo) add('不求人', 1, '門清 + 自摸（合計「門清一摸三」= 3 台）');
  if (melds.length === 5 && melds.every(mm => !mm.closed) && !o.zimo) add('全求人', 2, '5 組全是吃碰槓，單吊胡別人打的牌');

  let wind = 0, dragon = 0, trip = 0, kan = 0, an = 0, seq = 0;
  for (const s of sets) {
    if (s.k === 's') { seq++; continue; }
    trip++; if (s.k === 'k') kan++;
    if (!s.open) an++;
    if (s.t >= 27 && s.t <= 30) { wind++; if (s.t === 27 + quan) add('圈風', 1, '圈風（' + HONOR_NAMES[quan][0] + '）刻子'); if (s.t === 27 + men) add('門風', 1, '門風（' + HONOR_NAMES[men][0] + '）刻子'); }
    if (s.t >= 31) { dragon++; add(HONOR_NAMES[s.t - 27], 1, '三元牌刻子'); }
  }
  // 花牌
  const own = flowers.filter(f => (f - 34) % 4 === men).length;
  if (own) add('正花', own, `自己座位的花牌 ×${own}`);
  const seasons = [34, 35, 36, 37].every(f => flowers.includes(f)), gents = [38, 39, 40, 41].every(f => flowers.includes(f));
  if (seasons || gents) add('花槓', 2 * ((seasons ? 1 : 0) + (gents ? 1 : 0)), '集滿春夏秋冬或梅蘭菊竹');
  if (flowers.length === 8) add('八仙過海', 8, '8 張花牌全收');

  // 平胡
  if (seq === 5 && !isHonor(d.pair) && flowers.length === 0) {
    const w = sets.find(s => s.win);
    if (w && w.k === 's') {
      const a = numOf(w.t);
      if ((o.win === w.t && a <= 5) || (o.win === w.t + 2 && a >= 1)) add('平胡', 2, '全順子、無字牌、無花、聽兩面');
    }
  }
  if (trip === 5) add('碰碰胡', 4, '5 組全是刻子（含槓）');
  // 色
  const suitSet = new Set(); let hon = false;
  for (const s of sets) { if (isHonor(s.t)) hon = true; else suitSet.add(suitOf(s.t)); }
  if (isHonor(d.pair)) hon = true; else suitSet.add(suitOf(d.pair));
  if (suitSet.size === 0) add('字一色', 16, '全部都是字牌');
  else if (suitSet.size === 1) { if (hon) add('混一色', 4, '一種花色 + 字牌'); else add('清一色', 8, '只有一種花色，沒有字牌'); }
  // 大小三元、四喜
  if (dragon === 3) add('大三元', 8, '中發白三組刻子');
  else if (dragon === 2 && d.pair >= 31) add('小三元', 4, '兩組三元刻子 + 三元眼');
  if (wind === 4) add('大四喜', 16, '東南西北四組刻子');
  else if (wind === 3 && d.pair >= 27 && d.pair <= 30) add('小四喜', 8, '三組風刻 + 風眼');
  // 暗刻、槓
  if (an === 5) add('五暗刻', 8, '5 組全是暗刻'); else if (an === 4) add('四暗刻', 5, '4 組暗刻'); else if (an === 3) add('三暗刻', 2, '3 組暗刻（放槍胡的刻子算明刻）');
  if (kan === 4) add('四槓子', 8, '四組槓'); else if (kan === 3) add('三槓子', 2, '三組槓');
  if (flags.haidi) add(o.zimo ? '海底撈月' : '河底撈魚', 1, o.zimo ? '摸最後一張牌自摸胡' : '胡最後一張打出的牌');
  if (flags.gangshang) add('槓上開花', 1, '槓牌後補的牌自摸胡');
  if (flags.qiangkan) add('搶槓', 1, '別人加槓時搶他的牌胡');

  const total = items.reduce((a, b) => a + b.tai, 0);
  const base = items.filter(i => !i.dz).reduce((a, b) => a + b.tai, 0);
  return { items, total, base, sets, pair: d.pair, loc };
}

/* 付錢：回傳 4 人的輸贏。 payer=null 代表自摸（三家付） */
function payout({ base, per, tai, winner, payer, dealer, lian }) {
  const dz = 1 + 2 * (lian || 0), d = [0, 0, 0, 0];
  const owe = p => base + per * (tai + ((winner === dealer || p === dealer) ? dz : 0));
  if (payer == null) { for (let p = 0; p < 4; p++) if (p !== winner) { const v = owe(p); d[p] -= v; d[winner] += v; } }
  else { const v = owe(payer); d[payer] -= v; d[winner] += v; }
  return d;
}

/* ---------------- 隨機牌型產生器 ---------------- */
// 回傳 { sets:[{k:'s'|'t'|'k', t, open, closedKan}], pair }
function genStructure(mode = 'plain') {
  for (let tries = 0; tries < 200; tries++) {
    const avail = new Array(34).fill(4);
    const take = (t, n) => { if (avail[t] < n) return false; avail[t] -= n; return true; };
    const suitPick = rnd(3);
    const pool = [];
    for (let t = 0; t < 34; t++) {
      if (mode === 'qing') { if (suitOf(t) === suitPick) pool.push(t); }
      else if (mode === 'hun') { if (suitOf(t) === suitPick || isHonor(t)) pool.push(t); }
      else if (mode === 'zi') { if (isHonor(t)) pool.push(t); }
      else if (mode === 'pinghu') { if (t < 27) pool.push(t); }
      else pool.push(t);
    }
    const sets = []; let ok = true;
    const forced = [];
    if (mode === 'yuan') { forced.push(31, 32); if (Math.random() < .35) forced.push(33); }
    if (mode === 'feng') { forced.push(27 + rnd(4)); if (Math.random() < .5) forced.push(27 + rnd(4)); }
    for (const t of forced) { if (sets.some(s => s.t === t)) continue; if (!take(t, 3)) { ok = false; break; } sets.push({ k: 't', t }); }
    if (!ok) continue;
    while (sets.length < 5) {
      const t = pick(pool);
      let kind;
      if (mode === 'pengpeng' || mode === 'zi' || isHonor(t)) kind = 't';
      else if (mode === 'pinghu') kind = 's';
      else kind = Math.random() < .6 ? 's' : 't';
      if (kind === 's') { if (numOf(t) > 6 || !pool.includes(t + 1) || !pool.includes(t + 2)) continue; if (avail[t] < 1 || avail[t + 1] < 1 || avail[t + 2] < 1) continue; avail[t]--; avail[t + 1]--; avail[t + 2]--; sets.push({ k: 's', t }); }
      else { if (!take(t, 3)) continue; sets.push({ k: 't', t }); }
    }
    let pair = -1;
    for (let i = 0; i < 30; i++) {
      let t = pick(pool);
      if (mode === 'yuan' && Math.random() < .5) t = 33;
      if (isHonor(t) && mode === 'pinghu') continue;
      if (take(t, 2)) { pair = t; break; }
    }
    if (pair < 0) continue;
    return { sets: shuffle(sets), pair, avail };
  }
  return genStructure('plain');
}
function structTiles(st) {
  const out = [];
  for (const s of st.sets) { if (s.k === 's') out.push(s.t, s.t + 1, s.t + 2); else if (s.k === 't') out.push(s.t, s.t, s.t); else out.push(s.t, s.t, s.t, s.t); }
  out.push(st.pair, st.pair);
  return out;
}

/* 產生「算台題」：回傳題目 context 與引擎算出的答案 */
function genTaiPuzzle(level = 1) {
  const modes = level <= 1 ? ['plain', 'pinghu', 'pengpeng', 'plain'] : ['plain', 'pinghu', 'pengpeng', 'hun', 'qing', 'yuan', 'feng', 'plain', 'zi'];
  for (let tries = 0; tries < 300; tries++) {
    const mode = pick(modes);
    const st = genStructure(mode);
    const openN = mode === 'qing' || mode === 'pinghu' ? (Math.random() < .6 ? 0 : rnd(3)) : (Math.random() < .45 ? 0 : rnd(4));
    const idx = shuffle(st.sets.map((_, i) => i));
    const melds = [], conc = [];
    idx.forEach((si, n) => {
      const s = st.sets[si];
      if (n < openN && (mode !== 'zi')) {
        if (s.k === 's') melds.push({ type: 'chi', closed: false, t: s.t });
        else if (st.avail[s.t] > 0 && Math.random() < .2) { st.avail[s.t]--; melds.push({ type: 'kan', closed: false, t: s.t }); }
        else melds.push({ type: 'pon', closed: false, t: s.t });
      } else if (s.k === 't' && st.avail[s.t] > 0 && Math.random() < .1 && level > 1) {
        st.avail[s.t]--; melds.push({ type: 'kan', closed: true, t: s.t });
      } else {
        if (s.k === 's') conc.push(s.t, s.t + 1, s.t + 2); else conc.push(s.t, s.t, s.t);
      }
    });
    conc.push(st.pair, st.pair);
    const win = pick(conc);
    const zimo = Math.random() < .5;
    const dealer = Math.random() < .22;
    const lian = dealer && Math.random() < .4 && level > 1 ? 1 + rnd(2) : 0;
    const quan = rnd(4), men = dealer ? 0 : 1 + rnd(3);
    let flowers = [];
    if (mode !== 'pinghu' && Math.random() < .6) {
      const all = shuffle([34, 35, 36, 37, 38, 39, 40, 41]);
      const nF = 1 + rnd(3);
      flowers = all.slice(0, nF);
      if (Math.random() < .5) { const own = [34 + men, 38 + men]; flowers = shuffle(Array.from(new Set(own.concat(flowers)))).slice(0, nF + 1); }
    }
    const o = { melds, concealed: conc, win, zimo, dealer, lian, quan, men, flowers, flags: {} };
    const r = scoreHand(o);
    if (!r) continue;
    if (r.base + (dealer ? 1 : 0) < 1) continue;       // 沒台的牌不出
    if (mode === 'pinghu' && !r.items.some(i => i.key === '平胡') && Math.random() < .7) continue;
    return { o, result: r, mode };
  }
  return null;
}
if (typeof module !== 'undefined') module.exports = { P, decomp, counts, isWinTiles, waitsOf, scoreHand, payout, genStructure, structTiles, genTaiPuzzle, tname, suitOf, numOf, isHonor, shuffle };
