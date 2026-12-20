/* اوربیگامی — audio.js : همه‌ی صداها با Web Audio ساخته می‌شوند (بدون فایل بیرونی)
   زنجیره: منبع‌ها → bus → کمپرسور → خروجی؛ ریورب کانولوشن با IR تولیدی. موسیقی لایه‌ایِ تطبیقی در مقیاس «شور» روی «ر». */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, bus = ORB.bus;
  const A = { ready: false, ctx: null };
  let ctx = null, master, sfxBus, musBus, comp, verb, verbSend, noiseBuf, rec = null;
  const lastPlay = {};
  const cfg = () => (ORB.store && ORB.store.state && ORB.store.state.settings) || { sfx: .85, music: .6 };

  /* ---------- مقیاس شور (نیم‌پرده‌ی کرن روی درجه‌ی ۲) ---------- */
  const SH = [0, 1.5, 3, 5, 7, 8, 10];
  const D3 = 146.83;
  A.deg = (n, oct) => D3 * Math.pow(2, (SH[((n % 7) + 7) % 7] + 12 * (Math.floor(n / 7) + (oct || 0))) / 12);
  const sc = n => A.deg(n, 2);              // نت‌های بلندِ افکت‌ها

  function makeIR(sec, decay) {
    const n = (ctx.sampleRate * sec) | 0, b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let lp = 0;
      for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * .32; d[i] = lp * Math.pow(1 - t, decay) * (i < 200 ? i / 200 : 1); }
    }
    return b;
  }

  A.init = function () {
    if (ctx) { A.resume(); return true; }
    const AC = G.AudioContext || G.webkitAudioContext; if (!AC) return false;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { return false; } }
    A.ctx = ctx;
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.knee.value = 26; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .22;
    master = ctx.createGain(); master.gain.value = .92; comp.connect(master); master.connect(ctx.destination);
    sfxBus = ctx.createGain(); musBus = ctx.createGain(); sfxBus.connect(comp); musBus.connect(comp);
    verb = ctx.createConvolver(); verb.buffer = makeIR(1.9, 2.8);
    verbSend = ctx.createGain(); verbSend.connect(verb);
    const vo = ctx.createGain(); vo.gain.value = .36; verb.connect(vo); vo.connect(comp);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A.ready = true; A.setVolumes(); A.resume();
    return true;
  };
  A.resume = function () { if (ctx && ctx.state !== 'running') { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ } } };
  A.suspend = function () { if (ctx && ctx.state === 'running') { try { ctx.suspend(); } catch (e) { /* ignore */ } } };
  A.setVolumes = function () {
    if (!ctx) return; const s = cfg(), t = ctx.currentTime;
    sfxBus.gain.setTargetAtTime(U.clamp(s.sfx, 0, 1), t, .03); musBus.gain.setTargetAtTime(U.clamp(s.music, 0, 1) * .9, t, .05);
  };

  /** گره‌ی خروجیِ «موسیقی» یا «افکت» — جعبه‌ی موزیکال نت‌هایش را روی باسِ موسیقی می‌فرستد */
  A.bus = n => (n === 'music' ? musBus : sfxBus);

  /* ---------- ابزارهای صدا ---------- */
  function sendVerb(node, amt) { const s = ctx.createGain(); s.gain.value = amt; node.connect(s); s.connect(verbSend); }
  function osc(type, f, t, dur, peak, o) {
    o = o || {};
    const os = ctx.createOscillator(), ga = ctx.createGain();
    os.type = type; os.frequency.setValueAtTime(f, t);
    if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t + (o.fdur || dur));
    if (o.det) os.detune.value = o.det;
    const a = o.a != null ? o.a : .004, r = o.r != null ? o.r : Math.max(.03, dur * .6);
    ga.gain.setValueAtTime(.0001, t); ga.gain.linearRampToValueAtTime(peak, t + a); ga.gain.exponentialRampToValueAtTime(.0001, t + dur + r);
    os.connect(ga); let out = ga;
    if (o.lp) { const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.lp; ga.connect(f2); out = f2; }
    out.connect(o.dest || sfxBus); if (o.verb) sendVerb(out, o.verb);
    os.start(t); os.stop(t + dur + r + .06); return os;
  }
  function noise(t, dur, peak, o) {
    o = o || {};
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f0 || 1000, t); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
    const ga = ctx.createGain(); ga.gain.setValueAtTime(.0001, t); ga.gain.linearRampToValueAtTime(peak, t + (o.a || .005)); ga.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(ga); ga.connect(o.dest || sfxBus); if (o.verb) sendVerb(ga, o.verb);
    s.start(t, Math.random() * 1.4); s.stop(t + dur + .06);
  }
  function bell(f, t, peak, dur, o) {
    o = o || {}; dur = dur || .8;
    osc('sine', f, t, dur, peak, { r: dur * .5, verb: .5, dest: o.dest });
    osc('sine', f * 2.01, t, dur * .6, peak * .34, { r: dur * .3, dest: o.dest });
    osc('triangle', f * 3.02, t, dur * .35, peak * .14, { r: .1, dest: o.dest });
  }
  A.bell = (f, vel) => { if (ctx) bell(f, ctx.currentTime, vel || .15, .8); };

  /** نتِ جعبه‌ی موزیکال (برای ساندباکس موسیقی و موسیقی زمینه) */
  A.note = function (f, t, vel, kind, dest) {
    if (!ctx) return; t = t || ctx.currentTime; vel = vel == null ? .12 : vel;
    if (kind === 'pluck') { osc('triangle', f, t, .28, vel, { r: .25, verb: .35, dest }); osc('sine', f * 2, t, .12, vel * .3, { dest }); }
    else if (kind === 'glass') { osc('sine', f, t, .9, vel, { r: .8, verb: .6, dest }); osc('sine', f * 2.756, t, .35, vel * .22, { dest }); }
    else bell(f, t, vel, .75, { dest });
  };

  /* ---------- افکت‌ها (بیش از ۲۰) ---------- */
  const S = {
    ui_tap(t) { osc('triangle', 780, t, .05, .1, { f2: 520, r: .03 }); noise(t, .03, .04, { type: 'highpass', f0: 3000 }); },
    ui_back(t) { osc('triangle', 520, t, .06, .09, { f2: 360 }); },
    ui_open(t) { noise(t, .22, .07, { f0: 500, f1: 2800, q: .9, a: .04, verb: .3 }); bell(sc(7), t + .06, .07, .5); },
    ui_close(t) { noise(t, .18, .05, { f0: 2400, f1: 500, q: .9, a: .02 }); },
    ui_toggle(t, o) { const on = !o || o.on; osc('triangle', on ? 520 : 700, t, .06, .1); osc('triangle', on ? 780 : 480, t + .06, .08, .1); },
    coin(t) { bell(1568, t, .13, .35); bell(2093, t + .07, .11, .45); },
    gem(t) { [0, 2, 4].forEach((n, i) => bell(sc(7 + n), t + i * .07, .12, .7)); },
    star(t, o) { const n = (o && o.n) || 1; bell(sc(7 + (n - 1) * 2), t, .17, 1.1); osc('sine', sc(14 + (n - 1) * 2), t + .02, .3, .05, { verb: .5 }); },
    launch(t) { noise(t, .55, .2, { f0: 260, f1: 2600, q: .8, a: .03, verb: .15 }); osc('sine', 200, t, .3, .28, { f2: 55 }); },
    dust(t, o) { const n = ((o && o.i) || 0) % 5; bell(sc(7 + [0, 1, 2, 4, 5][n]), t, .14, .5); },
    gate(t) { bell(sc(11), t, .13, .6); bell(sc(14), t + .1, .11, .7); },
    nudge(t) { noise(t, .14, .11, { type: 'highpass', f0: 1800, f1: 900, a: .01 }); osc('sine', 420, t, .08, .09, { f2: 260 }); },
    portal(t) { osc('sine', 220, t, .5, .15, { f2: 1300, fdur: .25, verb: .4 }); osc('sine', 1300, t + .25, .35, .09, { f2: 300, verb: .4 }); },
    crash(t) { for (let i = 0; i < 5; i++) noise(t + i * .035 + Math.random() * .02, .07, .15, { f0: 1200 + Math.random() * 2500, q: 1.4, a: .002 }); osc('sine', 110, t, .22, .26, { f2: 45 }); },
    burn(t) { noise(t, .7, .18, { type: 'highpass', f0: 5200, f1: 1800, a: .01 }); osc('sawtooth', 90, t, .5, .09, { f2: 40, lp: 400 }); },
    absorb(t) { osc('sine', 140, t, .9, .28, { f2: 34, verb: .4 }); noise(t, .8, .11, { type: 'lowpass', f0: 900, f1: 90, a: .05 }); },
    win(t) { [0, 2, 4, 7].forEach((n, i) => { bell(sc(7 + n), t + i * .11, .16, .9); osc('triangle', sc(n), t + i * .11, .4, .06, { verb: .4 }); }); bell(sc(21), t + .5, .11, 1.4); },
    fail(t) { osc('triangle', 330, t, .22, .12, { f2: 310, verb: .3 }); osc('triangle', 247, t + .2, .4, .12, { f2: 200, verb: .35 }); },
    tease(t) { osc('sine', 340, t, .14, .1, { f2: 300 }); osc('sine', 340, t + .16, .14, .1, { f2: 300 }); },
    rankup(t) { [0, 2, 4, 7, 9, 11].forEach((n, i) => bell(sc(7 + n), t + i * .09, .15, 1.0)); bell(sc(28), t + .6, .13, 1.6); noise(t, .8, .05, { f0: 600, f1: 3600, a: .1, verb: .4 }); },
    card_flip(t) { noise(t, .08, .13, { type: 'highpass', f0: 2500, a: .002 }); osc('triangle', 900, t + .02, .03, .05); },
    pack_open(t) { for (let i = 0; i < 7; i++) noise(t + i * .05, .06, .09, { f0: 2000 + Math.random() * 2000, q: 1, a: .003 }); [0, 2, 4].forEach((n, i) => bell(sc(7 + n), t + .4 + i * .09, .13, .8)); },
    unlock(t) { for (let i = 0; i < 6; i++) bell(sc(14 + i), t + i * .05, .09, .5); },
    error(t) { osc('square', 120, t, .09, .06, { lp: 600 }); osc('square', 110, t + .12, .12, .06, { lp: 600 }); },
    claim(t) { for (let i = 0; i < 6; i++) bell(1500 + Math.random() * 1200, t + i * .06, .09, .35); },
    ach(t) { [0, 4, 7].forEach((n, i) => bell(sc(7 + n), t + i * .1, .14, .9)); },
    merge(t) { osc('sine', 110, t, .25, .28, { f2: 60 }); noise(t, .3, .09, { f0: 300, f1: 1800, a: .05 }); },
    supernova(t) { osc('sine', 70, t, 1.1, .42, { f2: 24, verb: .3 }); noise(t, 1.3, .22, { type: 'lowpass', f0: 5000, f1: 120, a: .01, verb: .4 }); },
    tick(t) { osc('square', 1400, t, .015, .035, { lp: 3000 }); },
    swoosh(t) { noise(t, .25, .06, { f0: 400, f1: 1800, a: .06 }); },
    hint(t) { bell(sc(11), t, .11, .5); bell(sc(14), t + .1, .11, .7); },
    rewind(t) { noise(t, .45, .09, { f0: 3000, f1: 300, a: .02 }); osc('sawtooth', 600, t, .4, .04, { f2: 150, lp: 1500 }); }
  };
  A.sfxNames = Object.keys(S);
  A.sfx = function (name, o) {
    if (!ctx || !A.ready || ctx.state === 'suspended' && false) return;
    const s = S[name]; if (!s || cfg().sfx <= 0.001) return;
    const now = ctx.currentTime; if (lastPlay[name] && now - lastPlay[name] < .028) return; lastPlay[name] = now;
    try { s(now + .005, o || {}); } catch (e) { ORB.reportError(e, 'sfx:' + name); }
  };

  /* ---------- موسیقی لایه‌ای تطبیقی ---------- */
  const CHORDS = [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]];
  const MODES = {
    off: { pad: 0, box: 0, rhy: 0, tens: 0 }, menu: { pad: .9, box: .55, rhy: 0, tens: 0 }, aim: { pad: .8, box: .7, rhy: 0, tens: 0 },
    fly: { pad: .8, box: .85, rhy: .55, tens: 0 }, danger: { pad: .8, box: .8, rhy: .9, tens: .85 }, sandbox: { pad: .95, box: .45, rhy: 0, tens: 0 },
    win: { pad: 1, box: 1, rhy: .35, tens: 0 }, calm: { pad: 1, box: .3, rhy: 0, tens: 0 }, box: { pad: .5, box: 0, rhy: 0, tens: 0 }
  };
  const M = { on: false, mode: 'off', L: null, step: 0, next: 0, timer: 0, bpm: 84, rng: null };
  A.musicMode = function (m) { if (MODES[m]) { M.mode = m; applyLayers(); } };
  A.musicLayers = () => M.L && { pad: M.L.pad.gain.value, box: M.L.box.gain.value, rhy: M.L.rhy.gain.value, tens: M.L.tens.gain.value };
  function applyLayers() {
    if (!M.L || !ctx) return; const t = ctx.currentTime, md = MODES[M.mode];
    for (const k in md) M.L[k].gain.setTargetAtTime(md[k], t, k === 'tens' ? .35 : .7);
  }
  function stepDur() { return 60 / M.bpm / 2; }
  function schedStep(s, t) {
    const bar = Math.floor(s / 8) % 4, pos = s % 8, ch = CHORDS[bar], md = MODES[M.mode], L = M.L;
    if (pos === 0) {
      const len = stepDur() * 8;
      if (md.pad > .02) {
        ch.forEach(n => [-6, 6].forEach(det => { const o = osc('sawtooth', A.deg(n, 0), t, len, .026, { a: .7, r: 1.2, det, lp: 760, dest: L.pad, verb: .45 }); }));
        osc('sine', A.deg(ch[0], -1), t, len, .1, { a: .3, r: .8, dest: L.pad });
      }
      if (md.tens > .02) {
        const o1 = osc('sawtooth', A.deg(4, 1), t, len, .02, { a: .5, r: .8, lp: 2100, dest: L.tens, verb: .3 }), o2 = osc('sawtooth', A.deg(5, 1), t, len, .016, { a: .5, r: .8, lp: 2100, dest: L.tens, det: 8 });
        void o1; void o2;
      }
    }
    if (md.box > .02) {
      const r = M.rng, even = (pos & 1) === 0;
      if (r.next() < (even ? .82 : .4)) {
        const pat = [0, 1, 2, 1, 2, 1, 0, 2][pos], oct = (bar & 1) ? 2 : 1, n = ch[pat] + (r.chance(.18) ? 1 : 0);
        A.note(A.deg(n, oct), t, .05 + r.next() * .05, r.chance(.25) ? 'glass' : 'box', L.box);
      }
    }
    if (md.rhy > .02) {
      if (pos === 0 || pos === 4) { osc('sine', 130, t, .16, .22, { f2: 44, r: .05, dest: L.rhy }); }
      if (pos === 2 || pos === 6) noise(t, .09, .1, { f0: 1900, q: .9, a: .003, dest: L.rhy });
      if (!(pos & 1)) noise(t + stepDur() * .5, .03, .03, { type: 'highpass', f0: 7000, a: .001, dest: L.rhy });
    }
  }
  function sched() {
    if (!ctx || !M.on) return; applyLayers();
    const now = ctx.currentTime; if (M.next < now - .5) M.next = now + .05;
    while (M.next < now + .18) { try { schedStep(M.step, M.next); } catch (e) { ORB.reportError(e, 'music'); } M.next += stepDur(); M.step++; }
  }
  A.musicStart = function () {
    if (!ctx || M.on) return;
    M.L = {}; ['pad', 'box', 'rhy', 'tens'].forEach(k => { const g = ctx.createGain(); g.gain.value = 0; g.connect(musBus); M.L[k] = g; });
    M.rng = ORB.rng.make('music' + Date.now()); M.on = true; M.step = 0; M.next = ctx.currentTime + .08;
    M.timer = setInterval(sched, 40); applyLayers();
  };
  A.musicStop = function () { M.on = false; clearInterval(M.timer); if (M.L) { const L = M.L; M.L = null; setTimeout(() => { for (const k in L) try { L[k].disconnect(); } catch (e) { /* ignore */ } }, 1500); } };
  A.setTempo = b => { M.bpm = U.clamp(b, 50, 140); };

  /* ---------- ضبط خروجی (ScriptProcessor → WAV) ---------- */
  A.rec = {
    start() {
      if (!ctx || rec) return false;
      try {
        const sp = ctx.createScriptProcessor(4096, 2, 2), chunks = []; let n = 0;
        sp.onaudioprocess = e => { if (!rec) return; if (n > ctx.sampleRate * 95) return; chunks.push([new Float32Array(e.inputBuffer.getChannelData(0)), new Float32Array(e.inputBuffer.getChannelData(1))]); n += 4096; };
        master.connect(sp); sp.connect(ctx.destination); rec = { sp, chunks }; return true;
      } catch (e) { rec = null; return false; }
    },
    active: () => !!rec,
    stop() {
      if (!rec) return null; const r = rec; rec = null;
      try { master.disconnect(r.sp); } catch (e) { /* ignore */ } try { r.sp.disconnect(); } catch (e) { /* ignore */ } r.sp.onaudioprocess = null;
      return A.wav(r.chunks, ctx.sampleRate);
    }
  };
  A.wav = function (chunks, sr) {
    let n = 0; chunks.forEach(c => { n += c[0].length; });
    const buf = new ArrayBuffer(44 + n * 4), v = new DataView(buf), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
    let o = 44;
    chunks.forEach(c => { for (let i = 0; i < c[0].length; i++) { v.setInt16(o, Math.max(-1, Math.min(1, c[0][i])) * 32767, true); v.setInt16(o + 2, Math.max(-1, Math.min(1, c[1][i])) * 32767, true); o += 4; } });
    return new Uint8Array(buf);
  };
  A.bytesToB64 = function (u8) { let s = ''; const k = 0x8000; for (let i = 0; i < u8.length; i += k) s += String.fromCharCode.apply(null, u8.subarray(i, i + k)); return btoa(s); };

  bus.on('hidden', () => { A.suspend(); });
  bus.on('visible', () => { A.resume(); });
  ORB.audio = A;
})(typeof window !== 'undefined' ? window : globalThis);
