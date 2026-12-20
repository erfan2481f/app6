/* اوربیگامی — store.js : ذخیره‌ی نسخه‌دار، مهاجرت، پشتیبان خودکار، کد خروجی/ورودی، بازیابی + سپرِ ذخیره‌ی خراب/خصمانه
   (ادغامِ نوع‌-امن، کلیدهای خطرناک، پاک‌سازیِ عددها، اعتبارسنج‌های هر بخش که ماژول integrity ثبت می‌کند) */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util || require('./util.js');
  const bus = ORB.bus || require('./bus.js');

  const VERSION = 1, KEY = 'orbigami.save', BAK = 'orbigami.bak', CODE_PREFIX = 'ORB1.', MAX_CODE = 1600000;
  const STAT_KEYS = ['launches', 'clears', 'stars3', 'dust', 'dist', 'playSec', 'bodies', 'merges', 'supernovas', 'blackholes',
    'notes', 'sandSec', 'shares', 'cards', 'packs', 'purchases', 'hints', 'nudges', 'retries', 'daily', 'catches', 'gates', 'orbits',
    'tours', 'deliveries', 'perfects', 'exps', 'rankups', 'slowSec', 'rewinds', 'fails', 'endlessBest', 'musicSec', 'taps', 'crashBH', 'wormholes', 'logoTaps', 'days'];

  function defaults() {
    const stats = {}; STAT_KEYS.forEach(k => { stats[k] = 0; });
    return {
      v: VERSION, created: 0, clock: { max: 0, resets: 0 },
      profile: { name: '', avatar: 'a_plane' },
      settings: { lang: 'fa', sfx: 0.85, music: 0.6, vibrate: true, reduceMotion: false, colorblind: false, textScale: 1, lefty: false, releaseLaunch: false, labels: true, field: false, trails: true, hintsOn: true, quality: 'auto' },
      wallet: { stardust: 120, crystals: 3 },
      life: { stardust: 0, crystals: 0, spentS: 0, spentC: 0 },
      xp: 0,
      inv: { hint: 1, extra: 0, shield: 0 },
      skills: {},
      owned: { skin: ['p_classic'], theme: ['t_night'], trail: ['tr_stitch'], avatar: ['a_plane', 'a_sun', 'a_moon', 'a_star'] },
      equip: { skin: 'p_classic', theme: 't_night', trail: 'tr_stitch' },
      camp: { m: {}, seen: {} },
      album: { c: {}, fresh: [], sets: {}, pity: 0, lpity: 0, scrap: 0 },
      cal: { last: -1, streak: 0, best: 0, claimedDay: -1, ms: {}, hist: [] },
      chal: { days: {}, total: 0 },
      quests: { d: { day: -1, list: [], bonus: false }, w: { week: -1, list: [], bonus: false } },
      ach: {},
      stats,
      shop: { day: -1, offers: [], rerolls: 0, bought: {} },
      sb: { slots: [null, null, null], last: null, exp: {} },
      box: { scale: 'penta', bpm: 84, mode: 'loop', bodies: null },
      league: { week: -1, pts: 0, claimed: -1, hist: [] },
      endless: { best: 0, runs: 0, day: -1, earned: 0, ms: {} },
      tips: {}, flags: { intro: false, tutorial: false, egg: {} }, news: 0,
      pro: false
    };
  }

  /* ---------- ابزارِ اعتبارسنجی (برای store و ماژولِ integrity) ---------- */
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const badKey = k => k === '__proto__' || k === 'constructor' || k === 'prototype';
  const MAX_DEPTH = 8, MAX_KEYS = 20000, MAX_STR = 4000;

  const V = {
    own, isObj, badKey,
    /** عددِ محدود‌شده به [lo,hi]؛ رشته‌ی عددی هم پذیرفته می‌شود؛ NaN/Infinity/نوعِ دیگر → def */
    num(v, lo, hi, def) {
      if (typeof v === 'string' && v.trim() !== '') v = +v;
      if (typeof v !== 'number' || v !== v || v === Infinity || v === -Infinity) return def;
      return v < lo ? lo : v > hi ? hi : v;
    },
    int(v, lo, hi, def) { return Math.round(V.num(v, lo, hi, def)); },
    str(v, max, def) { return typeof v === 'string' ? v.slice(0, max) : def; },
    /** نگاشتِ {کلید: ۱} از مقدارهای درست؛ keyOk(k) کلیدهای مجاز را می‌سنجد؛ حداکثر max کلید */
    flags(o, keyOk, max) {
      const out = {}; if (!isObj(o)) return out; let n = 0;
      for (const k in o) { if (!own(o, k) || badKey(k) || (keyOk && !keyOk(k)) || !o[k]) continue; out[k] = 1; if (++n >= (max || 500)) break; }
      return out;
    },
    /** نگاشتِ آرایه با fn(item,i) (null/undefined = دورریختن)، حداکثر max عضو */
    list(a, fn, max) {
      const out = []; if (!Array.isArray(a)) return out;
      for (let i = 0; i < a.length && out.length < max; i++) { const x = fn(a[i], i); if (x !== null && x !== undefined) out.push(x); }
      return out;
    },
    uniq(a) { const seen = Object.create(null), out = []; a.forEach(x => { if (!seen[x]) { seen[x] = 1; out.push(x); } }); return out; }
  };

  /** کپیِ عمیقِ مقدارِ JSON بدونِ کلیدهای خطرناک؛ تابع/نماد دور ریخته می‌شود و عمق/اندازه محدود است */
  function clone(v, d) {
    if (v === null) return null;
    const t = typeof v;
    if (t === 'number') return isFinite(v) ? v : 0;
    if (t === 'string') return v.length > MAX_STR ? v.slice(0, MAX_STR) : v;
    if (t === 'boolean') return v;
    if (t !== 'object' || d > MAX_DEPTH) return null;
    if (Array.isArray(v)) { const a = []; for (let i = 0; i < v.length && i < MAX_KEYS; i++) a.push(clone(v[i], d + 1)); return a; }
    const o = {}; let n = 0;
    for (const k in v) { if (!own(v, k) || badKey(k)) continue; if (++n > MAX_KEYS) break; o[k] = clone(v[k], d + 1); }
    return o;
  }

  /** ادغامِ عمیق و نوع‌-امن: مقدارهای ذخیره‌شده فقط وقتی روی پیش‌فرض‌ها می‌نشینند که از همان نوع باشند
      (شیء↔شیء، آرایه↔آرایه، عدد↔عددِ محدود/رشته‌ی عددی، رشته↔رشته، بولی↔بولی). کلیدِ ناشناخته (نگاشت‌های پویا/نسخه‌ی آینده) کپیِ پاک‌شده می‌شود. */
  function merge(base, src, depth) {
    depth = depth | 0;
    if (depth > MAX_DEPTH || !isObj(src)) return base;
    for (const k in src) {
      if (!own(src, k) || badKey(k)) continue;
      const sv = src[k];
      if (!own(base, k)) { base[k] = clone(sv, 0); continue; }
      const bv = base[k];
      if (isObj(bv)) { if (isObj(sv)) merge(bv, sv, depth + 1); }
      else if (Array.isArray(bv)) { if (Array.isArray(sv)) base[k] = clone(sv, 0); }
      else if (typeof bv === 'number') { const n = V.num(sv, -Infinity, Infinity, NaN); if (n === n) base[k] = n; }
      else if (typeof bv === 'string') { if (typeof sv === 'string') base[k] = sv.slice(0, MAX_STR); }
      else if (typeof bv === 'boolean') { if (typeof sv === 'boolean') base[k] = sv; }
      else if (bv === null || bv === undefined) { if (typeof sv !== 'function') base[k] = clone(sv, 0); }
    }
    return base;
  }

  /* ---------- اعتبارسنج‌های هر بخش (ماژولِ integrity ثبت می‌کند) ---------- */
  const validators = [];
  /** fn(برش، کلِ وضعیت) → برشِ پاک‌شده. اگر پرتاب کند همان برش به پیش‌فرض برمی‌گردد. */
  function addValidator(key, fn) { validators.push({ key, fn }); }
  function runValidators(s) {
    validators.forEach(v => {
      try { s[v.key] = v.fn(s[v.key], s); }
      catch (e) {
        store.vErrors.push(v.key + ': ' + (e && e.message)); if (store.vErrors.length > 20) store.vErrors.shift();
        s[v.key] = defaults()[v.key];
      }
    });
    return s;
  }

  const CAPS = { 'wallet.stardust': 1e9, 'wallet.crystals': 1e6, xp: 1e9, created: 4.1e12, 'clock.max': 4.1e12 };
  /** هر برگِ عددیِ پیش‌فرض‌ها: متناهی، گِرد، و در بازه (پیش‌فرضِ منفی یعنی «ناموجود=−۱» مجاز است) */
  function cleanNums(s, d, path) {
    for (const k in d) {
      const dv = d[k], p = path ? path + '.' + k : k;
      if (isObj(dv)) {
        if (!isObj(s[k])) s[k] = JSON.parse(JSON.stringify(dv));
        if (p !== 'settings' && p !== 'stats') cleanNums(s[k], dv, p);
      } else if (typeof dv === 'number') {
        s[k] = V.int(s[k], dv < 0 ? dv : 0, CAPS[p] || (path === 'inv' ? 9999 : 1e12), dv);
      }
    }
  }

  /* پاک‌سازی مقادیر (نوع‌ها را merge تضمین کرده؛ اینجا بازه‌ها و ساختارِ لازم برای بقیه‌ی برنامه) */
  function sanitize(s) {
    const D = defaults();
    cleanNums(s, D, '');
    s.v = V.int(s.v, 1, 1e6, VERSION);
    const st = {};
    for (const k in s.stats) { if (own(s.stats, k) && !badKey(k) && k.length <= 24) st[k] = V.num(s.stats[k], 0, 1e12, 0); }
    STAT_KEYS.forEach(k => { if (!own(st, k)) st[k] = 0; });
    s.stats = st;
    const se = s.settings;
    se.sfx = V.num(se.sfx, 0, 1, D.settings.sfx); se.music = V.num(se.music, 0, 1, D.settings.music);
    se.textScale = V.num(se.textScale, .85, 1.4, 1);
    if (se.lang !== 'en') se.lang = 'fa';
    if (['auto', 'high', 'mid', 'low'].indexOf(se.quality) < 0) se.quality = 'auto';
    s.profile.name = V.str(s.profile.name, 16, '').replace(/[\u0000-\u001f\u007f]/g, '');
    s.profile.avatar = V.str(s.profile.avatar, 40, D.profile.avatar);
    ['skin', 'theme', 'trail'].forEach(k => { s.equip[k] = V.str(s.equip[k], 40, D.equip[k]); });
    ['skin', 'theme', 'trail', 'avatar'].forEach(k => {
      const a = V.uniq(V.list(s.owned[k], x => (typeof x === 'string' && x.length <= 40 ? x : null), 400));
      s.owned[k] = a.length ? a : D.owned[k];
    });
    const slots = Array.isArray(s.sb.slots) ? s.sb.slots.slice(0, 3) : [];
    while (slots.length < 3) slots.push(null);
    s.sb.slots = slots;
    return runValidators(s);
  }

  function migrate(s) {
    if (!s.v) s.v = 1;
    // نسخه‌های بعدی اینجا اضافه می‌شوند: if (s.v < 2) { ...; s.v = 2; }
    return s;
  }

  /* پشتیبان‌ساز ذخیره‌سازی: localStorage با fallback حافظه */
  const mem = {};
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] == null ? null : mem[k]; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { delete mem[k]; } }
  };

  const store = {
    VERSION, STAT_KEYS, defaults, state: defaults(), recovered: null, dirty: false, v: V, validators, vErrors: [], addValidator,

    load() {
      let raw = ls.get(KEY), st = null, how = 'main';
      const tryParse = r => { try { const o = JSON.parse(r); return isObj(o) && o.wallet ? o : null; } catch (e) { return null; } };
      if (raw) st = tryParse(raw);
      if (!st) { const b = ls.get(BAK); if (b) { st = tryParse(b); if (st) how = 'backup'; } }
      if (!st) { how = raw ? 'corrupt' : 'fresh'; }
      try {
        const base = defaults();
        if (st) { migrate(st); merge(base, st); }
        store.state = sanitize(base);
      } catch (e) {                                   // ذخیره‌ای که هیچ‌طور خوانده نشد: از نو، ولی برنامه بالا بیاید
        store.state = sanitize(defaults()); how = 'corrupt';
        if (ORB.reportError) ORB.reportError(e, 'load');
      }
      if (!store.state.created) store.state.created = Date.now();
      store.recovered = how === 'backup' || how === 'corrupt' ? how : null;
      if (ORB.i18n) ORB.i18n.lang = store.state.settings.lang;
      bus.emit('store:loaded', how);
      return how;
    },

    /** ذخیره‌ی بلافاصله (با پشتیبان از نسخه‌ی قبلی سالم) */
    saveNow() {
      try {
        const str = JSON.stringify(store.state);
        const prev = ls.get(KEY);
        ls.set(KEY, str);
        if (prev && prev.length > 20) ls.set(BAK, prev);
        store.dirty = false;
      } catch (e) { if (ORB.reportError) ORB.reportError(e, 'save'); }
    },
    /** علامت‌گذاری تغییر و ذخیره‌ی با تأخیر */
    touch() { store.dirty = true; bus.emit('store:change'); store._deb(); },
    _deb: U.debounce(() => store.saveNow(), 500),

    /* ---------- کیف پول (ورودیِ نامعتبر هرگز موجودی را خراب نمی‌کند) ---------- */
    addStardust(n, why) {
      n = Math.round(n); if (!n || !isFinite(n)) return 0; const w = store.state.wallet;
      w.stardust = Math.min(1e9, Math.max(0, w.stardust + n)); if (n > 0) store.state.life.stardust += n;
      bus.emit('wallet', 'stardust', n, why); store.touch(); return n;
    },
    addCrystals(n, why) {
      n = Math.round(n); if (!n || !isFinite(n)) return 0; const w = store.state.wallet;
      w.crystals = Math.min(1e6, Math.max(0, w.crystals + n)); if (n > 0) store.state.life.crystals += n;
      bus.emit('wallet', 'crystals', n, why); store.touch(); return n;
    },
    spendStardust(n) { n = Math.round(n); if (!(n >= 0) || !isFinite(n) || store.state.wallet.stardust < n) return false; store.state.wallet.stardust -= n; store.state.life.spentS += n; bus.emit('wallet', 'stardust', -n, 'spend'); store.touch(); return true; },
    spendCrystals(n) { n = Math.round(n); if (!(n >= 0) || !isFinite(n) || store.state.wallet.crystals < n) return false; store.state.wallet.crystals -= n; store.state.life.spentC += n; bus.emit('wallet', 'crystals', -n, 'spend'); store.touch(); return true; },
    stat(k, n) {
      const s = store.state.stats, d = n == null ? 1 : +n; if (!isFinite(d) || d < 0) return;
      s[k] = (s[k] || 0) + d; bus.emit('stat', k, s[k], d); store.dirty = true; store._deb();
    },
    statMax(k, v) { const s = store.state.stats; if (isFinite(v) && v > (s[k] || 0)) { s[k] = v; bus.emit('stat', k, v, 0); store.touch(); } },

    /* ---------- کد خروجی/ورودی ---------- */
    exportCode() {
      const j = JSON.stringify(store.state);
      return CODE_PREFIX + U.b64enc(j) + '.' + U.crc32(j).toString(16);
    },
    importCode(code) {
      try {
        code = String(code == null ? '' : code);
        if (code.length > MAX_CODE) return { ok: false, err: 'format' };
        code = code.replace(/\s+/g, '');
        if (code.indexOf(CODE_PREFIX) !== 0) return { ok: false, err: 'format' };
        const rest = code.slice(CODE_PREFIX.length), dot = rest.lastIndexOf('.');
        if (dot < 0) return { ok: false, err: 'format' };
        const j = U.b64dec(rest.slice(0, dot));
        if (U.crc32(j).toString(16) !== rest.slice(dot + 1)) return { ok: false, err: 'checksum' };
        const o = JSON.parse(j); if (!isObj(o) || !o.wallet) return { ok: false, err: 'format' };
        migrate(o); const base = defaults(); merge(base, o); const next = sanitize(base);
        if (!next.created) next.created = Date.now();
        store.state = next;
        if (ORB.i18n) ORB.i18n.lang = store.state.settings.lang;
        store.saveNow(); bus.emit('store:reset'); return { ok: true };
      } catch (e) { return { ok: false, err: 'parse' }; }
    },
    reset() { ls.del(KEY); ls.del(BAK); store.state = defaults(); store.state.created = Date.now(); if (ORB.i18n) ORB.i18n.lang = 'fa'; store.saveNow(); bus.emit('store:reset'); }
  };

  ORB.store = store;
  if (typeof module !== 'undefined' && module.exports) module.exports = store;
})(typeof window !== 'undefined' ? window : globalThis);
