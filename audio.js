/* 音效引擎：全部用 WebAudio 即時合成（不需任何音檔）＋ 語音報牌 ＋ 國風五聲音階背景音樂 */
const AU = {
  ctx: null, master: null, sfxOn: true, musicOn: false, voiceOn: true, noiseBuf: null, bgTimer: null, bgNext: 0, bgStep: 0,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    this.ctx = new C();
    const comp = this.ctx.createDynamicsCompressor();
    this.master = this.ctx.createGain(); this.master.gain.value = .8;
    this.master.connect(comp); comp.connect(this.ctx.destination);
    const len = this.ctx.sampleRate; this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // 簡易迴響（回授延遲）給音樂用
    this.rev = this.ctx.createDelay(1); this.rev.delayTime.value = .34;
    const fb = this.ctx.createGain(); fb.gain.value = .38; this.rev.connect(fb); fb.connect(this.rev);
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; this.rev.connect(lp); lp.connect(this.master);
  },
  tone(f, dur, o = {}) {
    if (!this.ctx || !this.sfxOn && !o.music) return;
    const c = this.ctx, t = c.currentTime + (o.t0 || 0);
    const os = c.createOscillator(), g = c.createGain();
    os.type = o.type || 'sine'; os.frequency.setValueAtTime(f, t);
    if (o.slide) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + dur);
    const v = o.vol == null ? .2 : o.vol, a = o.attack || .004;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let node = os;
    if (o.lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; os.connect(fl); node = fl; }
    node.connect(g); g.connect(o.dest || this.master); if (o.rev) g.connect(this.rev);
    os.start(t); os.stop(t + dur + .05);
  },
  noise(dur, o = {}) {
    if (!this.ctx || !this.sfxOn) return;
    const c = this.ctx, t = c.currentTime + (o.t0 || 0);
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = o.rate || 1;
    const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 2000, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur); f.Q.value = o.q || 1;
    const g = c.createGain(); g.gain.setValueAtTime(o.vol || .3, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  },
  // ---- 音效 ----
  click() { this.noise(.05, { f: 2600, q: 2, vol: .28 }); this.tone(1300, .04, { type: 'triangle', vol: .08 }); },
  clack() { this.noise(.07, { f: 1500, q: 1.2, vol: .45 }); this.tone(240, .09, { type: 'sine', vol: .25, slide: 120 }); },
  place() { this.noise(.1, { type: 'lowpass', f: 1100, vol: .55 }); this.tone(150, .14, { vol: .35, slide: 60 }); },
  draw() { this.noise(.12, { f: 500, f2: 2500, q: .8, vol: .25 }); this.clack(); },
  flip() { this.noise(.18, { f: 800, f2: 3500, q: .6, vol: .22 }); },
  good() { [659.3, 830.6, 987.8, 1318.5].forEach((f, i) => this.tone(f, .22, { type: 'triangle', vol: .17, t0: i * .07, rev: true })); },
  bad() { this.tone(170, .32, { type: 'sawtooth', vol: .13, slide: 80, lp: 700 }); this.tone(128, .32, { type: 'square', vol: .06, slide: 60, lp: 500, t0: .05 }); },
  tick(i = 0) { const f = 523.25 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(i, 10)] / 12); this.tone(f, .18, { type: 'triangle', vol: .2, rev: true }); this.tone(f * 2, .1, { type: 'sine', vol: .06 }); },
  coin() { this.tone(1318.5, .07, { type: 'square', vol: .07 }); this.tone(1760, .32, { type: 'square', vol: .06, t0: .07 }); this.tone(2637, .25, { type: 'sine', vol: .08, t0: .07 }); },
  flower() { this.tone(1047, .5, { vol: .12, rev: true }); this.tone(1568, .6, { vol: .1, t0: .08, rev: true }); },
  whoosh() { this.noise(.25, { f: 400, f2: 3000, q: .7, vol: .3 }); },
  shuffle() { for (let i = 0; i < 14; i++) this.noise(.06, { f: 1200 + Math.random() * 1500, q: 1, vol: .22, t0: i * .045 + Math.random() * .02 }); },
  gong(base = 196, vol = .22) {
    [[1, 1], [2.76, .6], [5.4, .35], [8.9, .18]].forEach(([m, v]) => this.tone(base * m, 2.6, { vol: vol * v, attack: .01, rev: true }));
    this.noise(.4, { f: 600, q: .5, vol: .15, type: 'lowpass' });
  },
  win() {
    this.gong(165, .3);
    [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568].forEach((f, i) => { this.tone(f, .5, { type: 'triangle', vol: .17, t0: .15 + i * .085, rev: true }); this.tone(f * 2, .3, { vol: .05, t0: .15 + i * .085 }); });
    [523.25, 659.25, 783.99, 1046.5].forEach(f => this.tone(f, 1.6, { type: 'sawtooth', vol: .06, t0: .95, lp: 1800, rev: true }));
    for (let i = 0; i < 6; i++) this.tone(2000 + Math.random() * 2500, .15, { vol: .05, t0: 1 + i * .1 });
  },
  level() { this.gong(220, .2); [392, 494, 587, 784, 988].forEach((f, i) => this.tone(f, .35, { type: 'triangle', vol: .17, t0: .1 + i * .09, rev: true })); },
  lose() { [392, 349, 311, 262].forEach((f, i) => this.tone(f, .4, { type: 'triangle', vol: .13, t0: i * .16, slide: f * .97, rev: true })); },
  call() { this.gong(330, .12); this.tone(880, .18, { type: 'square', vol: .06, lp: 2000 }); },
  // ---- 語音 ----
  say(text, rate = .92) {
    if (!this.voiceOn || !window.speechSynthesis) return;
    // 「條」單獨念不清楚，改成「條子」；「筒」同理
    text = text.replace(/([一二三四五六七八九])條/g, '$1條子').replace(/([一二三四五六七八九])筒/g, '$1筒子');
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-TW'; u.rate = rate; u.pitch = 1; u.volume = 1;
      const vs = speechSynthesis.getVoices(); const v = vs.find(v => /zh[-_]TW/i.test(v.lang)) || vs.find(v => /zh/i.test(v.lang));
      if (v) u.voice = v; speechSynthesis.speak(u);
    } catch (e) { }
  },
  // ---- 背景音樂：五聲音階隨機撥弦 + 低音長音 ----
  musicStart() {
    this.init(); if (!this.ctx || this.bgTimer) return;
    this.bgNext = this.ctx.currentTime + .1;
    const scale = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 784, 880];
    const bass = [130.81, 146.83, 196, 164.81];
    this.bgTimer = setInterval(() => {
      if (!this.ctx) return;
      while (this.bgNext < this.ctx.currentTime + .6) {
        const s = this.bgStep++, t0 = this.bgNext - this.ctx.currentTime;
        if (s % 16 === 0) { const b = bass[(s / 16) % 4 | 0]; this.tone(b, 4.6, { music: 1, type: 'sine', vol: .07, attack: .6, t0, rev: true }); this.tone(b * 1.5, 4.6, { music: 1, type: 'sine', vol: .035, attack: .9, t0, rev: true }); }
        if (Math.random() < .62) { const f = scale[(Math.floor(Math.random() * scale.length))]; this.tone(f, 1.5, { music: 1, type: 'triangle', vol: .075, attack: .003, lp: 2600, t0, rev: true }); }
        this.bgNext += .42;
      }
    }, 150);
  },
  musicStop() { clearInterval(this.bgTimer); this.bgTimer = null; }
};
