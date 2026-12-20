global.ORB = {};
const R_ = require('path').join(__dirname,'..','..','www','js');
const U = require(R_+'/core/util.js');
require(R_+'/core/rng.js');
require(R_+'/core/bus.js');
require(R_+'/core/i18n.js');
const store = require(R_+'/core/store.js');
const cal = require(R_+'/core/calendar.js');
const assert = require('assert');
// jalali: 2026-12-07 => 1405/09/16
let j = U.toJalali(2026,12,7); assert.deepStrictEqual([j.jy,j.jm,j.jd],[1405,9,16]);
j = U.toJalali(2026,3,21); assert.deepStrictEqual([j.jy,j.jm,j.jd],[1405,1,1]);
j = U.toJalali(2025,3,21); assert.deepStrictEqual([j.jy,j.jm,j.jd],[1404,1,1]);
j = U.toJalali(2024,3,20); assert.deepStrictEqual([j.jy,j.jm,j.jd],[1403,1,1]);
// day index/weekday: 2026-12-07 is Monday
const di = U.dayIndex(Date.UTC(2026,11,7,12));
assert.strictEqual(U.weekday(di), 1);
assert.strictEqual(U.dayKey(di), '2026-12-07');
// week index: Saturday starts week
const sat = di - 2; assert.strictEqual(U.weekday(sat), 6);
assert.strictEqual(U.weekIndex(sat), U.weekIndex(sat+6)); assert.strictEqual(U.weekIndex(sat-1)+1, U.weekIndex(sat));
// rng determinism
const R = ORB.rng.make('abc'); const a=[R.next(),R.next(),R.next()]; const R2=ORB.rng.make('abc'); assert.deepStrictEqual(a,[R2.next(),R2.next(),R2.next()]);
// i18n
ORB.i18n.add({hello:['سلام {n}','Hello {n}']}); assert.strictEqual(ORB.i18n.t('hello',{n:3}),'سلام 3'); ORB.i18n.lang='en'; assert.strictEqual(ORB.i18n.t('hello',{n:3}),'Hello 3'); ORB.i18n.lang='fa';
assert.strictEqual(ORB.i18n.n(1234567),'۱٬۲۳۴٬۵۶۷');
// store export/import
store.load(); store.state.wallet.stardust = 777; store.state.profile.name='علی';
const code = store.exportCode(); assert(code.startsWith('ORB1.'));
store.state.wallet.stardust = 1; const r = store.importCode(code); assert(r.ok); assert.strictEqual(store.state.wallet.stardust,777); assert.strictEqual(store.state.profile.name,'علی');
assert.strictEqual(store.importCode(code.slice(0,-3)+'abc').ok,false);
assert.strictEqual(store.importCode('garbage').ok,false);
// calendar rollback guard
store.state.clock.max = 0; cal.setFake(Date.UTC(2026,11,7,12)); const n1 = cal.now();
cal.setFake(Date.UTC(2026,11,6,12)); assert.strictEqual(cal.now(), n1); assert(cal.rolledBack);
cal.setFake(Date.UTC(2026,10,20,12)); assert.strictEqual(cal.now(), Date.UTC(2026,10,20,12)); // far rollback accepted as correction
cal.setFake(Date.UTC(2026,11,7,12)); console.log('event today:', cal.event(U.dayIndex(Date.UTC(2026,11,7,12))).fa);
// save/load roundtrip via mem fallback
store.state.wallet.crystals = 9; store.saveNow(); store.load(); assert.strictEqual(store.state.wallet.crystals, 9);
console.log('core tests OK');
