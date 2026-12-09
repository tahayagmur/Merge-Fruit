/*!
 * TamgaStudio ortak ödeme dosyası — bütün ürün sayfaları bunu kullanır.
 * Ödeme sağlayıcısı: Creem (satıcı kaydı / Merchant of Record).
 * Satın al düğmesi müşteriyi ödeme sunucusuna gönderir; sunucu Creem ödeme sayfasını açar
 * (dil ve kampanya kaynağı satışa yazılır, lisans ödeme sonrası e-postayla gider).
 *
 * Açıp kapatmak için YALNIZCA aşağıdaki AYAR bloğunu düzenle.
 *
 * Ürün sayfasında kullanım:
 *   <script src="/assets/odeme.js"></script>
 *   if (TamgaOdeme.aktif) TamgaOdeme.ac({ sku:'tamgascan-single', urun:'tamgascan', plan:'single', dil:'tr' });
 *   else  ... e-posta ile talep ...
 */
(function () {
  'use strict';

  /* ======================= AYAR ======================= */
  var AYAR = {
    aktif: false,          // true = herkes için açık. false iken yalnızca ?odeme=test ile açılan oturumda çalışır
    sunucu: 'https://tamga-odeme.ceo-c7e.workers.dev'
  };
  /* ==================================================== */

  /* ---- deneme: ?odeme=test bu oturumda satın almayı açar, ?odeme=kapat kapatır ---- */
  var testModu = false;
  try {
    var t = new URLSearchParams(location.search).get('odeme');
    if (t === 'test') sessionStorage.setItem('ts_odeme_test', '1');
    if (t === 'kapat') sessionStorage.removeItem('ts_odeme_test');
    testModu = sessionStorage.getItem('ts_odeme_test') === '1';
  } catch (e) {}

  /* ---- kampanya kaynağı (UTM): ilk ve son tıklama, bütün ürünlerde ortak ---- */
  var KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var utm = (function () {
    var q = new URLSearchParams(location.search), now = {}, first = null, last = null;
    KEYS.forEach(function (k) { if (q.get(k)) now[k] = q.get(k); });
    var has = Object.keys(now).length > 0;
    try {
      first = JSON.parse(localStorage.getItem('ts_utm_first') || 'null');
      last = JSON.parse(localStorage.getItem('ts_utm_last') || 'null');
      if (has) { if (!first) localStorage.setItem('ts_utm_first', JSON.stringify(now)); localStorage.setItem('ts_utm_last', JSON.stringify(now)); }
    } catch (e) {}
    return { first: first || now, last: has ? now : (last || {}) };
  })();

  function track(name, props) {
    var d = Object.assign({}, props || {}, utm.last);
    try { if (window.plausible) window.plausible(name, { props: d }); } catch (e) {}
    try { if (window.gtag) window.gtag('event', name, d); } catch (e) {}
  }

  /** Ödeme sayfasına gider. Kapalıysa veya paket kodu yoksa false döner (sayfa e-posta talebine düşer). */
  function ac(o) {
    if (!api.aktif || !o || !o.sku) return Promise.resolve(false);
    track('checkout_open', { product: o.urun, plan: o.plan });
    var q = new URLSearchParams({ p: o.sku, lang: o.dil === 'tr' ? 'tr' : 'en' });
    Object.keys(utm.last).forEach(function (k) { q.set(k, String(utm.last[k]).slice(0, 80)); });
    location.href = AYAR.sunucu + '/checkout?' + q.toString();
    return Promise.resolve(true);
  }

  var api = {
    get aktif() { return !!((AYAR.aktif || testModu) && AYAR.sunucu); },
    testModu: testModu,
    saglayici: 'creem',
    utm: utm,
    track: track,
    ac: ac
  };
  window.TamgaOdeme = api;
})();
