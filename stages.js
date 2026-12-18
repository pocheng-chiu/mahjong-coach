/* 關卡 1~5、7 */
const GRP = n => ['#ff6b7a', '#ffb347', '#ffe36b', '#5bff9f', '#5bd0ff', '#c28bff'][n % 6];
const nameLab = (t) => tname(t);
function setLab(s) { // 面子標籤：['s',3] -> 456萬
  const [k, t] = s; if (isHonor(t)) return tname(t) + '×3';
  const sn = ['萬', '筒', '條'][suitOf(t)], n = numOf(t) + 1;
  return k === 's' ? `${n}${n + 1}${n + 2}${sn}` : `${n}${n}${n}${sn}`;
}
const pairLab = t => isHonor(t) ? tname(t) + '×2' : `${numOf(t) + 1}${numOf(t) + 1}${['萬', '筒', '條'][suitOf(t)]}`;
const decompText = d => d.sets.map(setLab).join('｜') + '｜眼睛 ' + pairLab(d.pair);

/* =============== STAGE 1：認識牌 =============== */
function hookOf(t) {
  if (t === 18) return '⚠️ 一條不是竹子，是一隻<b class="k">小鳥（孔雀）</b>！新手最常看錯的牌。';
  if (t < 9) return '牌面有漢字數字＋<b class="k">「萬」</b>字。' + (t === 0 || t === 8 ? '一、九屬於「老頭牌」，比較難湊順子。' : '');
  if (t < 18) return '像<b class="k">銅錢</b>的圓圈，數圓圈有幾個就是幾筒。' + (t === 9 ? ' 一筒是一個大圓。' : '');
  if (t < 27) return '像<b class="k">竹子</b>的綠色長條，數竹子有幾根就是幾條。';
  if (t === 27) return '東風：<b class="k">莊家的門風</b>。東圈時，碰到東風刻子 +1 台（莊家坐東，東風會 +2 台）。';
  if (t < 31) return `${tname(t)}：風牌共 4 種。若它剛好是「圈風」或你的「門風」，碰/槓一組 <b class="k">+1 台</b>。`;
  if (t === 31) return '紅中：三元牌之一，碰/槓一組 <b class="k">+1 台</b>。三種都碰到就是「大三元」！';
  if (t === 32) return '發財：三元牌之一，碰/槓一組 <b class="k">+1 台</b>。';
  if (t === 33) return '白板：<b class="k">空白（藍框）</b>的牌，三元牌之一，碰/槓一組 <b class="k">+1 台</b>。';
  return `花牌：摸到要<b class="k">立刻亮出來，再從牌尾補一張</b>。花牌不能打、也不算在 16 張裡。若花牌號碼 = 你的座位，+1 台（${t - 34 < 4 ? '春夏秋冬' : '梅蘭菊竹'}的第 ${(t - 34) % 4 + 1} 張，對應${['東', '南', '西', '北'][(t - 34) % 4]}家）。`;
}
VIEWS.s1 = app => stageShell(app, 's1', '一副麻將共 144 張。先認得每一種牌，之後所有關卡都靠它。點任何一張牌，會聽到它的名字！', [
  { name: '📖 學習', run: s1learn },
  { name: '🎮 找牌挑戰', run: (el, c) => s1find(el, c, false) },
  { name: '🎧 聽音找牌', run: (el, c) => s1find(el, c, true) }]);
function s1learn(el) {
  const G = [
    { n: '萬子', c: '9 種 × 4 張 = 36', tiles: [0, 1, 2, 3, 4, 5, 6, 7, 8] },
    { n: '筒子', c: '9 種 × 4 張 = 36', tiles: [9, 10, 11, 12, 13, 14, 15, 16, 17] },
    { n: '條子', c: '9 種 × 4 張 = 36', tiles: [18, 19, 20, 21, 22, 23, 24, 25, 26] },
    { n: '風牌（東南西北）', c: '4 種 × 4 張 = 16', tiles: [27, 28, 29, 30] },
    { n: '三元牌（中發白）', c: '3 種 × 4 張 = 12', tiles: [31, 32, 33] },
    { n: '花牌（春夏秋冬・梅蘭菊竹）', c: '8 種 × 1 張 = 8', tiles: [34, 35, 36, 37, 38, 39, 40, 41] }];
  el.innerHTML = `<div class="card infopanel" id="info"><div>${T(0, { size: 'xl' })}</div><div><h3 class="serif">點一張牌試試</h3><p>點下面任何一張牌，會聽到名字、看到記憶口訣。</p></div></div>
  ${G.map(g => `<h2 class="sec serif">${g.n} <span class="pill">${g.c}</span></h2><div class="card"><div class="tilegrid" style="--tw:clamp(36px,8vw,58px)">${TS(g.tiles, { click: 1 })}</div></div>`).join('')}
  <div class="tip ok"><b>總共 = 108（數字牌）+ 28（字牌）+ 8（花）= 144 張</b>。打牌時真正用到的是 136 張（花牌只用來補牌、算台）。</div>
  <div class="tip"><b>數字牌（萬筒條）才能組「順子」</b>；字牌（風、三元）只能組「刻子」或當眼睛。</div>
  <div style="text-align:center;margin-top:20px"><button class="btn pri" id="go2">練習：找牌挑戰 →</button></div>`;
  on(el, 'click', '.tile', tl => {
    const t = +tl.dataset.t; AU.clack(); AU.say(tname(t));
    $('#info', el).innerHTML = `<div>${T(t, { size: 'xl', cls: 'pop' })}</div><div><h3 class="serif">${tname(t)}</h3><span class="pill">${t >= 34 ? '全副只有 1 張' : '全副有 4 張'}</span><p>${hookOf(t)}</p></div>`;
  });
  setStar('s1', 'seen', 0);
  $('#go2', el).onclick = () => $$('#tabs button')[1].click();
}
function s1find(el, ctx, listen) {
  quiz(el, {
    n: 10, stage: 's1', key: listen ? 'listen' : 'find', title: listen ? '聽音找牌' : '找牌挑戰', next: ctx.next && { label: '進入第 2 關', fn: () => go('s2') },
    gen: i => {
      const pool = i < 4 ? Array.from({ length: 34 }, (_, k) => k) : Array.from({ length: 42 }, (_, k) => k);
      const ans = pick(pool); let ch = [ans]; while (ch.length < (i < 3 ? 6 : i < 7 ? 8 : 10)) { const t = pick(pool); if (!ch.includes(t)) ch.push(t); }
      return { text: `找出：<b class="gold" style="font-size:30px">${tname(ans)}</b>`, listen, say: tname(ans), choices: shuffle(ch), ans };
    }
  });
}

/* =============== STAGE 2：組合 =============== */
VIEWS.s2 = app => stageShell(app, 's2', '麻將的一切都是由「順子、刻子、眼睛」組成。學會它們，再學會什麼時候可以「吃、碰、槓」。', [
  { name: '📖 學習', run: s2learn }, { name: '🎮 練習', run: (el, c) => s2quiz(el, c) }]);
function s2learn(el) {
  const C = [
    { n: '順子', e: [P('123m')[0], 1, 2].map((_, i) => i + 0), t: [0, 1, 2], d: '<b>同花色連續三張</b>，例如一二三萬。只有萬、筒、條可以，字牌不行；8-9-1 不能繞圈。' },
    { n: '刻子', t: [13, 13, 13], d: '<b>三張一模一樣</b>。字牌只能組刻子。碰別人的牌就是組成刻子。' },
    { n: '槓子', t: [32, 32, 32, 32], d: '<b>四張一模一樣</b>。算一組，但要<b>從牌尾補一張</b>。' },
    { n: '眼睛（對子）', t: [22, 22], d: '<b>兩張一樣</b>。一手牌只能有一對眼睛，胡牌時必須剛好有一對。' }];
  el.innerHTML = `<h2 class="sec serif">四種積木（點卡片翻面）</h2><div class="grid g2">${C.map((c, i) => `<div class="flipcard" data-i="${i}"><div class="in"><div class="f"><b class="serif" style="font-size:22px">${c.n}</b><div class="row" style="--tw:44px;margin-top:8px">${TS(c.t)}</div><span class="note" style="margin-top:8px">點我翻面 ↻</span></div><div class="b">${c.d}</div></div></div>`).join('')}</div>
  <h2 class="sec serif">吃・碰・槓 模擬器</h2>
  <div class="card"><div class="tabs" id="simtabs"><button data-k="chi" class="on">吃</button><button data-k="pon">碰</button><button data-k="kan">槓</button></div><div id="sim"></div></div>
  <h2 class="sec serif">規則速記</h2>
  <div class="grid g2"><div class="card"><b class="gold">🍴 吃</b><ul class="clean"><li>只能吃<b class="k">上家</b>（你左手邊的人）剛打的牌</li><li>只能組<b class="k">順子</b></li><li>吃完要打一張牌，<b class="k">失去門清</b></li></ul></div>
  <div class="card"><b class="gold">🤜 碰</b><ul class="clean"><li><b class="k">任何人</b>打的牌，你有一對就能碰</li><li>組成刻子，碰完換你打牌，順序跳到你下家</li><li>碰三元牌、圈風、門風 <b class="k">+1 台</b></li></ul></div>
  <div class="card"><b class="gold">💥 槓</b><ul class="clean"><li><b>明槓</b>：別人打的，你有 3 張</li><li><b>暗槓</b>：自己摸到 4 張（不算破門清）</li><li><b>加槓</b>：已碰的，又摸到第 4 張</li><li>槓完<b class="k">從牌尾補一張</b></li></ul></div>
  <div class="card"><b class="gold">⚡ 優先順序</b><p style="font-size:20px;margin:6px 0"><b class="red">胡</b> ＞ <b class="gold">碰 / 槓</b> ＞ <b class="cyan">吃</b></p><p class="muted">同一張牌，有人要胡就先給胡；其次是碰、槓；最後才輪到吃。</p></div></div>
  <div style="text-align:center;margin-top:20px"><button class="btn pri" id="go2">練習 10 題 →</button></div>`;
  on(el, 'click', '.flipcard', c => { c.classList.toggle('on'); AU.flip(); });
  const sim = k => {
    const SC = {
      chi: { hand: P('45m28p77s1z'), hl: [0, 1], d: 2, who: '上家', say: '吃', res: [2, 3, 4], text: '你手上有 <b>四萬、五萬</b>，上家打出 <b>三萬</b> → 喊「吃」，組成順子 345 萬。' },
      pon: { hand: P('3m77s5p9p1z6s'), hl: [1, 2], d: 24, who: '對家', say: '碰', res: [24, 24, 24], text: '你手上有一對 <b>七條</b>，對家打出 <b>七條</b> → 喊「碰」，組成刻子。<br>（任何人打的都能碰，不限上家）' },
      kan: { hand: P('3m6p777z').concat(P('1m')), hl: [2, 3, 4], d: 33, who: '下家', say: '槓', res: [33, 33, 33, 33], text: '你手上有三張 <b>白板</b>，下家打出第四張 → 喊「槓」，然後<b>從牌尾補一張</b>。' }
    }[k];
    const host = $('#sim', el); let done = false;
    const hand = SC.hand;
    host.innerHTML = `<div class="scene"><div><div class="note">你的手牌</div><div class="row" style="--tw:40px" id="hnd">${hand.map((t, i) => T(t, { cls: SC.hl.includes(i) ? 'hint' : '' })).join('')}</div></div>
      <div style="text-align:center"><div class="note">${SC.who}打出</div><div id="dsc">${T(SC.d, { size: 'lg', cls: 'new' })}</div></div></div>
      <div style="text-align:center;margin-top:12px"><button class="btn red" id="call" style="font-size:22px">喊「${SC.say}」！</button></div><div id="simres" class="tip ok" style="display:none"></div>`;
    $('#call', host).onclick = () => {
      if (done) return sim(k); done = true;
      AU.call(); AU.say(SC.say + '！'); callfx(SC.say + '!'); $('#dsc', host).innerHTML = ''; $$('#hnd .tile', host).forEach((t, i) => SC.hl.includes(i) && (t.style.display = 'none'));
      const r = $('#simres', host); r.style.display = 'block';
      r.innerHTML = `<div class="row" style="--tw:48px;margin-bottom:8px">${group(SC.res, { cls: 'pop c3' })}</div>${SC.text}`; $('#call', host).textContent = '再看一次'; setTimeout(() => AU.good(), 200);
    };
  };
  sim('chi');
  on($('#simtabs', el), 'click', 'button', b => { $$('#simtabs button', el).forEach(x => x.classList.toggle('on', x === b)); AU.click(); sim(b.dataset.k); });
  $('#go2', el).onclick = () => $$('#tabs button')[1].click();
}
function genClassify() {
  const k = rnd(5), su = rnd(3), a = rnd(7), x = su * 9 + rnd(9), labels = ['順子', '刻子', '槓子', '眼睛（一對）', '不成組'];
  let tiles, ex;
  if (k === 0) { tiles = [su * 9 + a, su * 9 + a + 1, su * 9 + a + 2]; ex = '同花色連續三張 = 順子。'; }
  else if (k === 1) { const t = Math.random() < .3 ? 27 + rnd(7) : x; tiles = [t, t, t]; ex = '三張一模一樣 = 刻子（碰出來的牌就是刻子）。'; }
  else if (k === 2) { const t = Math.random() < .3 ? 27 + rnd(7) : x; tiles = [t, t, t, t]; ex = '四張一模一樣 = 槓子，補一張牌。'; }
  else if (k === 3) { const t = Math.random() < .3 ? 27 + rnd(7) : x; tiles = [t, t]; ex = '兩張一樣 = 眼睛（將）。'; }
  else {
    const v = rnd(4);
    if (v === 0) { tiles = [su * 9 + a, ((su + 1) % 3) * 9 + a + 1, ((su + 2) % 3) * 9 + a + 2]; ex = '花色不同，不能組順子。順子必須同花色。'; }
    else if (v === 1) { tiles = [su * 9 + a, su * 9 + a + 1, su * 9 + Math.min(8, a + 3)]; if (tiles[2] === tiles[1]) tiles[2] = su * 9 + 8; ex = '數字沒有連續（中間跳號），不成順子。'; }
    else if (v === 2) { const s = shuffle([27, 28, 29, 30, 31, 32, 33]).slice(0, 3); tiles = s; ex = '字牌不能組順子！東南西不是順子。'; }
    else { const t = su * 9 + a; tiles = [t, t, t + 1]; ex = '兩張一樣＋一張不同，不成組（只有那一對可以當眼睛）。'; }
  }
  return { text: '這組牌是什麼？', html: TS(shuffle(tiles), { size: 'lg' }), opts: labels, ans: k, explain: ex };
}
function genClaim() {
  const su = rnd(3), a = 1 + rnd(7), t = su * 9 + a, up = Math.random() < .75;  // 上家？
  const kind = rnd(6); let h = [];
  if (kind === 0) h = [t, t];
  else if (kind === 1) h = [t - 1, t + 1];
  else if (kind === 2) h = [t, t, t + 1, t + 2 <= su * 9 + 8 ? t + 2 : t - 1];
  else if (kind === 3) h = [t, t, t];
  else if (kind === 4) h = [t - 2, t - 1];
  else h = [];
  const noise = []; while (noise.length < 5 - h.length + 1) {
    const n = rnd(34); if (n >= 27) { if (n !== t) noise.push(n); continue; }
    if (suitOf(n) === su && Math.abs(numOf(n) - numOf(t)) <= 2) continue; noise.push(n);
  }
  const hand = sortT(h.concat(noise.slice(0, Math.max(3, 8 - h.length))));
  const c = counts(hand), pon = c[t] >= 2, kan = c[t] >= 3;
  const chiOK = up && t < 27 && ((c[t - 2] && c[t - 1] && numOf(t) >= 2) || (c[t - 1] && c[t + 1] && numOf(t) >= 1 && numOf(t) <= 7) || (c[t + 1] && c[t + 2] && numOf(t) <= 6));
  let ans = 4, ex = '手上沒有對子也沒有能接成順子的牌，不能吃碰。';
  if (kan) { ans = 3; ex = '手上有 3 張一樣的，可以<b>槓</b>（也可以選擇只碰）。'; }
  else if (chiOK && pon) { ans = 2; ex = '有一對可以碰；又是上家打的，也能吃，兩者都行！'; }
  else if (pon) { ans = 1; ex = '手上有一對 → 可以<b>碰</b>。' + (up ? '' : ' 不是上家打的，所以不能吃。'); }
  else if (chiOK) { ans = 0; ex = '上家打的牌，能和手上兩張接成順子 → 可以<b>吃</b>。'; }
  else if (!up && t < 27 && ((c[t - 1] && c[t + 1]) || (c[t + 1] && c[t + 2]) || (c[t - 2] && c[t - 1]))) ex = '雖然手上有能接成順子的牌，但<b>不是上家打的，不能吃</b>！（吃只限上家）';
  return { text: `<b class="gold">${up ? '上家' : '對家'}</b>打出 <b class="gold">${tname(t)}</b>，你可以？`, html: `<div style="display:flex;gap:22px;align-items:flex-end;flex-wrap:wrap;justify-content:center"><div><div class="note">你的手牌</div><div class="row" style="--tw:34px">${TS(hand, { size: 'sm' })}</div></div><div><div class="note">打出</div>${T(t, { size: 'lg', cls: 'hint' })}</div></div>`, opts: ['只能吃', '只能碰', '吃或碰都可以', '可以槓', '都不行'], ans, explain: ex };
}
function s2quiz(el, ctx) { quiz(el, { n: 10, stage: 's2', key: 'quiz', title: '組合挑戰', next: ctx.next, gen: i => i % 2 === 0 ? genClassify() : genClaim() }); }

/* =============== STAGE 3：胡牌與聽牌 =============== */
VIEWS.s3 = app => stageShell(app, 's3', '胡牌 = 5 組面子 + 1 對眼睛。學會拆牌，才知道自己離胡還差什麼、在等哪張。', [
  { name: '📖 學習', run: s3learn }, { name: '🧩 拆牌練習', run: (el, c) => s3split(el, c) }, { name: '👂 聽牌練習', run: (el, c) => s3wait(el, c) }, { name: '⚡ 秒判胡牌', run: (el, c) => s3judge(el, c) }]);
function s3learn(el) {
  const demo = P('123m789m456p345s777s99p');
  const sets = [P('123m'), P('789m'), P('456p'), P('345s'), P('777s')], pr = P('99p');
  const WT = [
    { n: '兩面聽', fr: P('45m'), w: P('3m6m'), d: '手上 45，等 3 或 6。<b>最好的聽法</b>，最多 8 張可胡。' },
    { n: '嵌張', fr: P('46p'), w: P('5p'), d: '手上 4_6，只等中間的 5。最多 4 張。' },
    { n: '邊張', fr: P('12s'), w: P('3s'), d: '手上 12 只能等 3（89 只能等 7）。最多 4 張。' },
    { n: '單吊', fr: P('5m'), w: P('5m'), d: '其他都成組，只剩一張單牌，等它再來一張變成眼睛。' },
    { n: '對碰', fr: P('55p66p'), w: P('5p6p'), d: '手上兩對，等其中一對變成刻子（另一對當眼睛）。' }];
  el.innerHTML = `<h2 class="sec serif">胡牌公式</h2><div class="card glow">
    <p style="font-size:20px;text-align:center"><b class="gold">16 張手牌 + 摸到 1 張 = 17 張</b> ＝ <b class="cyan">5 組面子</b> ＋ <b class="red">1 對眼睛</b></p>
    <div style="text-align:center"><div class="row" id="demo" style="justify-content:center;--tw:clamp(24px,5vw,40px);margin:12px 0">${TS(sortT(demo))}</div><button class="btn pri" id="dm">✨ 拆給我看</button></div></div>
  <h2 class="sec serif">聽牌：差一張就胡</h2><p class="muted">手上 16 張、再來一張就能胡，叫「聽牌」。聽的那張叫「聽牌張」。常見 5 種聽法：</p>
  <div class="grid g2">${WT.map(w => `<div class="card"><b class="gold">${w.n}</b><div style="display:flex;align-items:flex-end;gap:14px;margin:8px 0;flex-wrap:wrap"><div class="row" style="--tw:38px">${TS(w.fr, { size: 'md' })}</div><b class="cyan">→ 等</b><div class="row" style="--tw:38px">${TS(w.w, { size: 'md', cls: 'wait' })}</div></div><div style="font-size:14px">${w.d}</div></div>`).join('')}</div>
  <div class="tip warn"><b>⚠️ 詐胡：</b>沒胡就喊胡（或牌型其實沒完成）叫「詐胡」，通常要<b>賠三家</b>！喊胡之前請務必數一次：5 組 + 1 對。</div>
  <div class="tip"><b>💡 新手祕訣：</b>聽牌時盡量選<b>兩面聽</b>（可胡張數最多），並且記得「已經看到幾張」——自己手上和桌上已出現的牌，就不會再來了。</div>
  <div style="text-align:center;margin-top:20px"><button class="btn pri" id="go2">練習：拆牌 →</button></div>`;
  $('#dm', el).onclick = async () => {
    const box = $('#demo', el); $('#dm', el).disabled = true; AU.whoosh(); box.innerHTML = '';
    for (let i = 0; i < 5; i++) { await sleep(520); box.insertAdjacentHTML('beforeend', `<div class="group c${i} pop" style="--tw:inherit">${TS(sets[i])}</div>`); AU.tick(i); }
    await sleep(520); box.insertAdjacentHTML('beforeend', `<div class="group pair c5 pop">${TS(pr)}</div>`); AU.tick(5);
    await sleep(500); AU.win(); callfx('胡!'); AU.say('胡了！'); FX.rain(90); $('#dm', el).disabled = false; $('#dm', el).textContent = '再看一次';
  };
  $('#go2', el).onclick = () => $$('#tabs button')[1].click();
}
function isSeq3(a, b, c) { return a < 27 && b === a + 1 && c === a + 2 && suitOf(a) === suitOf(c); }
function s3split(el, ctx) {
  const N = 5; let round = 0, solved = 0;
  function endSplit() { setStar('s3', 'split', solved >= N ? 3 : solved >= 3 ? 2 : 1); gain(20); el.innerHTML = `<div class="qwrap"><div class="card glow result"><div class="big">${solved} / ${N}</div><p>拆解了 ${solved} 手牌。${solved >= 4 ? '你已經能一眼看出面子與眼睛了！' : '多練幾次就會更快。'}</p><button class="btn" id="ag">再練一次</button> <button class="btn pri" id="nx">下一個：聽牌練習 →</button></div></div>`; el.onclick = null; $('#ag', el).onclick = () => s3split(el, ctx); $('#nx', el).onclick = () => $$('#tabs button')[2].click(); }
  function newRound() {
    const st = genStructure(pick(['plain', 'plain', 'pinghu', 'qing', 'hun']));
    const hand = sortT(structTiles(st)); let groups = [], sel = new Set(), hasPair = false;
    const used = () => new Set(groups.flat());
    const redraw = msg => {
      const u = used();
      el.innerHTML = `<div class="qwrap" style="max-width:900px"><div class="qhead"><b>拆牌練習</b><div class="bar"><i style="width:${round / N * 100}%"></i></div><span class="pill">${round + 1}/${N}</span></div>
      <div class="card glow qbox"><div class="qtext">把 17 張牌拆成 <b class="cyan">5 組</b> + <b class="red">1 對眼睛</b></div>
      <p class="note">點選牌；選到 3 張能組成順子/刻子會自動成組。選 2 張一樣的，按「成為眼睛」。</p>
      <div class="row" style="justify-content:center;--tw:clamp(24px,5.2vw,44px);min-height:70px">${hand.map((t, i) => u.has(i) ? '' : T(t, { click: 1, cls: sel.has(i) ? 'sel' : '', attr: `data-i="${i}"` })).join('')}</div>
      <div style="margin:10px 0;min-height:40px;color:#ffb347;font-weight:800" id="msg">${msg || ''}</div>
      <div class="row" style="justify-content:center;gap:8px;--tw:clamp(20px,4vw,34px)">${groups.map((g, gi) => `<div class="group ${g.length === 2 ? 'pair c5' : 'c' + (gi % 5)}">${g.map(i => T(hand[i])).join('')}</div>`).join('')}</div>
      <div style="margin-top:14px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn cy" id="mkpair" ${sel.size === 2 ? '' : 'disabled'}>成為眼睛</button><button class="btn" id="reset">↺ 重來</button><button class="btn" id="show">👀 看答案</button></div></div></div>`;
      el.onclick = e => {
        const tl = e.target.closest('.tile.click'); if (!tl) return;
        const i = +tl.dataset.i; AU.click(); sel.has(i) ? sel.delete(i) : sel.add(i);
        if (sel.size === 3) {
          const s = [...sel].sort((a, b) => hand[a] - hand[b]), v = s.map(k => hand[k]);
          if ((v[0] === v[1] && v[1] === v[2]) || isSeq3(v[0], v[1], v[2])) { groups.push(s); sel = new Set(); AU.tick(groups.length - 1); return check(); }
          AU.bad(); sel = new Set(); return redraw('❌ 這三張不能成組（要同花色連續，或三張一樣）');
        }
        if (sel.size > 3) sel = new Set([i]);
        redraw();
      };
      $('#mkpair', el).onclick = () => {
        const s = [...sel], v = s.map(k => hand[k]);
        if (v[0] !== v[1]) { AU.bad(); sel = new Set(); return redraw('❌ 眼睛必須是兩張一模一樣的牌'); }
        if (groups.some(g => g.length === 2)) { AU.bad(); sel = new Set(); return redraw('❌ 只能有一對眼睛'); }
        groups.push(s); sel = new Set(); AU.tick(5); check();
      };
      $('#reset', el).onclick = () => { AU.click(); groups = []; sel = new Set(); redraw(); };
      $('#show', el).onclick = () => { const d = decomp(counts(hand), 5)[0]; const msg = '參考拆法：' + decompText(d); groups = []; const pool = hand.map((t, i) => i); const take = t => { const k = pool.findIndex(i => hand[i] === t); return pool.splice(k, 1)[0]; }; d.sets.forEach(s => groups.push(s[0] === 's' ? [take(s[1]), take(s[1] + 1), take(s[1] + 2)] : [take(s[1]), take(s[1]), take(s[1])])); groups.push([take(d.pair), take(d.pair)]); AU.good(); redraw(msg); setTimeout(() => { round++; round >= N ? endSplit() : newRound(); }, 4200); };
    };
    const check = () => {
      if (used().size < hand.length) return redraw();
      redraw(); solved++; AU.win(); FX.rain(70); callfx('胡!'); AU.say('胡了'); gain(8);
      setTimeout(() => { round++; round >= N ? endSplit() : newRound(); }, 1500);
    };
    redraw();
  }
  newRound();
}
function s3wait(el, ctx) {
  const N = 6; let round = 0, score = 0;
  function genW() {
    for (let k = 0; k < 100; k++) {
      const st = genStructure(pick(['plain', 'plain', 'pinghu', 'qing'])), all = structTiles(st), rm = rnd(all.length), hand = sortT(all.filter((_, i) => i !== rm));
      const w = waitsOf(hand, 0); if (w.length >= 1 && w.length <= 5) return { hand, w };
    }
  }
  function nr() {
    if (round >= N) { setStar('s3', 'wait', score >= N ? 3 : score >= 4 ? 2 : 1); gain(score * 5); el.innerHTML = `<div class="qwrap"><div class="card glow result"><div class="big">${score} / ${N}</div><p>${score >= 4 ? '聽牌眼光不錯！' : '多練幾次，會越來越快。'}</p><button class="btn pri" id="a">再玩一次</button> <button class="btn cy" id="nx">下一個：秒判胡牌 →</button></div></div>`; $('#a', el).onclick = () => s3wait(el, ctx); $('#nx', el).onclick = () => $$('#tabs button')[3].click(); return; }
    const q = genW(), pickd = new Set(); let done = false;
    const palette = [[0, 9], [9, 18], [18, 27], [27, 34]].map(([a, b]) => `<div class="row" style="justify-content:center;--tw:clamp(24px,4.6vw,38px)">${Array.from({ length: b - a }, (_, i) => T(a + i, { click: 1, attr: 'data-p="1"' })).join('')}</div>`).join('');
    el.innerHTML = `<div class="qwrap" style="max-width:900px"><div class="qhead"><b>聽牌練習</b><div class="bar"><i style="width:${round / N * 100}%"></i></div><span class="pill">${round + 1}/${N}</span></div>
      <div class="card glow qbox"><div class="qtext">這 16 張牌聽哪些牌？<span class="note">（可複選，選完按送出）</span></div>
      <div class="row" style="justify-content:center;--tw:clamp(22px,4.4vw,38px)">${TS(q.hand, {})}</div><hr>${palette}
      <div id="res" style="margin-top:12px"></div><button class="btn pri" id="ok" style="margin-top:10px">送出答案</button></div></div>`;
    el.onclick = e => { const tl = e.target.closest('[data-p]'); if (!tl || done) return; const t = +tl.dataset.t; AU.click(); pickd.has(t) ? pickd.delete(t) : pickd.add(t); tl.classList.toggle('sel', pickd.has(t)); };
    $('#ok', el).onclick = () => {
      if (done) { round++; return nr(); }
      if (!pickd.size) return toast('請先選牌');
      done = true; const right = q.w.length === pickd.size && q.w.every(t => pickd.has(t));
      $$('[data-p]', el).forEach(tl => { const t = +tl.dataset.t; tl.classList.remove('sel'); if (q.w.includes(t)) tl.classList.add(pickd.has(t) ? 'good' : 'wait'); else if (pickd.has(t)) tl.classList.add('bad'); });
      if (right) { score++; AU.good(); hit($('#ok', el)); FX.at($('#ok', el), 30); } else { AU.bad(); miss(); }
      $('#res', el).innerHTML = `<div class="explain">${right ? '✅ 完全正確！' : '❌ 正解是（發光的牌）：'} <b class="gold">${q.w.map(tname).join('、')}</b></div>`;
      $('#ok', el).textContent = round + 1 >= N ? '看成績' : '下一題 →';
    };
  }
  nr();
}
function s3judge(el, ctx) {
  quiz(el, {
    n: 10, stage: 's3', key: 'judge', title: '秒判胡牌', next: ctx.next, pass: 8,
    gen: i => {
      const st = genStructure(pick(['plain', 'plain', 'pinghu', 'qing', 'hun'])); let tiles = sortT(structTiles(st)); const win = Math.random() < .5;
      if (!win) {
        for (let k = 0; k < 60; k++) { const c = counts(tiles), r = rnd(17), nt = rnd(34); const t2 = tiles.slice(); t2[r] = nt; const cc = counts(t2); if (cc.some(x => x > 4)) continue; if (!isWinTiles(t2)) { tiles = sortT(t2); break; } }
      }
      const ok = isWinTiles(tiles), d = ok ? decomp(counts(tiles), 5)[0] : null;
      return { text: '這 17 張牌，<b class="gold">胡了嗎？</b>', html: `<div class="row" style="justify-content:center;--tw:clamp(22px,4.4vw,38px)">${TS(tiles)}</div>`, opts: ['胡了！', '還沒胡'], ans: ok ? 0 : 1, explain: ok ? '拆法：' + decompText(d) : '怎麼拆都湊不出「5 組 + 1 對」，有牌被孤立了。' };
    }
  });
}

/* =============== STAGE 4：算台數 =============== */
const TAI = [
  ['基本台', '莊家', 1, '你是莊家（東）胡牌，+1 台。', null],
  ['基本台', '連莊', 'n', '連 N 拉 N：連莊 N 次，再加 <b>2N</b> 台。（連 1 拉 1 = 莊家 1 + 2 = 3 台）', null],
  ['基本台', '門清', 1, '沒有吃、碰、明槓（暗槓可以），全靠自己摸。', null],
  ['基本台', '自摸', 1, '自己摸到牌胡。三家都要付錢！', null],
  ['基本台', '不求人', 1, '<b>門清 + 自摸</b> 同時成立，加上不求人，合計 <b>3 台</b>（「門清一摸三」）。', null],
  ['基本台', '全求人', 2, '5 組全部是吃碰槓出來的，手上只剩一張單吊，胡別人打的牌。', null],
  ['字牌台', '圈風', 1, '碰/槓到「圈風」牌（東風圈就是東）。', ['111z', '123m', '456p', '789s', '55m']],
  ['字牌台', '門風', 1, '碰/槓到「自己座位的風」。莊家坐東，所以東風圈的莊家碰東 = 圈風 + 門風 = 2 台。', ['222z', '123m', '456p', '789s', '55m']],
  ['字牌台', '三元牌', 1, '紅中、發財、白板，每碰/槓一組 +1 台。', ['555z', '123m', '456p', '789s', '99m']],
  ['花牌', '正花', 1, '花牌號碼和你座位相同：東=春、梅；南=夏、蘭；西=秋、菊；北=冬、竹，每張 +1 台。', null],
  ['花牌', '花槓', 2, '集滿「春夏秋冬」或「梅蘭菊竹」四張，另加 2 台。', null],
  ['花牌', '八仙過海', 8, '8 張花牌全部收齊。', null],
  ['牌型台', '平胡', 2, '5 組全是順子、眼睛不是字牌、沒有花牌，而且<b>聽兩面</b>（如 45 等 3/6）。', ['234m', '567m', '234p', '678p', '456s', '99s']],
  ['牌型台', '碰碰胡', 4, '5 組全是刻子（含槓）。', ['222m', '555p', '999p', '444s', '777s', '11z']],
  ['牌型台', '混一色', 4, '只有「一種花色 + 字牌」。', ['123m', '456m', '777m', '222z', '99m']],
  ['牌型台', '清一色', 8, '只有一種花色，沒有字牌。', ['123p', '234p', '567p', '789p', '999p', '55p']],
  ['牌型台', '字一色', 16, '全部都是字牌（風、三元）。', ['111z', '222z', '333z', '555z', '666z', '77z']],
  ['牌型台', '小三元', 4, '中發白其中兩組刻子，第三種當眼睛。（另外每組三元牌各 +1 台）', ['555z', '666z', '123m', '456p', '789s', '77z']],
  ['牌型台', '大三元', 8, '中、發、白三組都是刻子。（另外每組三元牌各 +1 台）', ['555z', '666z', '777z', '123m', '456p', '99s']],
  ['牌型台', '小四喜', 8, '三組風刻 + 風當眼睛。', ['111z', '222z', '333z', '123m', '456p', '44z']],
  ['牌型台', '大四喜', 16, '東南西北四組都是刻子。', ['111z', '222z', '333z', '444z', '123m', '55p']],
  ['暗刻台', '三暗刻', 2, '三組「自己摸的」刻子。放槍胡的那組刻子算明刻。', ['111m', '444p', '777s', '234m', '567p', '99s']],
  ['暗刻台', '四暗刻', 5, '四組暗刻。', ['111m', '444p', '777s', '999s', '234m', '55p']],
  ['暗刻台', '五暗刻', 8, '五組全是暗刻。', ['111m', '444p', '777s', '999s', '222p', '55m']],
  ['暗刻台', '三槓子', 2, '三組槓。', null], ['暗刻台', '四槓子', 8, '四組槓。', null],
  ['特殊台', '海底撈月', 1, '摸最後一張牌自摸胡。', null], ['特殊台', '河底撈魚', 1, '胡最後一張被打出的牌。', null],
  ['特殊台', '槓上開花', 1, '槓牌後補的那張牌自摸胡。', null], ['特殊台', '搶槓', 1, '別人加槓時，你剛好胡那張牌。', null]
];
const taiCls = v => v === 'n' ? 'm' : v <= 1 ? 's' : v <= 4 ? 'm' : v < 16 ? '' : 'l';
VIEWS.s4 = app => stageShell(app, 's4', '贏錢靠台數。先看懂這張台數表，再用練習讓它變成直覺。（各地規則略有出入，這裡是最常見的版本）', [
  { name: '📖 台數表', run: s4learn }, { name: '🎮 算台挑戰', run: (el, c) => s4play(el, c) }]);
function s4learn(el) {
  const cats = [...new Set(TAI.map(r => r[0]))];
  el.innerHTML = `<div class="tip ok"><b>速記公式：</b>一手牌的台數 = 莊/連莊 + 門清/自摸 + 牌型 + 風牌/三元牌 + 花牌。<br><b>最常見的好牌：</b>門清自摸 3 台；加碰碰胡 4 台 = 7 台；清一色 8 台起跳。</div>
  ${cats.map(c => `<h2 class="sec serif">${c}</h2><div class="card" style="padding:4px 10px"><table class="taitable">${TAI.map((r, i) => r[0] === c ? `<tr class="${r[4] ? 'ex' : ''}" data-i="${i}"><td style="width:110px"><b>${r[1]}</b></td><td style="width:80px"><span class="tai ${taiCls(r[2])}">${r[2] === 'n' ? '2N' : r[2]} 台</span></td><td style="font-size:14px">${r[3]}${r[4] ? ' <span class="pill cy">看範例 ▾</span>' : ''}</td></tr>` : '').join('')}</table></div>`).join('')}
  <div class="tip warn"><b>本站不計：</b>天胡 / 地胡 / 人胡 / 七搶一 等罕見台型。上桌前跟牌友確認：是否有「獨聽」「十六不搭」等地方規則。</div>
  <div style="text-align:center;margin-top:20px"><button class="btn pri" id="go2">來算算看 →</button></div>`;
  on(el, 'click', 'tr.ex', tr => {
    const nx = tr.nextElementSibling; AU.flip();
    if (nx && nx.classList.contains('exrow')) return nx.remove();
    const r = TAI[+tr.dataset.i];
    tr.insertAdjacentHTML('afterend', `<tr class="exrow"><td colspan="3"><div class="row" style="gap:8px;--tw:26px">${r[4].map((g, k) => `<div class="group ${k === r[4].length - 1 ? 'pair' : ''}">${TS(P(g), { size: 'sm' })}</div>`).join('')}</div></td></tr>`);
    AU.tick(2);
  });
  $('#go2', el).onclick = () => $$('#tabs button')[1].click();
}
const CHIPS = [['莊家', '連莊', '門清', '自摸', '不求人', '全求人'], ['圈風', '門風', '紅中', '發財', '白板'], ['正花', '花槓'], ['平胡', '碰碰胡', '混一色', '清一色', '字一色'], ['小三元', '大三元', '小四喜', '大四喜'], ['三暗刻', '四暗刻', '五暗刻', '三槓子', '四槓子']];
function renderPuzzle(p) {
  const o = p.o, wi = o.concealed.indexOf(o.win), rest = o.concealed.filter((_, i) => i !== wi);
  const meldHTML = o.melds.map(m => {
    const tiles = m.type === 'chi' ? [m.t, m.t + 1, m.t + 2] : m.type === 'pon' ? [m.t, m.t, m.t] : [m.t, m.t, m.t, m.t];
    if (m.type === 'kan' && m.closed) return `<div class="group">${T(0, { back: 1, size: 'sm' })}${T(m.t, { size: 'sm' })}${T(m.t, { size: 'sm' })}${T(0, { back: 1, size: 'sm' })}</div>`;
    return `<div class="group" style="border:2px dashed rgba(255,255,255,.28)">${TS(tiles, { size: 'sm' })}</div>`;
  }).join('');
  const quan = '東南西北'[o.quan], men = '東南西北'[o.men];
  return `<div class="ctx"><span class="pill">${o.dealer ? '👑 莊家' + (o.lian ? `（連 ${o.lian} 拉 ${o.lian}）` : '') : '閒家'}</span><span class="pill">圈風：${quan}</span><span class="pill">門風：${men}</span><span class="pill ${o.zimo ? 'cy' : 'rd'}">${o.zimo ? '自摸 🙌' : '別人放槍 🔫'}</span></div>
  <div class="row" style="justify-content:center;gap:10px;--tw:clamp(20px,3.6vw,32px)">${meldHTML}<div class="group">${TS(sortT(rest), { size: 'sm' })}</div><div class="group" style="border-color:var(--gold)">${T(o.win, { size: 'sm', cls: 'hint' })}</div></div>
  <div class="note" style="margin-top:4px">虛線框＝吃碰槓出來的明牌（兩端蓋著的是暗槓）；右邊發光的是<b class="gold">胡的那張</b></div>
  ${o.flowers.length ? `<div class="row" style="justify-content:center;margin-top:8px;--tw:26px"><span class="note" style="align-self:center">花牌：</span>${TS(o.flowers, { size: 'sm' })}</div>` : ''}`;
}
function s4play(el, ctx) {
  const N = 6; let round = 0, score = 0;
  function nr() {
    if (round >= N) { setStar('s4', 'tai', score >= N ? 3 : score >= 4 ? 2 : 1); gain(score * 6); AU.win(); FX.rain(80); el.innerHTML = `<div class="qwrap"><div class="card glow result"><div class="big">${score} / ${N}</div><p>${score >= 4 ? '算台能力 OK！' : '再多看台數表，多練幾次。'}</p><button class="btn pri" id="a">再來一輪</button> ${ctx.next ? `<button class="btn cy" id="nx">${ctx.next.label} →</button>` : ''}</div></div>`; $('#a', el).onclick = () => s4play(el, ctx); if (ctx.next) $('#nx', el).onclick = ctx.next.fn; return; }
    const p = genTaiPuzzle(round < 2 ? 1 : 2), truth = {}; p.result.items.forEach(i => truth[i.key] = i.tai);
    const sel = new Set(); let flowerN = 0, done = false;
    el.innerHTML = `<div class="qwrap" style="max-width:900px"><div class="qhead"><b>算台挑戰</b><div class="bar"><i style="width:${round / N * 100}%"></i></div><span class="pill">${round + 1}/${N}</span></div>
      <div class="card glow qbox"><div class="qtext">這手牌胡了！<b class="gold">有哪些台？</b></div>${renderPuzzle(p)}<hr>
      <p class="note">點選成立的台（「正花」可連點加張數）</p>
      ${CHIPS.map(g => `<div class="chips" style="margin:6px 0">${g.map(k => `<button class="chip" data-k="${k}">${k}${k === '正花' ? ' ×0' : ''}</button>`).join('')}</div>`).join('')}
      <div id="res"></div><button class="btn pri" id="ok" style="margin-top:12px">送出</button></div></div>`;
    el.onclick = e => {
      const ch = e.target.closest('.chip'); if (!ch || done) return; const k = ch.dataset.k; AU.click();
      if (k === '正花') { flowerN = (flowerN + 1) % 5; ch.textContent = '正花 ×' + flowerN; ch.classList.toggle('on', flowerN > 0); return; }
      sel.has(k) ? sel.delete(k) : sel.add(k); ch.classList.toggle('on', sel.has(k));
    };
    $('#ok', el).onclick = () => {
      if (done) { round++; return nr(); }
      done = true; let ok = true;
      $$('.chip', el).forEach(ch => {
        const k = ch.dataset.k; ch.classList.remove('on'); const has = k in truth;
        const mine = k === '正花' ? flowerN : (sel.has(k) ? 1 : 0), want = k === '正花' ? (truth[k] || 0) : (has ? 1 : 0);
        if (mine === want) { if (has) ch.classList.add('right'); } else { ok = false; ch.classList.add(mine && !want ? 'wrong' : mine > want ? 'wrong' : 'miss'); }
      });
      const r = p.result;
      if (ok) { score++; AU.good(); hit($('#ok', el)); } else { AU.bad(); miss(); }
      $('#res', el).innerHTML = `<div class="explain">${ok ? '✅ 全對！' : '❌ 綠色＝答對，紅色＝多選，橘色閃爍＝漏掉。'}</div><div class="bd">${r.items.map((i, k) => `<div style="animation-delay:${k * .1}s"><span>${i.key} <span class="note">${i.desc}</span></span><b>${i.tai} 台</b></div>`).join('')}<div class="tot"><span>合計</span><b>${r.total} 台</b></div></div>`;
      r.items.forEach((_, k) => setTimeout(() => AU.tick(k), k * 100));
      $('#ok', el).textContent = round + 1 >= N ? '看成績' : '下一題 →';
    };
  }
  nr();
}

/* =============== STAGE 5：算錢 =============== */
const STAKES = [[30, 10], [50, 20], [100, 20], [300, 100]];
VIEWS.s5 = app => stageShell(app, 's5', '「底 / 台」決定單位：胡牌後，輸家付 底 + 台數 × 每台金額。莊家與連莊會讓錢變多！', [
  { name: '📖 公式與試算機', run: s5learn }, { name: '🎮 算錢挑戰', run: (el, c) => s5quiz(el, c) }]);
function s5learn(el) {
  el.innerHTML = `<div class="grid g2"><div class="card glow"><h3 class="serif gold">💡 三個關鍵</h3><ul class="clean"><li><b class="k">底 / 台</b>：如「30 / 10」= 底 30 元，每台 10 元。</li><li><b class="k">放槍</b>：只有放槍的人付：<b>底 + 台數 × 台</b>。</li><li><b class="k">自摸</b>：三家都付，各付一份！</li><li><b class="k">莊家</b>：莊家是輸家或贏家時，那一份要多算 <b>莊家 1 + 連莊 2N</b> 台。</li></ul></div>
  <div class="card"><h3 class="serif gold">🧮 試算機（你是贏家）</h3>
  <div style="display:grid;grid-template-columns:auto 1fr;gap:8px 10px;align-items:center">
  <span>底 / 台</span><select id="stk" class="sel">${STAKES.map(([b, p]) => `<option value="${b}/${p}">${b} / ${p}</option>`).join('')}</select>
  <span>你的台數</span><input type="range" id="tai" min="0" max="16" value="5"><span></span><b id="taiv" class="gold">5 台（不含莊家）</b>
  <span>方式</span><select id="how" class="sel"><option value="zimo">自摸（三家付）</option><option value="r1">下家放槍</option><option value="r2">對家放槍</option><option value="r3">上家放槍</option></select>
  <span>誰是莊家</span><select id="dl" class="sel"><option value="0">我</option><option value="1">下家</option><option value="2">對家</option><option value="3">上家</option></select>
  <span>連莊</span><select id="ln" class="sel">${[0, 1, 2, 3, 4].map(n => `<option>${n}</option>`).join('')}</select></div></div></div>
  <div class="card" style="margin-top:14px"><div id="calc"></div></div>
  <div style="text-align:center;margin-top:20px"><button class="btn pri" id="go2">練習 8 題 →</button></div>`;
  const names = ['你', '下家', '對家', '上家'];
  const calc = () => {
    const [b, pr] = $('#stk', el).value.split('/').map(Number), tai = +$('#tai', el).value, how = $('#how', el).value, dl = +$('#dl', el).value, ln = dl === 0 ? 0 : 0;
    const lian = +$('#ln', el).value; $('#taiv', el).textContent = tai + ' 台（不含莊家）';
    const d = payout({ base: b, per: pr, tai, winner: 0, payer: how === 'zimo' ? null : +how[1], dealer: dl, lian });
    $('#calc', el).innerHTML = `<div class="pay">${d.map((v, i) => `<div class="${v > 0 ? 'plus' : v < 0 ? 'minus' : ''}">${names[i]}<br><span style="font-size:22px">${v === 0 ? '—' : (v > 0 ? '+' : '') + v}</span></div>`).join('')}</div>
    <div class="note" style="text-align:center">${d.map((v, i) => v < 0 ? `${names[i]}付 ${b} + ${pr}×${tai + ((dl === 0 || dl === i) ? 1 + 2 * lian : 0)}${(dl === 0 || dl === i) ? '（含莊家/連莊 ' + (1 + 2 * lian) + ' 台）' : ''} = ${-v}` : '').filter(Boolean).join('　｜　')}</div>`;
    AU.coin(); FX.at($('#calc', el), 14, { coin: 1, speed: 5 });
  };
  $$('#stk,#tai,#how,#dl,#ln', el).forEach(e => e.oninput = calc); calc();
  $('#go2', el).onclick = () => $$('#tabs button')[1].click();
}
function s5quiz(el, ctx) {
  quiz(el, {
    n: 8, stage: 's5', key: 'quiz', title: '算錢挑戰', pass: 6, next: ctx.next,
    gen: i => {
      const [b, p] = pick(STAKES), tai = 1 + rnd(8), lian = rnd(3), kind = rnd(4);
      let text, ans, wrong = [], ex; const dz = 1 + 2 * lian;
      const bt = `底 ${b} / 台 ${p}`;
      if (kind === 0) { ans = b + p * tai; text = `${bt}。閒家 A 胡了 <b class="gold">${tai} 台</b>，由閒家 B 放槍，B 要付多少？`; wrong = [p * tai, ans + p, b + p * (tai + 1)]; ex = `放槍的人付 <b>底 + 台×台數 = ${b} + ${p}×${tai} = ${ans}</b>。其他人不用付。`; }
      else if (kind === 1) { ans = 3 * (b + p * tai) + p * dz; text = `${bt}。閒家<b>自摸</b> <b class="gold">${tai} 台</b>，莊家連 ${lian} 拉 ${lian}。自摸共收到多少？`; wrong = [3 * (b + p * tai), 3 * (b + p * tai) + p, ans + b]; ex = `三家各付 ${b + p * tai}，但莊家那一份多 ${dz} 台（莊家 1 + 連莊 ${2 * lian}）= +${p * dz}。合計 <b>${ans}</b>。`; }
      else if (kind === 2) { ans = b + p * (tai + dz); text = `${bt}。<b>莊家</b>（連 ${lian} 拉 ${lian}）胡了 <b class="gold">${tai} 台</b>（不含莊家），閒家放槍，放槍者付多少？`; wrong = [b + p * tai, b + p * (tai + 1), b + p * (tai + 2 * lian)]; ex = `莊家胡牌，加算 莊家 1 + 連莊 ${2 * lian} = ${dz} 台。付 ${b} + ${p}×${tai + dz} = <b>${ans}</b>。`; }
      else { ans = b + p * (tai + dz); text = `${bt}。閒家胡 <b class="gold">${tai} 台</b>，由<b>莊家</b>（連 ${lian} 拉 ${lian}）放槍。莊家要付多少？`; wrong = [b + p * tai, b + p * (tai + 1), b + p * (tai + 2 * lian)]; ex = `莊家無論贏或輸都要多算 ${dz} 台。付 ${b} + ${p}×${tai + dz} = <b>${ans}</b>。`; }
      let opts = Array.from(new Set([ans, ...wrong.filter(w => w !== ans)])).slice(0, 4); while (opts.length < 4) opts.push(ans + p * (opts.length + 1)); opts = shuffle(opts);
      return { text, html: '', opts: opts.map(v => '$' + v), ans: opts.indexOf(ans), explain: ex };
    }
  });
}

/* =============== STAGE 7：贏錢心法 =============== */
const TIPS = [
  ['🧹', '先打孤張字牌', '開局先丟沒用的字牌、邊張（1、9）。中間的 4、5、6 連接機會最多，留著。'],
  ['👁️', '數牌看「進張」', '「45」等 3/6 共 8 張，「46」等 5 只有 4 張。聽牌要選進張多的。'],
  ['🛡️', '安全牌＝別人剛打過的牌', '別人打過的牌（現物）最安全。你不確定時，打字牌或對手打過的牌。'],
  ['🚨', '小心「摸什麼打什麼」', '對手一直摸進來就直接打出去（摸切），多半已經聽牌，這時別亂打中張。'],
  ['💎', '門清自摸 3 台', '別為了 1 台就亂吃亂碰；門清不吃碰，自摸直接 3 台，收三家的錢。'],
  ['🀄', '三元牌、風牌好拿台', '中發白、圈風門風碰到就 +1 台，成本低。看到對子可以考慮碰。'],
  ['👑', '莊家要積極', '莊家贏錢多、輸錢也多，連莊更是滾雪球。當莊時多攻、少守。'],
  ['🧠', '記「已出現的牌」', '一種牌 4 張，外面見到 3 張，你聽最後一張風險極高，換聽別的。'],
  ['🔢', '喊胡前再數一次', '5 組 + 1 對。詐胡要賠三家，寧願多看 3 秒。'],
  ['⚖️', '少放槍 ＝ 多贏錢', '贏大牌很爽，但新手最大的失血來源是「放槍」。防守做好，長期就是贏家。']
];
VIEWS.s7 = app => stageShell(app, 's7', '前六關學的是規則，這一關是「怎麼贏」。點開每張卡片看祕訣。', [{ name: '👑 十大心法', run: s7run }, { name: '✅ 上桌前檢查', run: s7check }]);
function s7run(el) {
  const seen = new Set();
  el.innerHTML = `<div class="grid g3">${TIPS.map((t, i) => `<div class="flipcard" data-i="${i}"><div class="in"><div class="f"><span class="n">${t[0]}</span><b class="serif">${i + 1}. ${t[1]}</b><span class="note">點我翻面</span></div><div class="b">${t[2]}</div></div></div>`).join('')}</div>
  <p class="note" style="text-align:center;margin-top:12px" id="cnt">已讀 0 / 10</p>`;
  on(el, 'click', '.flipcard', c => { c.classList.toggle('on'); AU.flip(); seen.add(+c.dataset.i); $('#cnt', el).textContent = `已讀 ${seen.size} / 10`; if (seen.size === 10) { setStar('s7', 'read', 3); gain(30); AU.win(); FX.rain(100); callfx('出師!'); } });
}
function s7check(el) {
  const L = ['確認底 / 台是多少（例如 30 / 10）', '確認有沒有「連莊」、「詐胡」罰多少', '知道這圈的圈風、自己的門風、自己的花牌號碼', '確認可以吃的是「上家」（你的左手邊）', '胡牌前數一次：5 組 + 1 對', '手上有 16 張（不含花牌）', '記得自己這家有「花牌 +1 台」可以加', '打牌前深呼吸，別急著放槍'];
  el.innerHTML = `<div class="card glow qbox" style="text-align:left;max-width:620px;margin:auto"><h3 class="serif gold" style="margin-bottom:10px">開打前 10 秒檢查表</h3>${L.map((l, i) => `<label style="display:flex;gap:10px;padding:10px 4px;cursor:pointer;border-bottom:1px solid var(--line)"><input type="checkbox" style="width:20px;height:20px;accent-color:#f6c85f"> ${l}</label>`).join('')}<div style="text-align:center;margin-top:16px"><button class="btn pri" id="go6">⚔️ 去實戰</button></div></div>`;
  on(el, 'change', 'input', () => { AU.tick($$('input:checked', el).length); if ($$('input:checked', el).length === L.length) { AU.win(); FX.fireworks(); callfx('Ready!'); } });
  $('#go6', el).onclick = () => go('s6');
}
