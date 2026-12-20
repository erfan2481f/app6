/* اوربیگامی — mbox.js : منطقِ «جعبه‌ی موزیکالِ کیهانی». خالص، قطعی و قابل تست در node.
   هر جرم روی یک حلقه می‌چرخد؛ هر بار که از خطِ بالا (پلی‌هد) بگذرد یک نت می‌نوازد.
   حلقه = بلندیِ صدا (بیرونی‌ترین = بم‌ترین). در حالتِ «چرخه» تندیِ هر جرم مضربی از میزان است (الگوی تکرارشونده)،
   در حالتِ «کیهانی» تندی‌ها قانونِ کپلر را دنبال می‌کنند و الگو هیچ‌وقت دقیقاً تکرار نمی‌شود. */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const M = {};
  const TAU = Math.PI * 2;
  M.RINGS = 8; M.ROOT = 196; M.BEATS = 4; M.MULTS = [0.5, 1, 2, 3, 4]; M.BPM_MIN = 50; M.BPM_MAX = 140;

  /* نیم‌پرده‌ها (کرن/سُری با ۱٫۵ نیم‌پرده تقریب زده شده‌اند) */
  M.SCALES = [
    { id: 'penta', fa: 'پنتاتونیک', en: 'Pentatonic', dfa: 'هرچه بزنی خوش می‌نشیند', den: 'Whatever you play sounds good', st: [0, 2, 4, 7, 9], sol: [0, 1, 2, 4, 5] },
    { id: 'mahur', fa: 'ماهور', en: 'Mahur', dfa: 'روشن و شاد', den: 'Bright and open', st: [0, 2, 4, 5, 7, 9, 11], sol: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'shur', fa: 'شور', en: 'Shur', dfa: 'نرم و دل‌گرفته', den: 'Tender and wistful', st: [0, 1.5, 3, 5, 7, 8, 10], sol: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'chahargah', fa: 'چهارگاه', en: 'Chahargah', dfa: 'باشکوه و شرقی', den: 'Grand and eastern', st: [0, 1, 4, 5, 7, 8, 11], sol: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'homayun', fa: 'همایون', en: 'Homayun', dfa: 'سوزناک و ژرف', den: 'Deep and aching', st: [0, 1.5, 4, 5, 7, 8, 10], sol: [0, 1, 2, 3, 4, 5, 6] }
  ];
  const SOL = [['دو', 'ر', 'می', 'فا', 'سل', 'لا', 'سی'], ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si']];
  M.scale = id => M.SCALES.find(s => s.id === id) || M.SCALES[0];
  /** بسامدِ نتِ k‌ام (۰ = بم‌ترین) */
  M.freq = (sid, k) => { const s = M.scale(sid), n = s.st.length, oct = Math.floor(k / n), d = ((k % n) + n) % n; return M.ROOT * Math.pow(2, (s.st[d] + 12 * oct) / 12); };
  M.noteLabel = (sid, k, lang) => { const s = M.scale(sid), n = s.st.length, d = ((k % n) + n) % n, oct = Math.floor(k / n); return SOL[lang === 'en' ? 1 : 0][s.sol[d]] + (oct > 0 ? '′'.repeat(oct) : ''); };
  /** شعاعِ حلقه به‌صورتِ کسری از شعاعِ دیسک: حلقه‌ی ۰ بیرونی‌ترین */
  M.ringR = k => 0.96 - 0.66 * (k / (M.RINGS - 1));
  M.kepler = k => Math.pow(1 / M.ringR(k), 1.5);
  M.defaultMult = k => (k < 3 ? 1 : k < 6 ? 2 : 4);
  M.timbre = k => (k <= 2 ? 'glass' : k <= 5 ? 'box' : 'pluck');
  const wrap = a => { a %= TAU; return a < 0 ? a + TAU : a; };

  M.create = function (o) {
    o = o || {};
    const box = { bodies: [], cap: o.cap || 4, bpm: o.bpm || 84, scale: o.scale || 'penta', mode: o.mode === 'cosmos' ? 'cosmos' : 'loop', time: 0, nextId: 1 };
    box.barDur = () => M.BEATS * 60 / box.bpm;
    box.mult = b => (box.mode === 'cosmos' ? M.kepler(b.ring) : b.mult);
    box.omega = b => TAU * box.mult(b) / box.barDur();
    box.get = id => box.bodies.find(b => b.id === id) || null;
    box.setBpm = v => { box.bpm = Math.max(M.BPM_MIN, Math.min(M.BPM_MAX, Math.round(v))); };
    /** phase بر حسبِ «دور» (۰..۱) از پلی‌هد به‌سمتِ ساعت‌گرد */
    box.add = function (ring, phaseTurns, mult) {
      if (box.bodies.length >= box.cap || ring < 0 || ring >= M.RINGS) return null;
      const b = { id: box.nextId++, ring: ring | 0, p: wrap((phaseTurns || 0) * TAU), mult: M.MULTS.indexOf(mult) >= 0 ? mult : M.defaultMult(ring | 0) };
      box.bodies.push(b); return b;
    };
    box.remove = id => { const i = box.bodies.findIndex(b => b.id === id); if (i < 0) return false; box.bodies.splice(i, 1); return true; };
    box.clear = () => { box.bodies = []; };
    box.setMult = (id, m) => { const b = box.get(id); if (!b || M.MULTS.indexOf(m) < 0) return false; b.mult = m; return true; };
    /** نقطه‌ی نمایشی در زمانِ tv */
    box.angle = (b, tv) => wrap(b.p + box.omega(b) * ((tv == null ? box.time : tv) - box.time));
    /** جرم را طوری می‌گذارد که در زمانِ tv در زاویه‌ی phaseTurns (دور) دیده شود */
    box.place = function (id, ring, phaseTurns, tv) {
      const b = box.get(id); if (!b) return false; b.ring = Math.max(0, Math.min(M.RINGS - 1, ring | 0));
      b.p = wrap(phaseTurns * TAU - box.omega(b) * ((tv == null ? box.time : tv) - box.time)); return true;
    };
    /** پیشروی تا زمانِ t؛ برخوردها با پلی‌هد را به ترتیب زمان برمی‌گرداند */
    box.advance = function (t) {
      const evs = []; if (!(t > box.time)) return evs; const dt = t - box.time;
      box.bodies.forEach(b => {
        const w = box.omega(b), p0 = b.p, p1 = p0 + w * dt; let k = 1;
        while (k * TAU <= p1) { evs.push({ id: b.id, ring: b.ring, t: box.time + (k * TAU - p0) / w }); k++; }
        b.p = p1 - (k - 1) * TAU;
      });
      box.time = t; evs.sort((a, b) => a.t - b.t); return evs;
    };
    box.load = function (list) { box.bodies = []; (list || []).slice(0, box.cap).forEach(s => box.add(s.r, s.p, s.m)); return box; };
    box.save = () => box.bodies.map(b => ({ r: b.ring, p: +(b.p / TAU).toFixed(4), m: b.mult }));
    return box;
  };

  /* ---------- پیش‌تنظیم‌ها: پیشوندِ ۴ جرمِ اول همیشه یک جمله‌ی کامل است؛ بقیه رنگ می‌افزایند ---------- */
  const B = (r, p, m) => ({ r, p, m });
  M.PRESETS = [
    { id: 'lullaby', ic: '🌙', fa: 'لالاییِ ماه', en: 'Moon Lullaby', scale: 'penta', bpm: 70, mode: 'loop', bodies: [B(5, 0, 1), B(3, 0.5, 2), B(6, 0.25, 4), B(1, 0, 1), B(4, 0.75, 2), B(7, 0.125, 3)] },
    { id: 'rain', ic: '🌧️', fa: 'بارانِ صبحگاهی', en: 'Morning Rain', scale: 'mahur', bpm: 84, mode: 'loop', bodies: [B(7, 0, 3), B(4, 0.25, 2), B(2, 0.5, 4), B(0, 0, 1), B(5, 0.5, 1), B(6, 0.75, 2)] },
    { id: 'caravan', ic: '🐪', fa: 'کاروان‌سرا', en: 'Caravanserai', scale: 'chahargah', bpm: 92, mode: 'loop', bodies: [B(0, 0, 1), B(2, 0.25, 2), B(5, 0, 4), B(4, 0.5, 1), B(7, 0.1, 3), B(3, 0.75, 2), B(6, 0.5, 2), B(1, 0.5, 1)] },
    { id: 'desert', ic: '🏜️', fa: 'شبِ کویر', en: 'Desert Night', scale: 'shur', bpm: 62, mode: 'loop', bodies: [B(0, 0, 0.5), B(3, 0.5, 1), B(5, 0.25, 2), B(7, 0.75, 1), B(4, 0, 3), B(2, 0.5, 2)] },
    { id: 'spring', ic: '⛲', fa: 'چشمه‌ی بلورین', en: 'Crystal Spring', scale: 'penta', bpm: 108, mode: 'loop', bodies: [B(7, 0, 4), B(6, 0.125, 4), B(5, 0.25, 2), B(3, 0.5, 2), B(1, 0, 1), B(4, 0.1, 3), B(2, 0.75, 1), B(0, 0, 1)] },
    { id: 'orrery', ic: '🔭', fa: 'ساعتِ کیهانی', en: 'Cosmic Clock', scale: 'homayun', bpm: 76, mode: 'cosmos', bodies: [B(1, 0, 1), B(3, 0.3, 1), B(4, 0.6, 1), B(6, 0.1, 1), B(7, 0.8, 1), B(5, 0.45, 1)] }
  ];
  M.preset = id => M.PRESETS.find(p => p.id === id) || null;
  /** «ستاره‌ی کوچک» برای تخم‌مرغِ مخفی (درجه‌های مقیاس) */
  M.TWINKLE = [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0];

  ORB.mbox = M;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
