/* اوربیگامی — rng.js : تولید تصادفی با بذر (قطعی روی همه‌ی دستگاه‌ها) */
(function (G) {
  'use strict';
  const ORB = G.ORB = G.ORB || {};
  const U = ORB.util || require('./util.js');

  class RNG {
    constructor(seed) { this.s = (typeof seed === 'string' ? U.hash32(seed) : seed >>> 0) || 1; }
    next() {                       // mulberry32
      let t = (this.s += 0x6D2B79F5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    range(a, b) { return a + (b - a) * this.next(); }
    int(a, b) { return Math.floor(this.range(a, b + 1)); }       // بازه‌ی بسته
    chance(p) { return this.next() < p; }
    pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
    sign() { return this.next() < .5 ? -1 : 1; }
    shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    weighted(items, weights) {
      let tot = 0; for (let i = 0; i < weights.length; i++) tot += weights[i];
      let r = this.next() * tot;
      for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
      return items[items.length - 1];
    }
    normal() { let u = 0, v = 0; while (u === 0) u = this.next(); while (v === 0) v = this.next(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(U.TAU * v); }
    fork(label) { return new RNG(U.hash32(this.s + '|' + label)); }
  }

  ORB.rng = { RNG, make: seed => new RNG(seed), hash: U.hash32 };
  if (typeof module !== 'undefined' && module.exports) module.exports = ORB.rng;
})(typeof window !== 'undefined' ? window : globalThis);
