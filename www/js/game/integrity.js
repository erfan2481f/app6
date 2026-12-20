/* اوربیگامی — integrity.js : سلامتِ ذخیره.
   پس از هر بارگذاری/واردکردنِ کد، هر بخش از ذخیره‌ی بازیکن (کمپین، آلبوم، وظایف، دستاوردها، فروشگاه، ساندباکس…) با کاتالوگ‌های واقعیِ بازی
   سنجیده و پاک‌سازی می‌شود تا ذخیره‌ی خراب، دست‌کاری‌شده یا مالِ نسخه‌ای دیگر هرگز به خطا، NaN یا صفحه‌ی خراب نرسد.
   قرارداد: اعتبارسنج(برش، کلِ وضعیت) → برشِ پاک‌شده. ذخیره‌ی سالم دقیقاً همان‌طور برمی‌گردد (آزمونِ رفت‌وبرگشت در tools/tests/test_fuzz.js).
   منطقِ خالص؛ در node تست می‌شود. */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const store = ORB.store || require('../core/store.js');
  const V = store.v, isObj = V.isObj, own = V.own;
  const reg = (key, fn) => store.addValidator(key, fn);
  const known = (kind, id) => { const c = ORB.content; return !c || !c.item || !!c.item(kind, id); };
  const fin = v => typeof v === 'number' && isFinite(v);
  const KINDS = ['skin', 'theme', 'trail', 'avatar'];

  /* ---- اقلام و ظاهر ---- */
  reg('skills', sl => {
    const W = ORB.workshop, out = {};
    for (const k in sl) {
      if (!own(sl, k) || V.badKey(k)) continue;
      const nd = W && W.NODES ? W.NODES.filter(x => x.id === k)[0] : null; if (W && !nd) continue;
      const lv = V.int(sl[k], 0, nd ? nd.max : 99, 0); if (lv > 0) out[k] = lv;
    }
    return out;
  });
  reg('inv', iv => ({ hint: V.int(iv.hint, 0, 999, 0), extra: V.int(iv.extra, 0, 999, 0), shield: V.int(iv.shield, 0, 3, 0) }));
  reg('owned', (ow, s) => {
    const D = store.defaults();
    KINDS.forEach(k => {
      const arr = D.owned[k].concat(Array.isArray(ow[k]) ? ow[k] : []);
      ow[k] = V.uniq(arr.filter(id => typeof id === 'string' && id.length <= 40 && known(k, id))).slice(0, 400);
    });
    ['skin', 'theme', 'trail'].forEach(k => { if (typeof s.equip[k] !== 'string' || ow[k].indexOf(s.equip[k]) < 0) s.equip[k] = D.equip[k]; });
    if (ow.avatar.indexOf(s.profile.avatar) < 0) s.profile.avatar = D.profile.avatar;
    return ow;
  });

  /* ---- پیشرفت ---- */
  reg('camp', c => {
    const PW = (ORB.rules && ORB.rules.PER_WORLD) || 16, m = {};
    for (const k in c.m) {
      if (!own(c.m, k)) continue;
      const mt = /^([1-5])-(\d{1,2})$/.exec(k); if (!mt || +mt[2] < 1 || +mt[2] > PW) continue;
      const r = c.m[k]; if (!isObj(r)) continue;
      m[k] = { s: V.int(r.s, 0, 3, 0), n: V.int(r.n, 0, 1e6, 0), l: V.int(r.l, 0, 99, 0), d: V.int(r.d, 0, 999, 0) };
    }
    return { m, seen: V.flags(c.seen, k => k.length <= 24, 200) };
  });
  reg('album', a => {
    const A = ORB.album, ids = A ? A.CARDS.map(c => c.id) : null;
    const c = {};
    for (const k in a.c) { if (!own(a.c, k) || (ids && ids.indexOf(k) < 0)) continue; const n = V.int(a.c[k], 0, 999, 0); if (n > 0) c[k] = n; }
    const fresh = V.uniq(V.list(a.fresh, id => (typeof id === 'string' && own(c, id) ? id : null), 64));
    const sets = {};
    for (const k in a.sets) { if (own(a.sets, k) && a.sets[k] && (k === 'grand' || (A ? !!A.SETS.filter(x => x.id === k)[0] : /^s\d+$/.test(k)))) sets[k] = 1; }
    return { c, fresh, sets, pity: V.int(a.pity, 0, 999, 0), lpity: V.int(a.lpity, 0, 999, 0), scrap: V.int(a.scrap, 0, 1e7, 0) };
  });
  reg('cal', c => {
    const streak = V.int(c.streak, 0, 1e6, 0);
    return {
      last: V.int(c.last, -1, 1e7, -1), streak, best: Math.max(V.int(c.best, 0, 1e6, 0), streak), claimedDay: V.int(c.claimedDay, -1, 1e7, -1), ms: V.flags(c.ms, k => k.length <= 24, 100),
      hist: V.uniq(V.list(c.hist, x => { const d = V.int(x, -1, 1e7, -1); return d >= 0 ? d : null; }, 200)).slice(-60)
    };
  });
  reg('chal', c => {
    const days = {}; let n = 0;
    for (const k in c.days) {
      if (!own(c.days, k) || !/^\d{1,7}$/.test(k)) continue; const r = c.days[k]; if (!isObj(r)) continue;
      days[k] = { s: V.int(r.s, 0, 3, 0), sc: V.int(r.sc, 0, 1e6, 0), n: V.int(r.n, 0, 1e6, 0) }; if (++n > 4000) break;
    }
    return { days, total: V.int(c.total, 0, 1e6, 0) };
  });
  reg('endless', e => ({
    best: V.int(e.best, 0, 1e6, 0), runs: V.int(e.runs, 0, 1e6, 0), day: V.int(e.day, -1, 1e7, -1), earned: V.int(e.earned, 0, 1e9, 0),
    ms: V.flags(e.ms, k => /^\d{1,4}$/.test(k), 40)
  }));
  reg('league', l => ({
    week: V.int(l.week, -1, 1e6, -1), pts: V.int(l.pts, 0, 1e9, 0), claimed: V.int(l.claimed, -1, 1e6, -1),
    hist: V.list(l.hist, h => (isObj(h) ? { w: V.int(h.w, -1, 1e6, 0), rank: V.int(h.rank, 1, 999, 99), pts: V.int(h.pts, 0, 1e9, 0) } : null), 12)
  }));

  /* ---- وظایف، دستاوردها، فروشگاه ---- */
  reg('quests', q => {
    const Q = ORB.quests, tplOf = id => (Q ? Q.TEMPLATES.filter(t => t.id === id)[0] || null : null);
    const fixList = list => V.list(list, it => {
      if (!isObj(it) || typeof it.id !== 'string') return null;
      const t = tplOf(it.id); if (Q && !t) return null;
      const rew = isObj(it.rew) ? it.rew : {};
      return { id: it.id.slice(0, 24), key: t ? t.stat : V.str(it.key, 24, ''), target: V.int(it.target, 1, 1e6, 1), base: V.int(it.base, 0, 1e12, 0), rew: { s: V.int(rew.s, 0, 1e5, 0), xp: V.int(rew.xp, 0, 1e5, 0) }, claimed: it.claimed === true };
    }, 3);
    const mk = (src, tk) => {
      const x = isObj(src) ? src : {}, list = fixList(x.list), o = { list, bonus: x.bonus === true };
      o[tk] = list.length ? V.int(x[tk], -1, 1e7, -1) : -1;
      if (tk === 'day') { const rr = V.int(x.rr, 0, 1e6, 0); if (rr) o.rr = rr; }
      return o;
    };
    return { d: mk(q.d, 'day'), w: mk(q.w, 'week') };
  });
  reg('ach', a => {
    const H = ORB.achievements; if (!H) return a;
    const out = {};
    H.LIST.forEach(x => {
      if (!own(a, x.id) || !isObj(a[x.id])) return;
      const c = V.int(a[x.id].c, 0, 3, 0); out[x.id] = { r: Math.max(c, V.int(a[x.id].r, 0, 3, 0)), c };
    });
    return out;
  });
  reg('shop', sh => {
    const A = ORB.album;
    const price = p => {
      if (!isObj(p)) return null; const o = {}, s = V.int(p.s, 0, 1e7, 0), c = V.int(p.c, 0, 1e5, 0);
      if (s) o.s = s; if (c) o.c = c; return s || c ? o : null;
    };
    const offers = V.list(sh.offers, o => {
      if (!isObj(o) || typeof o.id !== 'string' || o.id.length > 12) return null;
      const pr = price(o.price), was = price(o.was); if (!pr || !was) return null;
      const b = { id: o.id, type: o.type, price: pr, was, off: V.int(o.off, 0, 99, 0) };
      if (o.type === 'cos') {
        if (KINDS.indexOf(o.kind) < 0 || typeof o.item !== 'string' || !known(o.kind, o.item)) return null;
        b.kind = o.kind; b.item = o.item; return b;
      }
      if (o.type === 'bundle') {
        if (o.cons !== 'hint' && o.cons !== 'extra') return null;
        b.cons = o.cons; b.n = V.int(o.n, 1, 99, 1); b.ic = V.str(o.ic, 8, '🎁'); b.fa = V.str(o.fa, 40, ''); b.en = V.str(o.en, 40, ''); return b;
      }
      if (o.type === 'pack') {
        if (typeof o.pack !== 'string' || (A && !own(A.PACKS, o.pack))) return null;
        b.pack = o.pack; return b;
      }
      return null;
    }, 3);
    const ok = offers.length === 3;                       // فهرستِ ناقص دوباره ساخته می‌شود (Sh.refresh)
    return { day: ok ? V.int(sh.day, -1, 1e7, -1) : -1, offers: ok ? offers : [], rerolls: V.int(sh.rerolls, 0, 1e4, 0), bought: V.flags(sh.bought, k => k.length <= 12, 12) };
  });

  /* ---- ساندباکس و جعبه‌ی موزیکال ---- */
  reg('sb', sb => {
    const N = ORB.nbody, kinds = N ? N.KIND_LIST : null;
    const bodies = arr => V.list(arr, s => {
      if (!isObj(s) || typeof s.k !== 'string' || (kinds && kinds.indexOf(s.k) < 0)) return null;
      const m = V.num(s.m, 0, 1e7, 0), x = V.num(s.x, -1e8, 1e8, NaN), y = V.num(s.y, -1e8, 1e8, NaN);
      if (!(m > 0) || x !== x || y !== y) return null;
      return { k: s.k, m, x, y, vx: V.num(s.vx, -1e6, 1e6, 0), vy: V.num(s.vy, -1e6, 1e6, 0) };
    }, 64);
    const slots = [];
    for (let i = 0; i < 3; i++) {
      const x = sb.slots[i];
      slots.push(isObj(x) && Array.isArray(x.b) ? { b: bodies(x.b), t: V.num(x.t, 0, 4.1e12, 0), n: V.int(x.n, 0, 64, 0), p: typeof x.p === 'string' ? x.p.slice(0, 24) : null } : null);
    }
    let last = sb.last;
    if (isObj(last) && Array.isArray(last.b)) {
      const cam = Array.isArray(last.cam) && last.cam.length === 3 && last.cam.every(fin) ? [V.num(last.cam[0], -1e8, 1e8, 0), V.num(last.cam[1], -1e8, 1e8, 0), V.num(last.cam[2], 0.06, 2.2, 1)] : null;
      last = { b: bodies(last.b), cam, p: typeof last.p === 'string' ? last.p.slice(0, 24) : null, t: V.num(last.t, 0, 1e9, 0) };
    } else last = typeof last === 'string' && last.length <= 24 ? last : null;
    return { slots, last, exp: V.flags(sb.exp, k => k.length <= 24, 100), trails: sb.trails !== false, labels: sb.labels === true };
  });
  reg('box', b => {
    const M = ORB.mbox, rings = (M && M.RINGS) || 8, lo = (M && M.BPM_MIN) || 50, hi = (M && M.BPM_MAX) || 140;
    const scales = M && M.SCALES ? M.SCALES.map(s => s.id) : null;
    const bodies = Array.isArray(b.bodies) ? V.list(b.bodies, s => (isObj(s) && fin(s.r) ? { r: V.int(s.r, 0, rings - 1, 0), p: V.num(s.p, 0, 1, 0), m: V.num(s.m, 0, 16, 1) } : null), 16) : null;
    return { scale: typeof b.scale === 'string' && (!scales || scales.indexOf(b.scale) >= 0) ? b.scale : 'penta', bpm: V.int(b.bpm, lo, hi, 84), mode: b.mode === 'cosmos' ? 'cosmos' : 'loop', bodies };
  });

  /* ---- پرچم‌ها و نکته‌ها ---- */
  reg('flags', f => {
    const out = {};
    for (const k in f) {
      if (!own(f, k) || V.badKey(k) || k === 'egg' || k === 'rep' || k.length > 24) continue;
      const v = f[k];
      if (typeof v === 'boolean') out[k] = v; else if (typeof v === 'number') out[k] = V.num(v, -1, 4.1e12, 0); else if (typeof v === 'string') out[k] = v.slice(0, 40);
    }
    out.intro = f.intro === true; out.tutorial = f.tutorial === true;
    out.egg = V.flags(f.egg, k => k.length <= 24, 64);
    if (isObj(f.rep)) out.rep = { d: V.int(f.rep.d, -1, 1e7, -1), n: V.int(f.rep.n, 0, 1e6, 0) };
    return out;
  });
  reg('tips', t => {
    const o = {};
    for (const k in t) { if (own(t, k) && !V.badKey(k) && k.length <= 32 && (typeof t[k] === 'number' || typeof t[k] === 'boolean')) o[k] = t[k]; }
    return o;
  });

  ORB.integrity = { KINDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = ORB.integrity;
})(typeof window !== 'undefined' ? window : globalThis);
