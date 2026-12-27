/* عدّاد الزيارات (abacus.jasoncameron.dev) — موقع التراسينة.
   العدّ بيشتغل على كل صفحة: ضربة واحدة لكل جلسة متصفح على المفتاحين visits و dYYYYMMDD بتوقيت القاهرة.
   العرض على الصفحة الرئيسية بس، تحت عنوان الموقع. لو الخدمة مش متاحة مفيش رقم بيتعرض.
   مصدر الأرقام: abacus.jasoncameron.dev، مفيش غيره. */
(function () {
  "use strict";
  var API = "https://abacus.jasoncameron.dev/";
  var NS = "tarasina";
  var FLAG = "ts_visit_done";
  var CACHE = "ts_visit_v1";

  var path = location.pathname.replace(/index\.html$/, "");
  var isHome = /^\/(en|fr|de)?\/?$/.test(path);
  var lang = /^\/en(\/|$)/.test(path) ? "en" : /^\/fr(\/|$)/.test(path) ? "fr" : /^\/de(\/|$)/.test(path) ? "de" : "ar";
  var T = {
    ar: { today: "زارنا اليوم", total: "إجمالي الزيارات", aria: "عداد زيارات الموقع" },
    en: { today: "Visited today", total: "Total visits", aria: "Site visit counter" },
    fr: { today: "Visites aujourd'hui", total: "Total des visites", aria: "Compteur de visites du site" },
    de: { today: "Besuche heute", total: "Besuche insgesamt", aria: "Besucherzähler der Website" }
  }[lang];
  var AR = lang === "ar";
  var DIGITS = "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669";

  function fmt(n) {
    if (n == null) return null;
    var s = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, AR ? "\u066c" : ",");
    if (AR) s = s.replace(/[0-9]/g, function (d) { return DIGITS.charAt(+d); });
    return s;
  }
  function dayKey() {
    try {
      var s = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
      return "d" + s.replace(/-/g, "");
    } catch (e) {
      return "d" + new Date().toISOString().slice(0, 10).replace(/-/g, "");
    }
  }
  function req(kind, k) {
    return fetch(API + kind + "/" + NS + "/" + k, { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .catch(function () { return null; });
  }
  function num(res) { return res && res.value != null ? res.value : null; }

  function style() {
    if (document.getElementById("ts-visits-css")) return;
    var s = document.createElement("style");
    s.id = "ts-visits-css";
    s.textContent =
      ".ts-visits{display:block;margin-top:8px;font-size:15px;line-height:1.75;font-weight:500;opacity:.78}" +
      ".ts-visits .ts-v-row{display:block}" +
      ".ts-visits .ts-v-today{font-size:16px}" +
      ".ts-visits .ts-v-total{font-size:13.5px}" +
      ".ts-visits b{font-weight:700;font-variant-numeric:tabular-nums}";
    document.head.appendChild(s);
  }
  function mount() {
    var host = document.querySelector(".site-fact") || document.querySelector(".site-title");
    if (!host) return null;
    var box = document.getElementById("ts-visits");
    if (!box) {
      box = document.createElement("span");
      box.id = "ts-visits";
      box.className = "ts-visits";
      box.setAttribute("role", "status");
      box.setAttribute("aria-label", T.aria);
      box.innerHTML =
        '<span class="ts-v-row ts-v-today">' + T.today + ': <b data-k="today">\u2014</b></span>' +
        '<span class="ts-v-row ts-v-total">' + T.total + ': <b data-k="total">\u2014</b></span>';
      host.appendChild(box);
      style();
    }
    return box;
  }
  function put(box, k, v) {
    var el = box.querySelector('[data-k="' + k + '"]');
    var t = fmt(v);
    if (el && t != null) el.textContent = t;
  }
  function show(v) {
    if (!v || (v.total == null && v.today == null)) return;
    var box = mount();
    if (!box) return;
    if (v.today != null) put(box, "today", v.today);
    if (v.total != null) put(box, "total", v.total);
  }
  function cache(v) {
    try { if (v && (v.total != null || v.today != null)) sessionStorage.setItem(CACHE, JSON.stringify(v)); } catch (e) {}
  }
  function readCache() {
    try { return JSON.parse(sessionStorage.getItem(CACHE) || "null"); } catch (e) { return null; }
  }

  var counted = false;
  try { counted = sessionStorage.getItem(FLAG) === "1"; } catch (e) {}

  if (!counted) {
    Promise.all([req("hit", "visits"), req("hit", dayKey())]).then(function (res) {
      var v = { total: num(res[0]), today: num(res[1]) };
      try { sessionStorage.setItem(FLAG, "1"); } catch (e) {}
      cache(v);
      if (isHome) show(v);
    });
    return;
  }

  if (!isHome) return;

  var c = readCache();
  if (c) { show(c); return; }
  Promise.all([req("get", "visits"), req("get", dayKey())]).then(function (res) {
    var v = { total: num(res[0]), today: num(res[1]) };
    cache(v);
    show(v);
  });
})();
