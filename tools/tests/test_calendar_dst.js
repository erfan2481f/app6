/* تستِ تقویمِ محلی در منطقه‌های زمانیِ دارای ساعتِ تابستانی (یافته‌ی بازبینی: شمارشِ معکوسِ پایانِ هفته در روزهای ۲۳/۲۵ساعته ۱ساعت اشتباه بود)
   معیار: «پس از گذشتنِ دقیقاً secToWeekEnd ثانیه شاخصِ هفته یک واحد بالا می‌رود، و یک ثانیه زودتر هنوز نرفته است»؛ همین برای secToMidnight و dayIndex. */
global.ORB = {};
const path = require('path'), assert = require('assert'), R_ = path.join(__dirname, '..', '..', 'www', 'js');
const U = require(path.join(R_, 'core/util.js'));
const cal = require(path.join(R_, 'core/calendar.js'));     // بدونِ store: cal.now() همان زمانِ جعلیِ تست است

const ZONES = ['Asia/Tehran', 'UTC', 'America/New_York', 'Europe/London', 'Africa/Cairo', 'Asia/Beirut', 'America/Havana', 'Australia/Lord_Howe', 'Pacific/Auckland'];
const offs = {};
let checks = 0;
for (const tz of ZONES) {
  process.env.TZ = tz;
  offs[tz] = [new Date(2026, 0, 1).getTimezoneOffset(), new Date(2026, 6, 1).getTimezoneOffset()].join('/');
  let prevDi = null;
  for (let t = new Date(2025, 11, 20); t < new Date(2027, 0, 10); t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)) {
    const midnight = t.getTime();
    const di = U.dayIndex(midnight);
    assert(prevDi == null || di === prevDi + 1, tz + ' dayIndex پیوسته نیست ' + t.toString()); prevDi = di;
    assert.strictEqual(U.dayIndex(midnight - 1), di - 1, tz + ' مرزِ نیمه‌شب ' + t.toString());
    for (const hh of [0, 1, 2, 3, 12, 23]) {
      const x = new Date(t.getFullYear(), t.getMonth(), t.getDate(), hh, 15).getTime();
      if (new Date(x).getDate() !== t.getDate()) continue;                    // ساعتِ ناموجود در روزِ جهشِ جلو
      cal.setFake(x);
      const d0 = cal.day(), w0 = cal.week(), sm = cal.secToMidnight(), sw = cal.secToWeekEnd();
      assert(sm > 0 && sm <= 25 * 3600, tz + ' secToMidnight بیرون از بازه ' + sm);
      assert(sw >= sm && sw <= 7 * 25 * 3600, tz + ' secToWeekEnd بیرون از بازه ' + sw);
      cal.setFake(x + sm * 1000); assert.strictEqual(cal.day(), d0 + 1, tz + ' نیمه‌شب ' + t.toDateString() + ' ساعت ' + hh);
      cal.setFake(x + sm * 1000 - 1000); assert.strictEqual(cal.day(), d0, tz + ' یک ثانیه پیش از نیمه‌شب ' + t.toDateString());
      cal.setFake(x + sw * 1000); assert.strictEqual(cal.week(), w0 + 1, tz + ' پایانِ هفته ' + t.toDateString() + ' ساعت ' + hh + ' sw=' + sw);
      cal.setFake(x + sw * 1000 - 1000); assert.strictEqual(cal.week(), w0, tz + ' یک ثانیه پیش از پایانِ هفته ' + t.toDateString() + ' ساعت ' + hh);
      checks += 4;
    }
  }
}
/* سلامتِ خودِ آزمون: منطقه‌ها واقعاً عوض شده‌اند (ساعتِ تابستانی در نیویورک و لندن هست، در تهران و UTC نیست) */
assert.notStrictEqual(offs['America/New_York'].split('/')[0], offs['America/New_York'].split('/')[1], 'TZ اعمال نشد: ' + JSON.stringify(offs));
assert.notStrictEqual(offs['Europe/London'].split('/')[0], offs['Europe/London'].split('/')[1]);
assert.strictEqual(offs['UTC'], '0/0');
assert.strictEqual(offs['Asia/Tehran'], '-210/-210');
console.log('calendar DST tests OK (' + checks + ' checks, ' + ZONES.length + ' zones)');
