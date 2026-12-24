/* التراسينة — صفحة التطبيق: التثبيت، البحث، وحالة الأوفلاين. */
(function () {
  'use strict';

  var btn = document.querySelector('[data-install]');
  var state = document.querySelector('[data-install-state]');
  var iosBox = document.querySelector('[data-ios-help]');
  var swBox = document.querySelector('[data-sw-state]');
  var deferred = null;

  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true;
  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function say(text) { if (state) state.textContent = text; }

  if (standalone) {
    if (btn) btn.hidden = true;
    if (iosBox) iosBox.hidden = true;
    say('التطبيق متثبّت على الجهاز ده وبتستخدمه دلوقتي.');
  } else if (isIOS) {
    if (iosBox) iosBox.hidden = false;
    if (btn) btn.hidden = true;
    say('آيفون مش بيدّي زرار تثبيت. اتبع الخطوات اللي تحت.');
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    if (btn) btn.hidden = false;
    say('دوس على «ثبّت التطبيق» واختار تثبيت.');
  });

  window.addEventListener('appinstalled', function () {
    deferred = null;
    if (btn) btn.hidden = true;
    say('تم التثبيت. هتلاقي أيقونة التراسينة على شاشة الموبايل.');
  });

  if (btn) {
    btn.addEventListener('click', function () {
      if (!deferred) {
        if (isIOS) { if (iosBox) iosBox.hidden = false; say('اتبع خطوات الآيفون اللي تحت.'); }
        else say('المتصفح ده مش بيدّي تثبيت مباشر. من قائمة المتصفح اختار «إضافة إلى الشاشة الرئيسية».');
        return;
      }
      deferred.prompt();
      deferred.userChoice.then(function (choice) {
        if (choice && choice.outcome === 'accepted') say('تم التثبيت.');
        else say('معلّق. تقدر تجرب تاني في أي وقت.');
        deferred = null;
      }).catch(function () { deferred = null; });
    });
  }

  if (swBox) {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then(function () {
        swBox.textContent = 'الصفحات اللي فتحتها محفوظة على الجهاز، وتقدر تفتحها من غير إنترنت.';
        swBox.hidden = false;
      }).catch(function () { swBox.hidden = true; });
    } else {
      swBox.hidden = true;
    }
  }

  /* ------- البحث ------- */
  var input = document.querySelector('[data-app-search]');
  var list = document.querySelector('[data-app-results]');
  var count = document.querySelector('[data-app-count]');
  var data = null;

  function norm(s) {
    return (s || '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
      .replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function load() {
    if (data) return Promise.resolve(data);
    return fetch('../app-index.json').then(function (r) { return r.json(); }).then(function (j) {
      data = j.map(function (it) {
        return { t: it.t, s: it.s, u: it.u, n: norm(it.t + ' ' + it.s + ' ' + (it.x || '')) };
      });
      return data;
    });
  }

  function render(q) {
    if (!list) return;
    var terms = norm(q).split(' ').filter(Boolean);
    if (!terms.length) {
      list.innerHTML = '';
      if (count) count.textContent = '';
      return;
    }
    load().then(function (items) {
      var hits = [];
      for (var i = 0; i < items.length && hits.length < 40; i++) {
        var it = items[i], ok = true;
        for (var k = 0; k < terms.length; k++) {
          if (it.n.indexOf(terms[k]) < 0) { ok = false; break; }
        }
        if (ok) hits.push(it);
      }
      if (count) count.textContent = hits.length ? ('نتايج: ' + hits.length) : 'مفيش نتيجة للكلمة دي. جرّب كلمة أقصر.';
      list.innerHTML = hits.map(function (h) {
        return '<li><a href="../' + h.u + 'index.html"><span class="arow-t">' + h.t + '</span>' +
          '<span class="arow-s">' + h.s + '</span></a></li>';
      }).join('');
    }).catch(function () {
      if (count) count.textContent = 'البحث محتاج الملف app-index.json، وده بيتحمّل أول مرة من النت.';
    });
  }

  if (input) {
    var timer = null;
    input.addEventListener('input', function () {
      clearTimeout(timer);
      var v = input.value;
      timer = setTimeout(function () { render(v); }, 120);
    });
  }
})();
