"""ذخیره‌ی غنی برای تست‌های مرورگر"""
SEED = """
(function(){
  var S = ORB.store.state;
  S.flags.intro = true; S.flags.tutorial = true; S.news = 0;
  for (var w = 1; w <= 2; w++) for (var i = 1; i <= (w === 1 ? 16 : 8); i++) { S.camp.m[ORB.rules.mkey(w, i)] = { s: 3, n: 2, l: 4, d: 1 }; }
  S.wallet.stardust = 4200; S.wallet.crystals = 60; S.xp = 4200; S.life.stardust = 9000;
  S.profile.name = 'مهسا';
  ['p_sun','p_gold','p_aurora'].forEach(function(k){ if (S.owned.skin.indexOf(k) < 0) S.owned.skin.push(k); });
  var al = ORB.album; try { al.openPack('rich'); al.openPack('basic'); al.openPack('basic'); } catch (e) {}
  ORB.store.touch();
})()
"""
