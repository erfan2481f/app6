/* اوربیگامی — settingsui.js : تنظیمات (صدا، زبان، دسترس‌پذیری، بازی)، کد خروجی/ورودی، بازنشانی */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util, ui = ORB.ui, I = ORB.i18n, A = ORB.audio, h = ui.h;

  I.add({
    'st.title': ['تنظیمات', 'Settings'], 'st.sound': ['صدا و لرزش', 'Sound & haptics'], 'st.sfx': ['افکت‌ها', 'Effects'], 'st.music': ['موسیقی', 'Music'], 'st.vib': ['لرزش', 'Vibration'],
    'st.lang': ['زبان', 'Language'], 'st.access': ['نمایش و دسترس‌پذیری', 'Display & accessibility'], 'st.rm': ['کاهش حرکت', 'Reduce motion'], 'st.rmd': ['انیمیشن‌ها و لرزش صفحه کمتر می‌شود.', 'Fewer animations and screen shake.'],
    'st.cb': ['رنگ‌های سازگار با کوررنگی', 'Colorblind-friendly colors'], 'st.size': ['اندازه‌ی نوشته', 'Text size'], 'st.lefty': ['حالتِ چپ‌دست', 'Left-handed layout'], 'st.leftyd': ['جای دکمه‌های بازی عوض می‌شود.', 'Swaps the in-game controls.'],
    'st.play': ['بازی', 'Gameplay'], 'st.rel': ['پرتاب با رها کردنِ انگشت', 'Launch on release'], 'st.reld': ['به‌جای دکمه‌ی پرتاب، با رها کردن کمانه پرتاب می‌شود.', 'Release the sling to launch, no button needed.'],
    'st.q': ['کیفیتِ تصویر', 'Graphics quality'], 'st.qd': ['«خودکار» اگر گوشی کند باشد خودش دقتِ بوم را کم می‌کند تا بازی روان بماند. «کم» باتری را هم کمتر مصرف می‌کند.', 'Auto lowers canvas resolution by itself if your phone is slow so the game stays smooth. Low also saves battery.'],
    'st.qa': ['خودکار', 'Auto'], 'st.qh': ['بالا', 'High'], 'st.qm': ['متوسط', 'Medium'], 'st.ql': ['کم', 'Low'],
    'st.data': ['داده‌ها', 'Data'], 'st.export': ['کدِ پشتیبان', 'Backup code'], 'st.exportd': ['کدِ پیشرفتت را بگیر تا روی دستگاه دیگر وارد کنی.', 'Get a code of your progress to restore elsewhere.'], 'st.import': ['وارد کردن کد', 'Import a code'],
    'st.reset': ['پاک‌کردنِ همه‌چیز', 'Erase everything'], 'st.resetd': ['همه‌ی پیشرفت از نو شروع می‌شود.', 'All progress starts over.'], 'st.ver': ['اوربیگامی نسخه‌ی ۱٫۰ · کاملاً آفلاین', 'Orbigami v1.0 · fully offline'],
    'st.copy': ['رونوشت کد', 'Copy code'], 'st.share': ['اشتراک‌گذاری', 'Share'], 'st.paste': ['کد را اینجا بچسبان', 'Paste your code here'], 'st.go': ['وارد کن', 'Import'], 'st.codeHint': ['این کد همه‌ی پیشرفتت را دارد؛ جایی امن نگهش دار.', 'This code holds all your progress — keep it safe.'],
    'st.impq': ['پیشرفتِ فعلی با این کد جایگزین شود؟', 'Replace your current progress with this code?'], 'st.impb': ['این کار برگشت‌پذیر نیست.', 'This cannot be undone.'], 'st.impOk': ['پیشرفت بازیابی شد ✔', 'Progress restored ✔'],
    'st.errFormat': ['کد درست نیست؛ کامل کپی شده؟', 'The code looks wrong — was it copied fully?'], 'st.errSum': ['کد آسیب دیده؛ یک حرف جا افتاده یا عوض شده.', 'The code is damaged — a character is missing or changed.'], 'st.errParse': ['خواندنِ کد ممکن نشد.', 'The code could not be read.'],
    'st.rq1': ['همه‌چیز پاک شود؟', 'Erase everything?'], 'st.rb1': ['ستاره‌ها، آلبوم، کارگاه و پوسته‌ها همه حذف می‌شوند.', 'Stars, album, workshop and skins are all removed.'], 'st.rq2': ['واقعاً مطمئنی؟', 'Really sure?'], 'st.rb2': ['آخرین فرصت: بعد از این بازگشتی نیست.', 'Last chance: there is no way back.'], 'st.rdone': ['از نو شروع شد.', 'Fresh start.'],
    'st.privacy': ['همه‌چیز روی همین دستگاه می‌ماند؛ اینترنت، حساب کاربری یا ردیابی‌ای در کار نیست.', 'Everything stays on this device — no internet, accounts or tracking.']
  });

  function row(label, ctrl, desc) { if (ctrl && ctrl.classList && ctrl.classList.contains('switch')) ctrl.setAttribute('aria-label', label); return h('div', { class: 'setrow' }, h('div', { class: 'grow' }, h('b', {}, label), desc ? h('div', { class: 'sub' }, desc) : null), ctrl); }
  function slider(key, label) {
    const st = ORB.store.state.settings;
    return h('div', { class: 'setrow col', style: { alignItems: 'stretch', gap: '0' } }, h('b', {}, label), h('input', { type: 'range', class: 'slider', id: 'st-' + key, min: 0, max: 100, value: Math.round(st[key] * 100), 'aria-label': label,
      on: { input: e => { st[key] = +e.target.value / 100; A.setVolumes(); ORB.store.touch(); }, change: () => { if (key === 'sfx') A.sfx('coin'); else A.bell(A.deg(7, 1), .15); } } }));
  }
  function copyText(txt, ta) {
    let ok = false;
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).catch(() => {}); ok = true; } } catch (e) { /* ignore */ }
    if (!ok && ta) { try { ta.focus(); ta.select(); ok = document.execCommand('copy'); } catch (e) { ok = false; } }
    return ok;
  }

  /* ---------- کدِ پشتیبان ---------- */
  function showExport() {
    const code = ORB.store.exportCode();
    const ta = h('textarea', { class: 'field', id: 'ex-code', readonly: true, rows: 5 }, code);
    ta.value = code; ta.addEventListener('focus', () => ta.select());
    let modal;
    modal = ui.modal({ el: h('div', {}, h('div', { class: 'h2' }, '💾 ' + I.t('st.export')), h('div', { class: 'sub', style: { margin: '4px 0 8px' } }, I.t('st.codeHint')), ta,
      h('div', { class: 'actions' }, h('button', { class: 'btn btn-teal', id: 'ex-copy', on: { click: () => { const ok = copyText(code, ta); A.sfx(ok ? 'claim' : 'error'); ui.toast(ok ? I.t('c.copied') : I.t('st.errParse'), { icon: ok ? '📋' : '⚠️', kind: ok ? 'good' : 'bad' }); } } }, '📋 ' + I.t('st.copy')),
        ORB.share ? h('button', { class: 'btn btn-sky', id: 'ex-share', on: { click: () => ORB.share.text(code, I.t('st.export')) } }, '📤 ' + I.t('st.share')) : null)) });
  }
  function showImport(after) {
    const ta = h('textarea', { class: 'field', id: 'im-code', rows: 5, placeholder: I.t('st.paste'), spellcheck: 'false' }); let modal;
    const msg = h('div', { class: 'sub', id: 'im-msg', style: { minHeight: '1.4em', color: 'var(--terra2)', fontWeight: 800 } });
    modal = ui.modal({ el: h('div', {}, h('div', { class: 'h2' }, '📥 ' + I.t('st.import')), h('div', { class: 'sub', style: { margin: '4px 0 8px' } }, I.t('st.paste')), ta, msg,
      h('div', { class: 'actions' }, h('button', { class: 'btn btn-teal', id: 'im-go', on: { click: () => {
        const txt = ta.value.trim(); if (!txt) { msg.textContent = I.t('st.errFormat'); A.sfx('error'); return; }
        ui.confirm({ title: I.t('st.impq'), body: I.t('st.impb'), danger: true, ok: I.t('st.go') }).then(ok => {
          if (!ok) return; const r = ORB.store.importCode(txt);
          if (!r.ok) { msg.textContent = r.err === 'checksum' ? I.t('st.errSum') : r.err === 'format' ? I.t('st.errFormat') : I.t('st.errParse'); A.sfx('error'); U.vib('fail'); return; }
          modal.close(true); ui.applySettings(); ui.buildNav(); A.setVolumes(); A.sfx('unlock'); ui.toast(I.t('st.impOk'), { icon: '💾', kind: 'good' }); if (ORB.quests) ORB.quests.refresh(); ui.go('home');
        });
      } } }, I.t('st.go')))) });
    void after;
  }
  function doReset() {
    ui.confirm({ title: I.t('st.rq1'), body: I.t('st.rb1'), danger: true, ok: I.t('c.reset') }).then(a => {
      if (!a) return;
      ui.confirm({ title: I.t('st.rq2'), body: I.t('st.rb2'), danger: true, ok: I.t('st.reset') }).then(b => {
        if (!b) return; ORB.store.reset(); ui.applySettings(); ui.buildNav(); A.setVolumes(); if (ORB.quests) ORB.quests.refresh(); ui.toast(I.t('st.rdone'), { icon: '🌱' }); ui.go('splash');
      });
    });
  }

  /* ---------- صفحه ---------- */
  function build() {
    const st = ORB.store.state.settings, el = h('div', {}), body = h('div', { class: 'scroll', id: 'st-scroll' });
    el.append(ui.topbar(I.t('st.title')), body);
    const sec = (title, kids) => h('div', { class: 'card setcard2 stitch' }, h('div', { class: 'h2', style: { marginBottom: '4px' } }, title), kids);
    body.appendChild(sec('🔊 ' + I.t('st.sound'), [slider('sfx', I.t('st.sfx')), slider('music', I.t('st.music')), row(I.t('st.vib'), ui.switchEl(st.vibrate, v => { st.vibrate = v; ORB.store.touch(); if (v) U.vib('ok'); }))]));
    body.appendChild(h('div', { class: 'mt14' }, sec('🌐 ' + I.t('st.lang'), ui.seg([{ v: 'fa', t: 'فارسی' }, { v: 'en', t: 'English' }], st.lang, v => {
      if (v === st.lang) return; st.lang = v; I.lang = v; ORB.store.touch(); ui.buildNav(); ui.go('settings', {}, { replace: true }); })) ));
    body.appendChild(h('div', { class: 'mt14' }, sec('👁️ ' + I.t('st.access'), [
      row(I.t('st.rm'), ui.switchEl(st.reduceMotion, v => { st.reduceMotion = v; ui.applySettings(); ORB.store.touch(); }), I.t('st.rmd')),
      row(I.t('st.cb'), ui.switchEl(st.colorblind, v => { st.colorblind = v; ui.applySettings(); ORB.store.touch(); })),
      h('div', { class: 'setrow col', style: { alignItems: 'stretch' } }, h('b', {}, I.t('st.size')), ui.seg([{ v: .9, t: 'A−' }, { v: 1, t: 'A' }, { v: 1.15, t: 'A+' }, { v: 1.3, t: 'A++' }], st.textScale, v => { st.textScale = v; ui.applySettings(); ORB.store.touch(); })),
      row(I.t('st.lefty'), ui.switchEl(st.lefty, v => { st.lefty = v; ui.applySettings(); ORB.store.touch(); }), I.t('st.leftyd'))])));
    body.appendChild(h('div', { class: 'mt14' }, sec('🎮 ' + I.t('st.play'), [row(I.t('st.rel'), ui.switchEl(st.releaseLaunch, v => { st.releaseLaunch = v; ORB.store.touch(); }), I.t('st.reld')),
      h('div', { class: 'setrow col', style: { alignItems: 'stretch' }, id: 'st-quality' }, h('b', {}, I.t('st.q')), h('div', { class: 'sub' }, I.t('st.qd')),
        ui.seg([{ v: 'auto', t: I.t('st.qa') }, { v: 'high', t: I.t('st.qh') }, { v: 'mid', t: I.t('st.qm') }, { v: 'low', t: I.t('st.ql') }], st.quality, v => { st.quality = v; ui.applySettings(); ORB.store.touch(); }))])));
    body.appendChild(h('div', { class: 'mt14' }, sec('💾 ' + I.t('st.data'), [
      h('div', { class: 'setrow' }, h('div', { class: 'grow' }, h('b', {}, I.t('st.export')), h('div', { class: 'sub' }, I.t('st.exportd'))), h('button', { class: 'btn btn-sm btn-sky', id: 'st-export', on: { click: showExport } }, '💾')),
      h('div', { class: 'setrow' }, h('div', { class: 'grow' }, h('b', {}, I.t('st.import'))), h('button', { class: 'btn btn-sm btn-sky', id: 'st-import', on: { click: () => showImport() } }, '📥')),
      h('div', { class: 'setrow' }, h('div', { class: 'grow' }, h('b', {}, I.t('st.reset')), h('div', { class: 'sub' }, I.t('st.resetd'))), h('button', { class: 'btn btn-sm btn-terra', id: 'st-reset', on: { click: doReset } }, '🗑️'))])));
    body.appendChild(h('div', { class: 'sub center mt14' }, '🔒 ' + I.t('st.privacy')));
    body.appendChild(h('div', { class: 'sub center mt8' }, I.t('st.ver')));
    return el;
  }
  ui.register('settings', { build });
  ORB.settingsUI = { showExport, showImport, doReset };
})(typeof window !== 'undefined' ? window : globalThis);
