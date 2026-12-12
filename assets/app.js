/* تراسينه — سكربت النسخة الثابتة: الثيمات، حجم الخط، الفلاتر، والاستمارة. */
(function () {
    var THEMES = ['cover', 'blue', 'brand', 'calm'];
    var ZOOMS = { md: 1, lg: 1.08, xl: 1.16 };

    function store(key, value) {
        try {
            if (value === undefined) return localStorage.getItem(key);
            localStorage.setItem(key, value);
        } catch (e) {
            /* التخزين مقفول */
        }
        return null;
    }

    // الثيمات
    var theme = store('tarasina-theme') || 'cover';
    if (THEMES.indexOf(theme) < 0) theme = 'cover';
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelectorAll('[data-theme-btn]').forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(btn.getAttribute('data-theme-btn') === theme));
        btn.addEventListener('click', function () {
            var next = btn.getAttribute('data-theme-btn');
            document.documentElement.setAttribute('data-theme', next);
            store('tarasina-theme', next);
            document.querySelectorAll('[data-theme-btn]').forEach(function (other) {
                other.setAttribute('aria-pressed', String(other === btn));
            });
        });
    });

    // حجم الخط
    var size = store('tarasina-size') || 'md';
    if (!ZOOMS[size]) size = 'md';
    function applySize(value) {
        document.documentElement.style.setProperty('--zoom', ZOOMS[value]);
        document.querySelectorAll('[data-size-btn]').forEach(function (btn) {
            btn.setAttribute('aria-pressed', String(btn.getAttribute('data-size-btn') === value));
        });
    }
    applySize(size);
    document.querySelectorAll('[data-size-btn]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var next = btn.getAttribute('data-size-btn');
            store('tarasina-size', next);
            applySize(next);
        });
    });

    // الفلاتر (شرائح)
    var grid = document.querySelector('[data-grid]');
    if (grid) {
        var cards = Array.prototype.slice.call(grid.querySelectorAll('.card'));
        var count = document.querySelector('[data-count]');
        var textInput = document.querySelector('[data-filter="text"]');
        var state = { text: '', area: '', kind: '', year: '', era: '' };
        var empty = document.createElement('p');
        empty.className = 'section-intro';
        empty.textContent = 'مفيش نتيجة. جرّب كلمة تانية، أو شيل فلتر من الفلاتر.';
        empty.hidden = true;
        grid.parentNode.insertBefore(empty, grid.nextSibling);

        function apply() {
            var q = (state.text || '').trim().toLowerCase();
            var shown = 0;
            cards.forEach(function (card) {
                var ok = true;
                if (q && (card.getAttribute('data-text') || '').toLowerCase().indexOf(q) < 0) ok = false;
                if (state.area && card.getAttribute('data-area') !== state.area) ok = false;
                if (state.kind && card.getAttribute('data-kind') !== state.kind) ok = false;
                if (state.year && card.getAttribute('data-year') !== state.year) ok = false;
                if (state.era && card.getAttribute('data-era') !== state.era) ok = false;
                card.hidden = !ok;
                if (ok) shown += 1;
            });
            if (count) count.textContent = shown + ' مادة من ' + cards.length;
            empty.hidden = shown !== 0;
        }

        function setChip(group, value) {
            state[group] = value;
            document.querySelectorAll('[data-chip="' + group + '"]').forEach(function (b) {
                var on = b.getAttribute('data-value') === value;
                b.classList.toggle('on', on);
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
        }

        document.querySelectorAll('[data-chip]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                setChip(btn.getAttribute('data-chip'), btn.getAttribute('data-value'));
                apply();
            });
        });

        if (textInput) {
            textInput.addEventListener('input', function () {
                state.text = textInput.value;
                apply();
            });
        }

        var clearBtn = document.querySelector('[data-clear-filters]');
        if (clearBtn) {
            clearBtn.addEventListener('click', function () {
                if (textInput) { textInput.value = ''; }
                ['text', 'area', 'kind', 'year', 'era'].forEach(function (g) { setChip(g, ''); });
                apply();
            });
        }

        var params = new URLSearchParams(window.location.search);
        var q0 = params.get('q');
        if (q0 && textInput) { textInput.value = q0; state.text = q0; }
        apply();
    }

    // أسهم الشرائط الأفقية
    document.querySelectorAll('.harrow').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var wrap = btn.closest('.hwrap');
            var row = wrap ? wrap.querySelector('.hrow') : null;
            if (!row) return;
            var dir = parseInt(btn.getAttribute('data-scroll'), 10) || 1;
            var step = Math.max(220, Math.round(row.clientWidth * 0.8));
            row.scrollBy({ left: dir * step, behavior: 'smooth' });
        });
    });

    // تايملاين الحقب: الضغط يفتح التفاصيل في نفس الصفحة، واللينك شغال لو الجافاسكريبت مقفول
    var tl = document.querySelector('[data-timeline]');
    if (tl) {
        var panels = document.querySelectorAll('[data-era-panel]');
        var nodes = tl.querySelectorAll('[data-era-node]');
        function showEra(id) {
            panels.forEach(function (p) { p.hidden = false; });
            nodes.forEach(function (n) {
                var on = n.getAttribute('data-era-node') === id;
                n.classList.toggle('on', on);
                n.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
        }
        nodes.forEach(function (n) {
            n.addEventListener('click', function (ev) {
                ev.preventDefault();
                showEra(n.getAttribute('data-era-node'));
                var panel = document.querySelector('[data-era-panel="' + n.getAttribute('data-era-node') + '"]');
                if (panel && panel.scrollIntoView) { panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
            });
        });
        var first = nodes[0];
        if (first) { showEra(first.getAttribute('data-era-node')); }
    }

    // الاستمارة
    var form = document.querySelector('[data-submit-form]');
    if (form) {
        var name = form.querySelector('[data-name]');
        var area = form.querySelector('[data-area]');
        var track = form.querySelector('[data-track]');
        var story = form.querySelector('[data-story]');
        var copy = form.querySelector('[data-copy]');
        var consent = form.querySelector('[data-consent]');
        var mail = form.querySelector('[data-mail]');
        var MAIL = 'alhaythamtrading1@gmail.com';
        var CONSENT = 'أوافق على نشر المادة دي لمشروع ذاكرة بورسعيد الحية (مبادرة توثيق تراث بورسعيد).';

        var d = new Date();
        var ref = 'TRS-' + String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '-' + String(Math.floor(1000 + Math.random() * 9000));

        function message() {
            return [
                'حكايتي لتراسينه - توثيق تراث بورسعيد',
                'رقم مرجعي: ' + ref,
                name.value.trim() ? 'الاسم: ' + name.value.trim() : 'الاسم: بدون اسم',
                area.value.trim() ? 'الحي: ' + area.value.trim() : '',
                'نوع التوثيق: ' + track.value,
                story.value.trim() ? 'الحكاية: ' + story.value.trim() : '',
                'هبعت الصور أو التسجيل بعد الرسالة دي.',
                (consent && consent.checked) ? CONSENT : ''
            ].filter(Boolean).join('\n');
        }

        function subject() {
            return 'حكايتي لتراسينه — ' + (name.value.trim() || 'بدون اسم') + ' — ' + ref;
        }

        function refresh() {
            var ok = !consent || consent.checked;
            if (mail) {
                if (ok) {
                    mail.setAttribute('href', 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subject()) + '&body=' + encodeURIComponent(message()));
                    mail.removeAttribute('aria-disabled');
                    mail.classList.remove('is-disabled');
                } else {
                    mail.removeAttribute('href');
                    mail.setAttribute('aria-disabled', 'true');
                    mail.classList.add('is-disabled');
                }
            }
            if (copy) {
                copy.disabled = !ok;
            }
        }
        [name, area, track, story].forEach(function (el) {
            el.addEventListener('input', refresh);
            el.addEventListener('change', refresh);
        });
        if (consent) {
            consent.addEventListener('change', refresh);
        }
        refresh();

        if (copy) {
            copy.addEventListener('click', function () {
                if (copy.disabled) { return; }
                var text = message();
                var done = function () {
                    copy.textContent = 'اتنسخت';
                    setTimeout(function () { copy.textContent = 'انسخ الرسالة'; }, 1800);
                };
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(text).then(done, function () {});
                } else {
                    var ta = document.createElement('textarea');
                    ta.value = text;
                    document.body.appendChild(ta);
                    ta.select();
                    try { document.execCommand('copy'); done(); } catch (e) { /* مفيش */ }
                    document.body.removeChild(ta);
                }
            });
        }
    }
})();

/* معرض الصور: تكبير الصورة عند الضغط، وإغلاق بالضغط أو Esc */
(function () {
  var figures = document.querySelectorAll('.figure-img');
  if (!figures.length) { return; }
  var box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'عرض الصورة بحجم أكبر');
  box.innerHTML = '<button class="lightbox-close" type="button" aria-label="اقفل">×</button><img alt=""><p class="lightbox-cap"></p>';
  document.body.appendChild(box);
  var img = box.querySelector('img');
  var cap = box.querySelector('.lightbox-cap');
  var closeBtn = box.querySelector('.lightbox-close');
  var lastFocus = null;

  function open(src, alt, caption) {
    lastFocus = document.activeElement;
    img.src = src;
    img.alt = alt || '';
    cap.textContent = caption || '';
    box.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }
  function close() {
    box.classList.remove('is-open');
    document.body.style.overflow = '';
    img.removeAttribute('src');
    if (lastFocus) { lastFocus.focus(); }
  }
  figures.forEach(function (el) {
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', 'كبّر الصورة');
    var fig = el.closest('figure');
    var capEl = fig ? fig.querySelector('.figure-cap') : null;
    var caption = capEl ? capEl.textContent.trim() : '';
    el.addEventListener('click', function () { open(el.currentSrc || el.src, el.alt, caption); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(el.currentSrc || el.src, el.alt, caption); }
    });
  });
  box.addEventListener('click', function (e) { if (e.target === box || e.target === closeBtn || e.target === img) { close(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('is-open')) { close(); } });
})();

/* فهرس سريع جوه صفحات المواد */
(function () {
  var folds = document.querySelectorAll('article.item details.fold');
  if (folds.length < 2) { return; }
  var target = document.querySelector('article.item .body-text');
  if (!target) { return; }
  var nav = document.createElement('nav');
  nav.className = 'jump';
  nav.setAttribute('aria-label', 'أجزاء الصفحة');
  var html = '<span class="jump-label">في الصفحة:</span>';
  folds.forEach(function (f, i) {
    if (!f.id) { f.id = 'part-' + (i + 1); }
    var t = f.querySelector('summary span');
    var name = t ? t.textContent : ('جزء ' + (i + 1));
    html += '<a href="#' + f.id + '">' + name + '</a>';
  });
  nav.innerHTML = html;
  target.parentNode.insertBefore(nav, target);
  nav.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) { return; }
    var el = document.querySelector(a.getAttribute('href'));
    if (el) { el.open = true; }
  });
})();
