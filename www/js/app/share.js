/* اوربیگامی — share.js : کارتِ اشتراک‌گذاری روی بوم (PNG) + Capacitor Share/Filesystem با بازگشتِ امن (navigator.share یا نمایشِ تصویر) */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, ui = ORB.ui, I = ORB.i18n, A = ORB.audio, C = ORB.content, RL = ORB.rules, h = ui.h;
  const SH = {};
  const S = () => ORB.store.state;
  const W = 1080, H = 1350;

  I.add({
    'sh2.title': ['اوربیگامی', 'Orbigami'], 'sh2.tag': ['پرتابِ کاغذی میانِ گرانش', 'Paper probes through gravity'], 'sh2.mission': ['مأموریت {w}‑{i}', 'Mission {w}‑{i}'], 'sh2.daily': ['چالش روزانه', 'Daily challenge'], 'sh2.endless': ['بی‌پایان · موج {n}', 'Endless · wave {n}'],
    'sh2.l': ['{n} پرتاب', '{n} launches'], 'sh2.score': ['امتیاز {n}', 'Score {n}'], 'sh2.text': ['من در اوربیگامی {s} ستاره‌ی «{m}» را گرفتم! 🚀', 'I got {s} stars on “{m}” in Orbigami! 🚀'], 'sh2.ptext': ['پروفایلِ من در اوربیگامی 🚀', 'My Orbigami profile 🚀'],
    'sh2.preview': ['تصویر را نگه دار تا ذخیره کنی، یا کد/متن را رونوشت کن.', 'Press and hold the image to save it, or copy the text.'], 'sh2.copied': ['متن رونوشت شد', 'Text copied'], 'sh2.err': ['اشتراک‌گذاری ممکن نشد', 'Sharing failed'], 'sh2.atext': ['قطعه‌ای که با «جعبه‌ی موزیکالِ کیهانی» اوربیگامی ساختم 🎶', 'A piece I made with the Orbigami cosmic music box 🎶'], 'sh2.saved': ['فایل ذخیره شد', 'File saved'],
    'sh2.copy': ['رونوشتِ متن', 'Copy text'], 'sh2.sc': ['{a} ستاره · {b} مأموریت', '{a} stars · {b} missions'], 'sh2.cards': ['{n} کارت', '{n} cards'], 'sh2.ach': ['{n} دستاورد', '{n} achievements']
  });

  /* ---------- نقاشیِ کارت ---------- */
  function rr(c, x, y, w, hh, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + hh, r); c.arcTo(x + w, y + hh, x, y + hh, r); c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function background(c, seed) {
    const th = C.themeById(S().equip.theme), g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.arena.top); g.addColorStop(1, th.arena.bot); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const r = ORB.rng.make(seed || 'share'); c.fillStyle = th.bg.star;
    for (let i = 0; i < 90; i++) { c.globalAlpha = .15 + r.next() * .6; const x = r.next() * W, y = r.next() * H, s = .8 + r.next() * 2.6; c.beginPath(); c.arc(x, y, s, 0, U.TAU); c.fill(); }
    c.globalAlpha = 1; c.strokeStyle = th.arena.orbit; c.lineWidth = 3; c.setLineDash([14, 14]);
    [330, 520, 710].forEach(rad => { c.beginPath(); c.arc(W / 2, 560, rad, 0, U.TAU); c.stroke(); }); c.setLineDash([]);
    return th;
  }
  function planeShape(c, x, y, s, rot, sk) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    c.fillStyle = sk.c1; c.beginPath(); c.moveTo(60, 0); c.lineTo(-48, -34); c.lineTo(-14, 0); c.closePath(); c.fill();
    c.fillStyle = sk.c2; c.beginPath(); c.moveTo(60, 0); c.lineTo(-48, 34); c.lineTo(-14, 0); c.closePath(); c.fill();
    c.fillStyle = sk.c3; c.beginPath(); c.moveTo(60, 0); c.lineTo(-14, 0); c.lineTo(-34, 12); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(43,33,24,.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-48, -34); c.lineTo(-14, 0); c.lineTo(-48, 34); c.stroke(); c.restore();
  }
  function stitch(c, color) {
    c.save(); c.strokeStyle = color; c.lineWidth = 7; c.lineCap = 'round'; c.setLineDash([22, 18]); c.beginPath(); c.moveTo(150, 700); c.bezierCurveTo(300, 420, 540, 900, 700, 520); c.bezierCurveTo(780, 340, 860, 300, 930, 300); c.stroke(); c.restore();
  }
  function text(c, s, x, y, size, color, weight, align) {
    c.font = (weight || 800) + ' ' + size + 'px "Vazirmatn","Segoe UI",Tahoma,sans-serif'; c.fillStyle = color || '#f4e9d4'; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.direction = I.lang === 'fa' ? 'rtl' : 'ltr'; c.fillText(s, x, y);
  }
  function stars(c, n, x, y, size) {
    for (let i = 0; i < 3; i++) { const cx = x + (i - 1) * size * 1.25; c.fillStyle = i < n ? '#f2b33d' : 'rgba(244,233,212,.22)'; c.font = '900 ' + size + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'ltr'; c.fillText('★', cx, y + (i === 1 ? -10 : 0)); }
  }
  function frame(c, th) {
    c.save(); c.strokeStyle = 'rgba(244,233,212,.55)'; c.lineWidth = 6; c.setLineDash([26, 16]); rr(c, 34, 34, W - 68, H - 68, 44); c.stroke(); c.restore();
    text(c, I.t('sh2.title'), W / 2, 130, 92, '#f4e9d4', 900); text(c, I.t('sh2.tag'), W / 2, 205, 36, th.arena.ink, 600);
    text(c, I.t('sh2.title') + ' · ' + I.t('sh2.tag'), W / 2, H - 70, 28, 'rgba(244,233,212,.7)', 600);
  }

  /** kind: 'mission' | 'profile' */
  SH.render = function (kind, d) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const th = background(c, kind + (d && d.title)); frame(c, th);
    const sk = C.skinById(S().equip.skin), tr = C.trailById(S().equip.trail); stitch(c, tr.style === 'gold' ? '#f2b33d' : tr.style === 'ink' ? '#2b2118' : '#f4e9d4'); planeShape(c, 930, 300, 2.1, -0.35, sk);
    const nm = S().profile.name || '';
    if (kind === 'mission') {
      text(c, d.title, W / 2, 790, 64, th.arena.ink, 900); stars(c, d.stars, W / 2, 920, 150);
      text(c, d.sub, W / 2, 1040, 46, '#f4e9d4', 700); if (d.score != null) text(c, I.t('sh2.score', { n: I.n(d.score) }), W / 2, 1110, 52, '#f2b33d', 900);
      if (nm) text(c, nm, W / 2, 1210, 40, th.arena.ink, 700);
    } else {
      const av = C.avatarById(S().profile.avatar), rk = RL.rankNow();
      c.font = '230px "Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(av.ic, W / 2, 760);
      text(c, nm || I.t('c.player'), W / 2, 920, 70, '#f4e9d4', 900); text(c, I.t('pf.rank', { r: I.n(rk.r), t: I.L(RL.title(rk.r)) }), W / 2, 1000, 44, '#f2b33d', 800);
      text(c, I.t('sh2.sc', { a: I.n(RL.totalStars()), b: I.n(RL.totalCleared()) }), W / 2, 1090, 40, th.arena.ink, 700);
      text(c, I.t('sh2.cards', { n: I.n(ORB.album.unique()) }) + ' · ' + I.t('sh2.ach', { n: I.n(ORB.achievements.unlocked()) }), W / 2, 1150, 38, th.arena.ink, 700);
    }
    return cv;
  };

  /* ---------- ارسال ---------- */
  function b64(cv) { return cv.toDataURL('image/png').split(',')[1]; }
  function fallback(cv, txt, title) {
    const img = h('img', { src: cv.toDataURL('image/png'), alt: title || '', class: 'shareimg' });
    ui.modal({ el: h('div', {}, h('div', { class: 'h2 center' }, '📤 ' + I.t('r.share')), h('div', { style: { margin: '10px 0' } }, img), h('div', { class: 'sub center' }, I.t('sh2.preview')),
      h('div', { class: 'actions' }, h('button', { class: 'btn btn-teal', id: 'sh-copy', on: { click: () => { try { navigator.clipboard.writeText(txt); ui.toast(I.t('sh2.copied'), { icon: '📋' }); A.sfx('claim'); } catch (e) { ui.toast(I.t('sh2.err'), { kind: 'bad' }); } } } }, '📋 ' + I.t('sh2.copy')))) });
    ORB.store.stat('shares');
  }
  SH.send = async function (cv, txt, title) {
    const Cap = G.Capacitor, P = Cap && Cap.Plugins;
    try {
      if (P && P.Filesystem && P.Share) {
        const name = 'orbigami-' + Date.now() + '.png';
        await P.Filesystem.writeFile({ path: name, data: b64(cv), directory: 'CACHE' });
        const u = await P.Filesystem.getUri({ path: name, directory: 'CACHE' });
        await P.Share.share({ title: title || I.t('sh2.title'), text: txt, url: u.uri, dialogTitle: I.t('r.share') });
        ORB.store.stat('shares'); return true;
      }
    } catch (e) { if (e && /cancel/i.test(String(e.message || e))) return false; /* در غیر این صورت به روش بعدی می‌رویم */ }
    try {
      const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
      const f = blob && typeof File !== 'undefined' ? new File([blob], 'orbigami.png', { type: 'image/png' }) : null;
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: title || I.t('sh2.title'), text: txt }); ORB.store.stat('shares'); return true; }
      if (navigator.share) { await navigator.share({ title: title || I.t('sh2.title'), text: txt }); ORB.store.stat('shares'); return true; }
    } catch (e) { if (e && e.name === 'AbortError') return false; }
    fallback(cv, txt, title); return true;
  };
  /** فایلِ صوتی (WAV ضبط‌شده از جعبه‌ی موزیکال): اشتراکِ بومی ← اشتراکِ وب ← دانلودِ مستقیم */
  SH.audio = async function (u8, title) {
    const Cap = G.Capacitor, P = Cap && Cap.Plugins, name = 'orbigami-music-' + Date.now() + '.wav', txt = I.t('sh2.atext');
    try {
      if (P && P.Filesystem && P.Share) {
        await P.Filesystem.writeFile({ path: name, data: A.bytesToB64(u8), directory: 'CACHE' });
        const u = await P.Filesystem.getUri({ path: name, directory: 'CACHE' });
        await P.Share.share({ title: title || I.t('sh2.title'), text: txt, url: u.uri, dialogTitle: I.t('r.share') });
        ORB.store.stat('shares'); return true;
      }
    } catch (e) { if (e && /cancel/i.test(String(e.message || e))) return false; /* وگرنه روشِ بعدی */ }
    try {
      const f = typeof File !== 'undefined' ? new File([u8], name, { type: 'audio/wav' }) : null;
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: title || I.t('sh2.title'), text: txt }); ORB.store.stat('shares'); return true; }
    } catch (e) { if (e && e.name === 'AbortError') return false; }
    try {
      const url = URL.createObjectURL(new Blob([u8], { type: 'audio/wav' })), a = h('a', { href: url, download: name });
      document.body.appendChild(a); a.click(); setTimeout(() => { if (a.parentNode) a.parentNode.removeChild(a); URL.revokeObjectURL(url); }, 4000);
      ui.toast(I.t('sh2.saved'), { icon: '💾', kind: 'good' }); ORB.store.stat('shares'); return true;
    } catch (e) { ui.toast(I.t('sh2.err'), { kind: 'bad' }); return false; }
  };
  /** فقط متن (مثلاً کدِ پشتیبان) */
  SH.text = async function (txt, title) {
    const Cap = G.Capacitor, P = Cap && Cap.Plugins;
    try { if (P && P.Share) { await P.Share.share({ title: title || '', text: txt, dialogTitle: I.t('r.share') }); ORB.store.stat('shares'); return true; } } catch (e) { if (e && /cancel/i.test(String(e.message || e))) return false; }
    try { if (navigator.share) { await navigator.share({ title: title || '', text: txt }); ORB.store.stat('shares'); return true; } } catch (e) { if (e && e.name === 'AbortError') return false; }
    try { await navigator.clipboard.writeText(txt); ui.toast(I.t('sh2.copied'), { icon: '📋' }); return true; } catch (e) { ui.toast(I.t('sh2.err'), { kind: 'bad' }); return false; }
  };

  SH.mission = function (ps, out, info) {
    info = info || {}; ps.launches = info.launches != null ? info.launches : (ps.starLaunches || ps.launches || 0);
    let title, sub;
    if (ps.mode === 'camp') { title = I.t('sh2.mission', { w: I.n(ps.w), i: I.n(ps.i) }); sub = I.L(C.worlds[ps.w - 1]); }
    else if (ps.mode === 'daily') { title = I.t('sh2.daily'); sub = I.dateStr(ps.day != null ? ps.day : ORB.cal.day()); }
    else { title = I.t('sh2.endless', { n: I.n((ps.n || 0) + 1) }); sub = I.t('sh2.l', { n: I.n(ps.launches || 0) }); }
    if (ps.mode === 'camp') sub += ' · ' + I.t('sh2.l', { n: I.n(ps.launches || 0) });
    const cv = SH.render('mission', { title, sub, stars: out ? out.stars : 0, score: ps.mode === 'daily' && info.score != null ? info.score : null });
    A.sfx('ui_tap'); return SH.send(cv, I.t('sh2.text', { s: I.n(out ? out.stars : 0), m: title }), title);
  };
  SH.profile = function () { const cv = SH.render('profile', { title: 'profile' }); A.sfx('ui_tap'); return SH.send(cv, I.t('sh2.ptext'), I.t('sh2.title')); };

  ORB.share = SH;
})(typeof window !== 'undefined' ? window : globalThis);
