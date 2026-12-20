/* اوربیگامی — تستِ سلامتِ اقتصاد: قواعدِ ضدِ گرایند + ریل‌های شبیه‌سازیِ ۹۰ روزه (tools/tests/sim_economy.js).
   اگر کسی جایزه/قیمت را عوض کند و پیشرفت بیش‌ازحد تند یا کند شود، اینجا شکست می‌خورد. بالانس: docs/ECONOMY.md */
const assert = require('assert');
const sim = require('./sim_economy.js');
const RL = ORB.rules, st = ORB.store;
const by = id => sim.PERSONAS.filter(p => p.id === id)[0];

/* ---------- ۱) سقفِ نرمِ روزانه‌ی بی‌پایان ---------- */
(function () {
  st.reset(); ORB.cal.setFake(new Date(2026, 11, 12, 9).getTime());
  assert.strictEqual(RL.endlessCapLeft(), RL.ENDLESS_CAP, 'تازه: سقف پُر');
  const a = RL.endlessPay(100); assert.strictEqual(a, 100);
  const b = RL.endlessPay(100); assert.strictEqual(b, 50 + Math.round(50 * .1), 'عبور از سقف: بخشِ اضافه ۱۰٪');
  const c = RL.endlessPay(100); assert.strictEqual(c, 10, 'بعد از سقف فقط ۱۰٪');
  assert.strictEqual(RL.endlessCapLeft(), 0);
  ORB.cal.setFake(new Date(2026, 11, 13, 9).getTime());
  assert.strictEqual(RL.endlessCapLeft(), RL.ENDLESS_CAP, 'روزِ بعد دفتر صفر می‌شود');
  console.log('  endless cap ok');
})();

/* ---------- ۲) 💎ِ پله‌های بی‌پایان فقط یک‌بار ---------- */
(function () {
  st.reset(); ORB.cal.setFake(new Date(2026, 11, 12, 9).getTime());
  const r1 = RL.endlessEnd(12); assert.strictEqual(r1.c, 1, 'پله‌ی ۱۰');
  const r2 = RL.endlessEnd(12); assert.strictEqual(r2.c, 0, 'همان پله دوباره 💎 نمی‌دهد');
  const r3 = RL.endlessEnd(35); assert.strictEqual(r3.c, 1 + 2, 'پله‌های ۲۰ و ۳۰');
  const total = RL.ENDLESS_MILESTONES.reduce((a, m) => a + m[1], 0); assert.ok(total <= 40, 'مجموعِ عمرِ 💎 بی‌پایان محدود است: ' + total);
  console.log('  endless milestones ok (lifetime 💎 ' + total + ')');
})();

/* ---------- ۳) نرخِ تکرارِ مأموریت ---------- */
(function () {
  st.reset(); ORB.cal.setFake(new Date(2026, 11, 12, 9).getTime());
  for (let i = 0; i < RL.REPEAT_FULL; i++) assert.strictEqual(RL.repeatRate(true), .35, 'تکرار ' + (i + 1));
  assert.strictEqual(RL.repeatRate(true), .08, 'بعد از سقفِ روزانه ۸٪');
  ORB.cal.setFake(new Date(2026, 11, 13, 9).getTime());
  assert.strictEqual(RL.repeatRate(false), .35, 'روزِ بعد دوباره کامل');
  console.log('  repeat rate ok');
})();

/* ---------- ۴) ریل‌های شبیه‌سازی ---------- */
const DAYS = 90, res = {};
sim.PERSONAS.forEach(p => { res[p.id] = sim.simulate(p, DAYS, 1); });
const R = id => res[id], F = id => res[id].final;
const between = (v, lo, hi, what) => assert.ok(v != null && v >= lo && v <= hi, what + ': ' + v + ' ∉ [' + lo + ',' + hi + ']');

/* تعیین‌پذیری */
{ const again = sim.simulate(by('regular'), 20, 1); assert.deepStrictEqual(again.rows[19].earnedS, res.regular.rows[19].earnedS, 'شبیه‌سازی تعیین‌پذیر است'); }

/* گاه‌به‌گاه */
between(R('casual').firstDay.camp, 8, 30, 'پایانِ کمپین (گاه‌به‌گاه)');
assert.ok(R('casual').firstDay.work == null || R('casual').firstDay.work >= 40, 'کارگاه برای گاه‌به‌گاه زودتر از روز ۴۰ تمام نمی‌شود');
between(R('casual').rows[29].earnedS, 8000, 32000, '✨ درآمدِ ۳۰ روزِ گاه‌به‌گاه');
/* منظم */
between(R('regular').firstDay.camp, 2, 10, 'پایانِ کمپین (منظم)');
between(R('regular').firstDay.work, 10, 45, 'پایانِ کارگاه (منظم)');
between(R('regular').firstDay.album, 10, 70, 'تکمیلِ آلبوم (منظم)');
between(R('regular').firstDay.stars240, 10, 60, 'همه‌ی ★ها (منظم)');
between(F('regular').earnedS, 30000, 110000, '✨ درآمدِ ۹۰ روزِ منظم');
between(F('regular').earnedC, 150, 460, '💎 درآمدِ ۹۰ روزِ منظم');
/* پرانگیزه */
between(R('core').firstDay.camp, 1, 5, 'پایانِ کمپین (پرانگیزه)');
between(R('core').firstDay.work, 4, 30, 'پایانِ کارگاه (پرانگیزه)');
between(F('core').earnedS, 40000, 150000, '✨ درآمدِ ۹۰ روزِ پرانگیزه');
const coreSrc = R('core').src.s, coreTot = Object.keys(coreSrc).reduce((a, k) => a + coreSrc[k], 0);
assert.ok(coreSrc.endless / coreTot < .4, 'سهمِ بی‌پایان از درآمدِ ✨ زیر ۴۰٪ بماند: ' + Math.round(coreSrc.endless / coreTot * 100) + '٪');
/* ازدست‌رفته */
assert.ok(F('lapsed').earnedS < F('casual').earnedS, 'کم‌بازی = درآمدِ کمتر');
/* عمومی */
sim.PERSONAS.forEach(p => {
  const r = R(p.id);
  r.rows.forEach(x => { assert.ok(x.s >= 0 && x.c >= 0, p.id + ' موجودیِ منفی روز ' + x.day); });
  assert.ok(r.maxHoard <= 12, p.id + ': انباشتِ بی‌مصرفِ طولانی (' + r.maxHoard + ' روز)');
  assert.ok(F(p.id).spentS <= F(p.id).earnedS + 1 && F(p.id).spentC <= F(p.id).earnedC + 1, p.id + ': خرج بیش از درآمد');
});
console.log('test_economy: ok — ' + sim.PERSONAS.map(p => p.id + ' ✨' + F(p.id).earnedS + ' 💎' + F(p.id).earnedC).join(' · '));
