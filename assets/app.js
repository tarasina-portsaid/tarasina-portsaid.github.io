/* التراسينة — سكربت النسخة الثابتة: الثيمات، حجم الخط، الفلاتر، والاستمارة. */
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

    // الفلاتر (شرائح) والبحث
    var grid = document.querySelector('[data-grid]');
    if (grid) {
        var cards = Array.prototype.slice.call(grid.querySelectorAll('.card'));
        var count = document.querySelector('[data-count]');
        var textInput = document.querySelector('[data-filter="text"]');
        var state = { text: '', area: '', kind: '', year: '', era: '' };
        var empty = document.querySelector('[data-empty]');
        if (!empty) {
            empty = document.createElement('p');
            empty.className = 'section-intro no-results';
            empty.textContent = 'مفيش نتيجة. جرّب كلمة تانية، أو شيل فلتر من الفلاتر.';
            grid.parentNode.insertBefore(empty, grid.nextSibling);
        }
        empty.hidden = true;
        var isSearchPage = !!document.querySelector('[data-search-page]');

        // تطبيع: تشكيل، همزات، تاء مربوطة، ياء، أرقام عربية، علامات ترقيم
        var MARKS = /[\u064B-\u0652\u0670\u0640\u06D6-\u06ED\u200c\u200d]/g;
        var ALIF = /[\u0622\u0623\u0625\u0671-\u0673]/g;
        var DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g;
        function norm(s) {
            s = (s || '').toString().toLowerCase();
            s = s.replace(MARKS, '');
            s = s.replace(ALIF, '\u0627');
            s = s.replace(/\u0649/g, '\u064A').replace(/\u0626/g, '\u064A');
            s = s.replace(/\u0629/g, '\u0647').replace(/\u0624/g, '\u0648');
            s = s.replace(DIGITS, function (d) {
                var c = d.charCodeAt(0);
                return String(c >= 0x06F0 ? c - 0x06F0 : c - 0x0660);
            });
            s = s.replace(/[^\w\u0600-\u06FF]+/g, ' ');
            return ' ' + s.replace(/^ +| +$/g, '') + ' ';
        }
        cards.forEach(function (card) {
            var t = card.querySelector('.card-title');
            var x = card.querySelector('.card-text');
            card.__h = norm(card.getAttribute('data-text') || card.textContent);
            card.__t = norm(t ? t.textContent : '');
            card.__s = norm(x ? x.textContent : '');
        });

        function apply() {
            var terms = norm(state.text).split(' ').filter(Boolean);
            var shown = 0;
            var ranked = [];
            cards.forEach(function (card, index) {
                var ok = true;
                var score = 0;
                if (terms.length) {
                    for (var i = 0; i < terms.length; i++) {
                        if (card.__h.indexOf(terms[i]) < 0) { ok = false; break; }
                    }
                    if (ok) {
                        var whole = ' ' + terms.join(' ') + ' ';
                        if (card.__t.indexOf(whole) >= 0) score += 9;
                        if (card.__t.indexOf(terms[0]) >= 0) score += 6;
                        if (card.__s.indexOf(terms[0]) >= 0) score += 3;
                    }
                }
                if (ok && state.area && card.getAttribute('data-area') !== state.area) ok = false;
                if (ok && state.kind && card.getAttribute('data-kind') !== state.kind) ok = false;
                if (ok && state.year && card.getAttribute('data-year') !== state.year) ok = false;
                if (ok && state.era && card.getAttribute('data-era') !== state.era) ok = false;
                card.hidden = !ok;
                if (ok) { shown += 1; ranked.push([score, index, card]); }
            });
            if (terms.length && ranked.length > 1) {
                ranked.sort(function (a, b) { return (b[0] - a[0]) || (a[1] - b[1]); });
                var frag = document.createDocumentFragment();
                ranked.forEach(function (row) { frag.appendChild(row[2]); });
                grid.appendChild(frag);
            }
            if (count) {
                var tpl = count.getAttribute('data-count-tpl');
                if (tpl) {
                    count.textContent = tpl.replace('{n}', shown).replace('{total}', cards.length);
                } else {
                    count.textContent = shown + ' مادة من ' + cards.length;
                }
            }
            empty.hidden = shown !== 0;
            if (isSearchPage && window.history && history.replaceState) {
                var url = window.location.pathname + (state.text ? '?q=' + encodeURIComponent(state.text) : '');
                try { history.replaceState(null, '', url); } catch (e) { /* مش مشكلة */ }
            }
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
            textInput.addEventListener('search', function () {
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
                if (textInput) { textInput.focus(); }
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

    // أسهم شريط الحقب
    var tlTrack = document.querySelector('[data-tl-track]');
    if (tlTrack) {
        var tlArrows = Array.prototype.slice.call(document.querySelectorAll('[data-tl-scroll]'));
        var tlRtl = (getComputedStyle(tlTrack).direction || 'rtl') === 'rtl';
        var tlWrap = tlTrack.closest('.tl-wrap');
        function tlUpdate() {
            var max = tlTrack.scrollWidth - tlTrack.clientWidth;
            var pos = Math.abs(tlTrack.scrollLeft);
            if (tlWrap) {
                tlWrap.classList.toggle('more-end', pos < max - 4);
                tlWrap.classList.toggle('more-start', pos > 4);
            }
            tlArrows.forEach(function (b) {
                var dir = parseInt(b.getAttribute('data-tl-scroll'), 10) || 1;
                var off = (max < 4) || (dir > 0 ? pos >= max - 2 : pos <= 2);
                b.disabled = off;
                b.setAttribute('aria-disabled', off ? 'true' : 'false');
            });
        }
        tlArrows.forEach(function (b) {
            b.addEventListener('click', function () {
                var dir = parseInt(b.getAttribute('data-tl-scroll'), 10) || 1;
                var step = Math.max(200, Math.round(tlTrack.clientWidth * 0.75));
                tlTrack.scrollBy({ left: (tlRtl ? -1 : 1) * dir * step, behavior: 'smooth' });
            });
        });
        tlTrack.addEventListener('scroll', tlUpdate, { passive: true });
        window.addEventListener('resize', tlUpdate);
        tlUpdate();
        window.setTimeout(tlUpdate, 400);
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
        var fb = form.querySelector('[data-fb]');
        var mail = form.querySelector('[data-mail]'); // مفيش عنصر بالاسم ده في الصفحة؛ بيفضل null والبلوك اللي تحت بيتخطى
        var FB = 'https://www.facebook.com/share/18ZYJCBV1z/';
        var CONSENT = 'أوافق على نشر المادة دي لمشروع ذاكرة بورسعيد الحية (مبادرة توثيق تراث بورسعيد).';

        var d = new Date();
        var ref = 'TRS-' + String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '-' + String(Math.floor(1000 + Math.random() * 9000));

        function message() {
            return [
                'حكايتي للتراسينة - توثيق تراث بورسعيد',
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
            return 'حكايتي للتراسينة — ' + (name.value.trim() || 'بدون اسم') + ' — ' + ref;
        }

        function refresh() {
            var ok = !consent || consent.checked;
            if (fb) {
                if (ok) {
                    fb.setAttribute('href', FB);
                    fb.removeAttribute('aria-disabled');
                    fb.classList.remove('is-disabled');
                } else {
                    fb.removeAttribute('href');
                    fb.setAttribute('aria-disabled', 'true');
                    fb.classList.add('is-disabled');
                }
            }
            if (copy) {
                copy.disabled = !ok;
            }
        }
        // حفظ المسودة: النص ما يضيعش لو الصفحة اتعملها تحديث أو المستخدم رجع
        var DRAFT = 'tarasina-draft';
        var SENT = 'tarasina-draft-sent';
        function saveDraft() {
            try {
                localStorage.setItem(DRAFT, JSON.stringify({
                    name: name.value, area: area.value, track: track.value,
                    story: story.value, consent: !!(consent && consent.checked),
                    at: Date.now()
                }));
            } catch (e) { /* التخزين مقفول */ }
        }
        function clearDraft(key) {
            try { localStorage.removeItem(key || DRAFT); } catch (e) { /* مش مشكلة */ }
        }
        function note(text, actionLabel, action) {
            var box = document.createElement('div');
            box.className = 'draft-note';
            var span = document.createElement('span');
            span.textContent = text;
            box.appendChild(span);
            if (actionLabel) {
                var btn = document.createElement('button');
                btn.type = 'button';
                btn.textContent = actionLabel;
                btn.addEventListener('click', action);
                box.appendChild(btn);
            }
            form.parentNode.insertBefore(box, form);
            return box;
        }
        function restoreDraft() {
            var raw = null;
            try { raw = localStorage.getItem(DRAFT); } catch (e) { return; }
            if (!raw) { offerSent(); return; }
            var d0 = null;
            try { d0 = JSON.parse(raw); } catch (e) { return; }
            if (!d0) { return; }
            if (typeof d0.name === 'string') { name.value = d0.name; }
            if (typeof d0.area === 'string') { area.value = d0.area; }
            if (typeof d0.story === 'string') { story.value = d0.story; }
            if (typeof d0.track === 'string' && d0.track) { track.value = d0.track; }
            if (consent && d0.consent) { consent.checked = true; }
            var hasText = (name.value.trim() || area.value.trim() || story.value.trim());
            if (hasText) {
                var box = note('رجّعنا اللي كتبته آخر مرة.', 'امسحه وابدأ من جديد', function () {
                    clearDraft();
                    name.value = ''; area.value = ''; story.value = '';
                    if (consent) { consent.checked = false; }
                    box.parentNode.removeChild(box);
                    refresh();
                });
            }
            offerSent();
        }
        function offerSent() {
            var raw = null;
            try { raw = localStorage.getItem(SENT); } catch (e) { return; }
            if (!raw) { return; }
            var d0 = null;
            try { d0 = JSON.parse(raw); } catch (e) { return; }
            if (!d0 || !d0.story) { return; }
            if (d0.at && (Date.now() - d0.at) > 7 * 24 * 60 * 60 * 1000) { clearDraft(SENT); return; }
            if (name.value.trim() || story.value.trim()) { return; }
            note('فيه مسودة بعتها آخر مرة وممكن ترجّعها.', 'استرجع آخر مسودة', function () {
                if (typeof d0.name === 'string') { name.value = d0.name; }
                if (typeof d0.area === 'string') { area.value = d0.area; }
                if (typeof d0.story === 'string') { story.value = d0.story; }
                if (typeof d0.track === 'string' && d0.track) { track.value = d0.track; }
                saveDraft();
                refresh();
                window.scrollTo({ top: form.offsetTop - 40, behavior: 'smooth' });
            });
        }

        [name, area, track, story].forEach(function (el) {
            el.addEventListener('input', function () { refresh(); saveDraft(); });
            el.addEventListener('change', function () { refresh(); saveDraft(); });
        });
        if (consent) {
            consent.addEventListener('change', function () { refresh(); saveDraft(); });
        }
        if (mail) {
            mail.addEventListener('click', function () {
                if (mail.getAttribute('aria-disabled') === 'true') { return; }
                try { localStorage.setItem(SENT, localStorage.getItem(DRAFT) || ''); } catch (e) { /* مش مشكلة */ }
                clearDraft();
            });
        }
        restoreDraft();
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

/* ---- مشغل راديو السمسمية: موجات محسوبة من الملف + تحكم كامل ---- */
(function () {
  var boxes = document.querySelectorAll('.trp');
  if (!boxes.length) return;
  function arNum(s) { return String(s).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function fmt(t) { if (!isFinite(t) || t < 0) t = 0; var m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ':' + (s < 10 ? '0' + s : s); }
  Array.prototype.forEach.call(boxes, function (box) {
    var src = box.getAttribute('data-src');
    if (!src) return;
    var audio = new Audio();
    box._trAudio = audio;
    audio.preload = 'auto';
    audio.src = src;
    try { audio.load(); } catch (e) {}
    var btn = box.querySelector('.trp-play'),
        fill = box.querySelector('.trp-fill'),
        inner = fill ? fill.firstElementChild : null,
        cur = box.querySelector('.trp-cur'),
        seek = box.querySelector('.trp-seek'),
        volr = box.querySelector('.trp-volrange'),
        dur = parseFloat(box.getAttribute('data-dur')) || 0,
        scrubbing = false,
        pendingP = null;

    function paint(p) {
      p = Math.max(0, Math.min(1, p || 0));
      if (fill) fill.style.width = (p * 100) + '%';
      if (inner) inner.style.width = p > 0 ? (100 / p) + '%' : '100%';
      if (cur) cur.textContent = fmt(p * dur);
    }
    function setPlaying(on) {
      box.classList.toggle('playing', on);
      if (btn) btn.setAttribute('aria-label', on ? 'إيقاف مؤقت' : 'تشغيل التسجيل');
      try {
        if (window.__trRadio) { if (on) window.__trRadio.pauseForPlayer(); else window.__trRadio.resumeAfterPlayer(); }
      } catch (e) {}
    }
    audio.addEventListener('loadedmetadata', function () {
      if (isFinite(audio.duration) && audio.duration > 0) dur = audio.duration;
      if (pendingP !== null) { audio.currentTime = pendingP * dur; paint(pendingP); }
      else paint(audio.currentTime / (dur || 1));
    });
    audio.addEventListener('timeupdate', function () {
      if (scrubbing) return;
      if (pendingP !== null && audio.paused) return;
      var p = audio.currentTime / (dur || 1);
      paint(p);
      if (seek && document.activeElement !== seek) seek.value = String(Math.round(p * 1000));
    });
    /* ---- تشغيل أوتوماتيك + زرار ستوب + زرار تشغيل كبير لو المتصفح رفض ---- */
    var LANG = (document.documentElement.lang || 'ar').slice(0, 2);
    var TXT = {
      ar: { play: 'شغّل الأغنية', stop: 'ستوب', stopa: 'إيقاف تشغيل الأغنية' },
      en: { play: 'Play the song', stop: 'Stop', stopa: 'Stop the song' },
      fr: { play: 'Écouter la chanson', stop: 'Arrêter', stopa: 'Arrêter la chanson' },
      de: { play: 'Song abspielen', stop: 'Stopp', stopa: 'Song stoppen' }
    }[LANG] || { play: 'شغّل الأغنية', stop: 'ستوب', stopa: 'إيقاف تشغيل الأغنية' };
    var STOPKEY = 'tr_autostop';
    var body = box.querySelector('.trp-body');
    var ttlEl = document.querySelector('.item-title');
    var TTITLE = ttlEl ? ttlEl.textContent.trim() : '';
    var BIGLBL = TTITLE ? (LANG === 'ar' ? 'شغّل «' + TTITLE + '»' : LANG === 'fr' ? 'Écouter « ' + TTITLE + ' »' : LANG === 'de' ? '«' + TTITLE + '» abspielen' : 'Play «' + TTITLE + '»') : TXT.play;
    var big = document.createElement('button');
    big.type = 'button';
    big.className = 'trp-bigplay';
    big.hidden = true;
    big.innerHTML = '<span class="bp-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span>' +
                    '<span class="bp-lbl">' + BIGLBL + '</span>';
    var mainRow = box.querySelector('.trp-main');
    if (mainRow && mainRow.parentNode === box) { box.insertBefore(big, mainRow); }
    else if (body) { body.insertBefore(big, body.firstChild); }
    else { box.appendChild(big); }
    var stopRow = document.createElement('div');
    stopRow.className = 'trp-stoprow';
    stopRow.hidden = true;
    var stopBtn = document.createElement('button');
    stopBtn.type = 'button';
    stopBtn.className = 'trp-stop';
    stopBtn.textContent = TXT.stop;
    stopBtn.setAttribute('aria-label', TXT.stopa);
    stopRow.appendChild(stopBtn);
    box.appendChild(stopRow);
    function showBig(on) { big.hidden = !on; box.classList.toggle('needs-tap', !!on); }
    function stoppedBefore() { try { return sessionStorage.getItem(STOPKEY) === '1'; } catch (e) { return false; } }
    function markStopped(v) { try { if (v) { sessionStorage.setItem(STOPKEY, '1'); } else { sessionStorage.removeItem(STOPKEY); } } catch (e) {} }
    function playNow() {
      markStopped(false);
      var pr = audio.play();
      if (pr && pr.catch) { pr.catch(function () { showBig(true); }); }
    }
    big.addEventListener('click', function () { playNow(); });
    stopBtn.addEventListener('click', function () {
      markStopped(true);
      try { audio.pause(); audio.currentTime = 0; } catch (e) { audio.pause(); }
      showBig(true);
      setPlaying(false);
      paint(0);
    });
    audio.addEventListener('playing', function () { showBig(false); stopRow.hidden = false; });
    audio.addEventListener('pause', function () { stopRow.hidden = true; });
    /* محاولة التشغيل الأوتوماتيك أول ما الصفحة تفتح */
    function autoplay() {
      if (stoppedBefore()) { showBig(true); return; }
      markStopped(false);
      var pr = audio.play();
      if (pr && pr.catch) { pr.catch(function () { showBig(true); }); }
    }
    if (document.readyState === 'complete' || document.readyState === 'interactive') {
      setTimeout(autoplay, 60);
    } else {
      document.addEventListener('DOMContentLoaded', function () { setTimeout(autoplay, 60); });
    }
    audio.addEventListener('ended', function () { setPlaying(false); paint(1); });
    audio.addEventListener('pause', function () { setPlaying(false); });
    audio.addEventListener('play', function () { setPlaying(true); });
    if (btn) btn.addEventListener('click', function () {
      if (audio.paused) { audio.play().catch(function () {}); } else { audio.pause(); }
    });
    function applySeek(p) {
      pendingP = p;
      paint(p);
      if (!isFinite(dur)) return;
      if (audio.readyState >= 1) {
        try { audio.currentTime = p * dur; } catch (e) {}
        return;
      }
      var once = function () {
        audio.removeEventListener('loadedmetadata', once);
        try { audio.currentTime = pendingP * dur; } catch (e) {}
      };
      audio.addEventListener('loadedmetadata', once);
      try { audio.load(); } catch (e) {}
    }
    audio.addEventListener('seeked', function () {
      if (pendingP !== null && !audio.paused) pendingP = null;
    });
    if (seek) {
      seek.addEventListener('pointerdown', function () { scrubbing = true; });
      seek.addEventListener('input', function () {
        applySeek((parseFloat(seek.value) || 0) / 1000);
      });
      function done() { scrubbing = false; }
      seek.addEventListener('pointerup', done);
      seek.addEventListener('pointercancel', done);
      seek.addEventListener('change', function () {
        done();
        applySeek((parseFloat(seek.value) || 0) / 1000);
      });
    }
    if (volr) {
      volr.addEventListener('input', function () { audio.volume = Math.max(0, Math.min(1, volr.value / 100)); });
      audio.volume = volr.value / 100;
    }
  });
})();

/* قائمة الموبايل ولوحة شكل الصفحة */
(function () {
  var navBtn = document.querySelector('.navtoggle');
  var navClose = document.querySelector('.navclose');
  var appBtn = document.querySelector('.appearance-toggle');
  function closeNav() { document.body.classList.remove('navopen'); if (navBtn) navBtn.setAttribute('aria-expanded', 'false'); }
  if (navBtn) navBtn.addEventListener('click', function () {
    document.body.classList.toggle('navopen');
    navBtn.setAttribute('aria-expanded', document.body.classList.contains('navopen') ? 'true' : 'false');
  });
  if (navClose) navClose.addEventListener('click', closeNav);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeNav(); document.body.classList.remove('appearanceopen'); } });
  if (appBtn) appBtn.addEventListener('click', function () {
    document.body.classList.toggle('appearanceopen');
    appBtn.setAttribute('aria-expanded', document.body.classList.contains('appearanceopen') ? 'true' : 'false');
  });
})();

/* قفل القائمة عند اختيار عنصر أو الضغط خارجها */
(function () {
  function closeNav() { document.body.classList.remove('navopen'); var b = document.querySelector('.navtoggle'); if (b) b.setAttribute('aria-expanded', 'false'); }
  var nav = document.querySelector('.mainnav');
  if (nav) nav.addEventListener('click', function (e) { if (e.target.closest('a')) closeNav(); });
  document.addEventListener('click', function (e) {
    if (!document.body.classList.contains('navopen')) return;
    if (e.target.closest('.mainnav') || e.target.closest('.navtoggle')) return;
    closeNav();
  });
})();


/* ===== راديو السمسمية: تشغيل في الخلفية على كل الصفحات ===== */
(function () {
  var btn = document.getElementById('radbtn');
  if (!btn) return;
  var hint = document.getElementById('radhint');
  var pl = document.querySelector('.player, .player-outer');
  if (pl && pl.parentNode) { document.body.classList.add('has-player'); pl.parentNode.insertBefore(btn, pl.nextSibling); }
  var tracks = (btn.getAttribute('data-tracks') || '').split(',').filter(function (x) { return x; });
  if (!tracks.length) return;
  var scr = document.currentScript || document.querySelector('script[src$="assets/app.js"]');
  var base = scr && scr.src ? scr.src.replace(/assets\/app\.js.*$/, '') + 'assets/audio/simsimiyya-' : '../assets/audio/simsimiyya-';
  var ico = btn.querySelector('.radico'), lbl = btn.querySelector('.radlbl'), state = btn.querySelector('.radstate');
  var L = {
    on: btn.getAttribute('data-lbl-on') || 'وقّف الراديو',
    off: btn.getAttribute('data-lbl-off') || 'شغّل الراديو',
    son: btn.getAttribute('data-state-on') || 'شغال',
    soff: btn.getAttribute('data-state-off') || 'متوقف'
  };
  var KEY = 'tr_radio_v1', HKEY = 'tr_radio_hint_v1', TARGET = 0.5;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var audio = new Audio();
  audio.volume = 0;
  var st = { on: true, i: 0, t: 0 };
  try {
    var s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s === 'object') {
      st.on = s.on !== false;
      st.i = Math.min(Math.max(0, parseInt(s.i, 10) || 0), tracks.length - 1);
      st.t = Math.max(0, parseFloat(s.t) || 0);
    }
  } catch (e) {}
  var lastSave = 0;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ on: st.on, i: st.i, t: audio.currentTime || st.t || 0 })); } catch (e) {}
  }
  function paint(playing) {
    btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    lbl.textContent = playing ? L.on : L.off;
    state.textContent = playing ? L.son : L.soff;
    ico.textContent = playing ? '❚❚' : '▶';
  }
  function file(i) { var n = String(tracks[i]); return base + (n.length < 2 ? '0' + n : n) + '.mp3'; }
  function setSrc(i, t) {
    audio.preload = 'auto';
    audio.src = file(i);
    if (t > 1) {
      var once = function () { audio.removeEventListener('loadedmetadata', once); try { audio.currentTime = t; } catch (e) {} };
      audio.addEventListener('loadedmetadata', once);
    }
    try { audio.load(); } catch (e) {}
  }
  var fadeT = null;
  function fadeTo(v) {
    if (fadeT) { clearInterval(fadeT); fadeT = null; }
    if (reduce) { audio.volume = v; return; }
    var step = v > audio.volume ? 0.05 : -0.05;
    fadeT = setInterval(function () {
      var nv = audio.volume + step;
      if ((step > 0 && nv >= v) || (step < 0 && nv <= v)) { audio.volume = v; clearInterval(fadeT); fadeT = null; }
      else audio.volume = nv;
    }, 100);
  }
  function hideHint() { if (hint) hint.hidden = true; }
  var armed = false;
  function askTap() {
    if (armed) return;
    armed = true;
    try {
      if (hint && !localStorage.getItem(HKEY)) { hint.hidden = false; setTimeout(hideHint, 5000); }
    } catch (e) {}
    ['click', 'touchstart', 'keydown', 'scroll'].forEach(function (ev) {
      document.addEventListener(ev, onFirst, { passive: true });
    });
  }
  function onFirst() {
    ['click', 'touchstart', 'keydown', 'scroll'].forEach(function (ev) { document.removeEventListener(ev, onFirst); });
    armed = false;
    try { localStorage.setItem(HKEY, '1'); } catch (e) {}
    hideHint();
    if (st.on) { audio.volume = 0; var p = audio.play(); if (p && p.catch) p.catch(function () {}); }
  }
  function start() {
    Array.prototype.forEach.call(document.querySelectorAll('.trp'), function (b) {
      var pv = b._trAudio;
      if (pv && !pv.paused) { try { pv.pause(); } catch (e) {} }
    });
    if (!audio.src) setSrc(st.i, st.t);
    st.on = true;
    audio.volume = 0;
    var p = audio.play();
    if (p && p.catch) p.catch(function () { paint(false); });
    save();
  }
  audio.addEventListener('playing', function () { st.on = true; claim(); paint(true); fadeTo(TARGET); hideHint(); save(); });
  audio.addEventListener('pause', function () { paint(false); save(); });
  audio.addEventListener('ended', function () {
    st.i = (st.i + 1) % tracks.length; st.t = 0;
    setSrc(st.i, 0);
    var p = audio.play(); if (p && p.catch) p.catch(function () {});
  });
  audio.addEventListener('timeupdate', function () {
    st.t = audio.currentTime;
    var now = Date.now();
    if (now - lastSave > 1000) { lastSave = now; save(); }
  });
  btn.addEventListener('click', function () {
    if (audio.paused) { start(); }
    else { st.on = false; fadeTo(0); save(); setTimeout(function () { audio.pause(); }, 260); }
  });
  /* ما يتعارضش مع مشغل الحلقة: لو مشغل الصفحة اشتغل، الراديو يسكت مؤقتًا ويرجع بعده */
  var suspended = false;
  document.addEventListener('play', function (e) {
    if (e.target === audio) return;
    if (!audio.paused) { suspended = true; audio.pause(); }
  }, true);
  document.addEventListener('pause', function (e) {
    if (e.target === audio) return;
    suspended = false;
  }, true);
  document.addEventListener('ended', function (e) {
    if (e.target === audio) return;
    suspended = false;
  }, true);
  window.__trRadio = {
    pauseForPlayer: function () {
      if (audio.paused) return;
      suspended = true;
      audio.pause();
    },
    resumeAfterPlayer: function () { suspended = false; }
  };
  /* تاب واحد بس بيشغّل الصوت: أي تاب تاني بيوقف نفسه أول ما حد يبدأ */
  var TAB = Math.random().toString(36).slice(2);
  function claim() {
    try { localStorage.setItem('tr_radio_claim', JSON.stringify({ id: TAB, t: Date.now() })); } catch (e) {}
  }
  window.addEventListener('storage', function (e) {
    if (e.key !== 'tr_radio_claim' || !e.newValue) return;
    var c; try { c = JSON.parse(e.newValue); } catch (err) { return; }
    if (!c || c.id === TAB) return;
    if (Date.now() - c.t > 15000) return;
    if (!audio.paused) { st.on = false; audio.pause(); paint(false); save(); }
  });
  /* الخروج من الصفحة: وقّف الصوت (حتى لو الصفحة اتخزنت في bfcache) */
  var leaving = false;
  window.addEventListener('pagehide', function () {
    leaving = !audio.paused;
    save();
    if (!audio.paused) { audio.pause(); }
  });
  window.addEventListener('beforeunload', save);
  /* الرجوع بالزرار: كمّل من نفس اللحظة */
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted || !leaving) return;
    leaving = false;
    st.on = true;
    claim();
    var p2 = audio.play();
    if (p2 && p2.catch) { p2.catch(function () { st.on = false; paint(false); }); }
  });
  paint(false);
  st.on = false;
  save();
  setSrc(st.i, st.t);
  /* تشغيل تلقائي في صفحة الراديو بس (مش في صفحة أغنية، عشان مايشتغلش صوتين مع بعض) */
  if (!document.querySelector('.trp')) {
    setTimeout(function () {
      st.on = true;
      audio.volume = 0;
      var p = audio.play();
      if (p && p.catch) {
        p.catch(function () { st.on = false; paint(false); askTap(); });
      }
    }, 120);
  }
})();

/* ===== معالم بورسعيد المبهتة: تختار صورة مختلفة حسب الصفحة ===== */
(function () {
  var els = document.querySelectorAll('.lms .lm');
  if (!els.length) return;
  var imgs = ['lighthouse-1930s', 'harbour-boats-1915', 'street-1910s',
              'harbour-suez-entrance-19c', 'map-1914', 'manakh-2014'];
  var scr = document.currentScript || document.querySelector('script[src$="assets/app.js"]');
  var base = scr && scr.src ? scr.src.replace(/assets\/app\.js.*$/, '') + 'assets/img/lm/' : '../assets/img/lm/';
  var p = location.pathname, h = 7;
  for (var i = 0; i < p.length; i++) { h = (h * 31 + p.charCodeAt(i)) >>> 0; }
  for (var k = 0; k < els.length; k++) {
    if (els[k].style.backgroundImage) continue;
    els[k].style.backgroundImage = 'url("' + base + imgs[(h + k) % imgs.length] + '.webp")';
  }
})();

/* ===== عارض البوستر: يفتح الصورة بدقتها الأصلية ===== */
(function () {
  var imgs = [].slice.call(document.querySelectorAll(
    'img.item-cover, .rcover img, img[data-zoom], .gallery-grid img, img.figure-img, .item-figure img, img.tl-img'));
  if (!imgs.length) return;
  var ov = document.createElement('div');
  ov.className = 'lbx'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  ov.setAttribute('aria-label', 'عرض الصورة بالحجم الكامل'); ov.hidden = true;
  var LB_LBL = { ar: 'رجوع للألبوم', en: 'Back to the album', fr: "Retour à l'album", de: 'Zurück zum Album' };
  var LB_TXT = LB_LBL[(document.documentElement.lang || 'ar').slice(0, 2)] || LB_LBL.ar;
  ov.setAttribute('aria-label', LB_TXT);
  ov.innerHTML = '<button class="lbx-x" type="button"><span class="lbx-ico" aria-hidden="true">\u2190</span><span class="lbx-txt">' + LB_TXT + '</span></button><img alt="" decoding="async">';
  document.body.appendChild(ov);
  var big = ov.querySelector('img'), x = ov.querySelector('.lbx-x'), last = null;
  function open(src, alt) {
    big.src = src; big.alt = alt || '';
    ov.hidden = false;
    document.documentElement.classList.add('lbx-open');
    last = document.activeElement;
    try { x.focus(); } catch (e) {}
    try { if (!(history.state && history.state.lbx)) history.pushState({ lbx: 1 }, '', location.href); } catch (e) {}
  }
  function hide() {
    ov.hidden = true;
    document.documentElement.classList.remove('lbx-open');
    big.removeAttribute('src');
    if (last && last.focus) { try { last.focus(); } catch (e) {} }
  }
  function close() {
    var pushed = false;
    try { pushed = !!(history.state && history.state.lbx); } catch (e) {}
    hide();
    if (pushed) { try { history.back(); } catch (e) {} }
  }
  window.addEventListener('popstate', function () {
    if (!ov.hidden) { hide(); window.__tsLbxPop = Date.now(); }
  });
  ov.addEventListener('click', function (e) { if (e.target === ov || x.contains(e.target)) { close(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ov.hidden) { close(); } });
  imgs.forEach(function (im) {
    var card = im.closest('a');
    var src = function () { return im.getAttribute('data-poster') || im.currentSrc || im.src; };
    if (card) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'rzoom'; b.setAttribute('aria-label', 'تكبير البوستر');
      b.innerHTML = '⤢';
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); open(src(), im.alt); });
      im.parentNode.appendChild(b);
    } else {
      im.classList.add('zoomable');
      im.addEventListener('click', function () { open(src(), im.alt); });
    }
  });
})();

/* ===== الديسكتوب: زر «ابعت مادتك» في الهيرو + البحث داخل الهيدر ===== */
(function () {
  var mq = window.matchMedia('(min-width: 1024px)');
  function arrange() {
    var header = document.querySelector('header.wrap');
    if (!header) return;
    var search = document.querySelector('main > .home-search');
    var intro = header.querySelector('.site-intro');
    if (mq.matches) {
      if (search && !header.contains(search)) { header.appendChild(search); }
      if (intro && !header.querySelector('.hero-cta')) {
        var src = header.querySelector('.mainnav a[href$="submit/index.html"] .navtile-lb');
        if (src) {
          var a = document.createElement('a');
          a.className = 'hero-cta';
          a.href = header.querySelector('.mainnav a[href$="submit/index.html"]').getAttribute('href');
          a.innerHTML = src.textContent.trim() + ' <span aria-hidden="true">←</span>';
          intro.parentNode.insertBefore(a, intro.nextSibling);
        }
      }
    } else {
      if (search && !document.querySelector('main > .home-search')) {
        var main = document.getElementById('main');
        if (main) main.insertBefore(search, main.firstChild);
      }
      var c = header.querySelector('.hero-cta');
      if (c) c.remove();
    }
  }
  arrange();
  if (mq.addEventListener) mq.addEventListener('change', arrange);
  window.addEventListener('load', arrange);
})();

/* ===== الصفحات الداخلية: هيدر مختصر ===== */
(function () {
  var p = location.pathname.replace(/index\.html$/, '').replace(/\/$/, '');
  if (p !== '' && p.indexOf('/radio') !== 0 ? true : p !== '') { document.body.classList.add('inner'); }
  if (p === '') { document.body.classList.remove('inner'); }
})();

/* ===== عارض صور قسم بطولات شعب بورسعيد: تكبير + تعليق + تنقّل ===== */
(function () {
  var cards = [].slice.call(document.querySelectorAll('.h-grid .h-card'));
  if (!cards.length) return;
  var data = cards.map(function (c) {
    var im = c.querySelector('img');
    return {
      src: im ? (im.getAttribute('src') || '') : '',
      alt: im ? (im.getAttribute('alt') || '') : '',
      cap: (c.querySelector('.h-cap') || {}).textContent || '',
      eg: (c.querySelector('.h-eg') || {}).textContent || '',
      srcLine: ''
    };
  });
  var ov = document.createElement('div');
  ov.className = 'lbx hbx'; ov.hidden = true;
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  ov.setAttribute('aria-label', 'عرض الصورة بالحجم الكبير');
  ov.innerHTML = '<button class="lbx-x" type="button" aria-label="إغلاق">×</button>'
    + '<button class="hbx-nav hbx-prev" type="button" aria-label="الصورة السابقة">‹</button>'
    + '<button class="hbx-nav hbx-next" type="button" aria-label="الصورة اللي بعدها">›</button>'
    + '<figure class="hbx-fig"><img alt="" decoding="async">'
    + '<figcaption class="hbx-cap"><span class="hbx-t"></span><span class="hbx-e"></span>'
    + '<span class="hbx-n"></span></figcaption></figure>';
  document.body.appendChild(ov);
  var big = ov.querySelector('img'), x = ov.querySelector('.lbx-x');
  var t = ov.querySelector('.hbx-t'), e = ov.querySelector('.hbx-e');
  var n = ov.querySelector('.hbx-n');
  var cur = 0, last = null;

  function render() {
    var d = data[cur];
    big.src = d.src; big.alt = d.alt;
    t.textContent = d.cap; e.textContent = d.eg;
    n.textContent = (cur + 1) + ' / ' + data.length;
  }
  function open(i) {
    cur = i; render(); ov.hidden = false;
    document.documentElement.classList.add('lbx-open');
    last = document.activeElement;
    try { x.focus(); } catch (err) {}
  }
  function close() {
    ov.hidden = true;
    document.documentElement.classList.remove('lbx-open');
    big.removeAttribute('src');
    if (last && last.focus) { try { last.focus(); } catch (err) {} }
  }
  function step(k) {
    cur = (cur + k + data.length) % data.length;
    render();
  }
  cards.forEach(function (c, i) {
    var im = c.querySelector('img');
    if (!im) return;
    im.classList.add('zoomable');
    im.style.cursor = 'zoom-in';
    im.addEventListener('click', function (ev) { ev.preventDefault(); open(i); });
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'hbx-open';
    btn.setAttribute('aria-label', 'كبّر الصورة');
    btn.textContent = '⤢';
    btn.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); open(i); });
    c.appendChild(btn);
  });
  ov.querySelector('.hbx-prev').addEventListener('click', function (ev) { ev.stopPropagation(); step(-1); });
  ov.querySelector('.hbx-next').addEventListener('click', function (ev) { ev.stopPropagation(); step(1); });
  big.addEventListener('click', close);
  ov.addEventListener('click', function (ev) { if (ev.target === ov || ev.target === x) close(); });
  document.addEventListener('keydown', function (ev) {
    if (ov.hidden) return;
    if (ev.key === 'Escape') close();
    else if (ev.key === 'ArrowLeft') step(1);
    else if (ev.key === 'ArrowRight') step(-1);
  });
  var sx = 0, sy = 0, swiping = false;
  ov.addEventListener('touchstart', function (ev) {
    if (ev.touches.length !== 1) return;
    sx = ev.touches[0].clientX; sy = ev.touches[0].clientY; swiping = true;
  }, { passive: true });
  ov.addEventListener('touchend', function (ev) {
    if (!swiping) return; swiping = false;
    var tt = ev.changedTouches[0];
    var dx = tt.clientX - sx, dy = tt.clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { step(dx < 0 ? 1 : -1); }
  }, { passive: true });
})();

/* ------- عدّاد التطبيق: التثبيت والفتح في وضع standalone ------- */
(function () {
  'use strict';
  function send(name) {
    var n = 0;
    (function go() {
      if (window.umami && typeof window.umami.track === 'function') {
        try { window.umami.track(name); } catch (e) {}
        return;
      }
      if (n++ < 24) setTimeout(go, 250);
    })();
  }
  window.addEventListener('appinstalled', function () { send('app_install'); });
  var sa = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  if (sa) {
    var seen = false;
    try {
      seen = sessionStorage.getItem('ts_app_open') === '1';
      if (!seen) sessionStorage.setItem('ts_app_open', '1');
    } catch (e) { seen = false; }
    if (!seen) send('app_open_standalone');
  }
})();

/* ------- الرجوع جوه التطبيق المتثبت: يرجّع للقايمة بدل ما يقفل ------- */
(function () {
  'use strict';
  var sa = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  if (!sa) return;
  var path = location.pathname;
  var isSong = /\/radio\/simsimiyya-[0-9]+\//.test(path);
  var target = isSong ? '/radio/' : '/app/';
  /* على صفحة التطبيق نفسها مفيش داعي لزرار «رجوع للتطبيق» — كان بيغطي زرار الراديو */
  var here = path.replace(/index\.html$/, '');
  if (here === target || here === target.replace(/\/$/, '')) { return; }

  var bar = document.createElement('a');
  bar.className = 'app-back';
  bar.setAttribute('href', target);
  bar.setAttribute('rel', 'prev');
  bar.textContent = isSong ? 'رجوع لقايمة الأغاني' : 'رجوع للتطبيق';
  bar.style.cssText = 'position:fixed;bottom:14px;left:auto;right:14px;z-index:2147483000;display:inline-flex;align-items:center;gap:6px;' +
    'padding:11px 16px;border-radius:999px;background:#8c1d18;color:#fff;font:700 15px/1 "IBM Plex Sans Arabic",sans-serif;' +
    'text-decoration:none;box-shadow:0 8px 22px rgba(70,25,20,.35)';
  function add() {
    if (document.querySelector('.app-back')) { return; }
    document.body.appendChild(bar);
    /* نحجز مساحة تحت الصفحة عشان الزرار العايم ما يغطيش آخر حاجة في المحتوى */
    document.documentElement.classList.add('has-appback');
  }
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);

  var sameSite = false;
  try { sameSite = !!document.referrer && document.referrer.indexOf(location.origin) === 0; } catch (e) {}
  if (isSong && !sameSite) {
    /* الصفحة دي أول حاجة اتفتحت جوه التطبيق (لينك من بره): نضمن إن الرجوع يودّي للقايمة مش يقفل */
    try {
      history.replaceState({ tsCold: 1 }, '', location.href);
      history.pushState({ tsPage: 1 }, '', location.href);
    } catch (e) {}
    window.addEventListener('popstate', function () {
      if (Date.now() - (window.__tsLbxPop || 0) < 800) return;
      if (document.querySelector('.lbx:not([hidden])')) return;
      if (history.state && history.state.tsCold) { location.replace(target); }
    });
  }
})();

/* لينك الصفحة: نسخ بزر، وبديل لو المتصفح رفض الـclipboard */
(function () {
  var btns = document.querySelectorAll('[data-copy-link]');
  if (!btns.length) return;
  Array.prototype.forEach.call(btns, function (btn) {
    var box = btn.parentNode ? btn.parentNode.parentNode : null;
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy-link') || '';
      var okLabel = btn.getAttribute('data-ok') || 'اتنسخ';
      var failLabel = btn.getAttribute('data-fail') || 'علّم على اللينك وانسخه';
      var field = box ? box.querySelector('.linkcopy-url') : null;
      var label = btn.textContent;
      var ok = function () {
        btn.textContent = okLabel;
        btn.className = btn.className.replace(/\s*is-fail/g, '') + ' is-ok';
        if (field) field.className = field.className.replace(/\s*is-fail/g, '');
        setTimeout(function () { btn.textContent = label; btn.className = btn.className.replace(/\s*is-ok/g, ''); }, 2000);
      };
      var fail = function () {
        if (field) {
          field.className += ' is-fail';
          try { var rg = document.createRange(); rg.selectNodeContents(field); var sl = window.getSelection(); sl.removeAllRanges(); sl.addRange(rg); } catch (e) {}
        }
        btn.textContent = failLabel;
        setTimeout(function () { btn.textContent = label; }, 3000);
      };
      var legacy = function () {
        if (!field) { fail(); return; }
        try {
          var rng = document.createRange();
          rng.selectNodeContents(field);
          var sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(rng);
          var done = document.execCommand('copy');
          if (done) { ok(); } else { fail(); }
        } catch (e) { fail(); }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(ok, legacy);
      } else { legacy(); }
    });
  });

})();

(function () {
  // البحث في نص الصفحات: فهرس JSON بيتبني مع الموقع
  var hitsBox = document.querySelector('[data-page-hits]');
  if (hitsBox) {
    var hitsNote = document.querySelector('[data-page-hits-note]');
    var hitInput = document.querySelector('[data-filter="text"]');
    var hitIndex = null;
    var hitBusy = false;
    var HMARKS = /[\u064B-\u0652\u0670\u0640\u06D6-\u06ED\u200c\u200d]/g;
    var HALIF = /[\u0622\u0623\u0625\u0671-\u0673]/g;
    var HDIG = /[\u0660-\u0669\u06F0-\u06F9]/g;
    function hnorm(v) {
      v = (v || '').toString().toLowerCase();
      v = v.replace(HMARKS, '').replace(HALIF, '\u0627');
      v = v.replace(/\u0649/g, '\u064A').replace(/\u0626/g, '\u064A');
      v = v.replace(/\u0629/g, '\u0647').replace(/\u0624/g, '\u0648');
      v = v.replace(HDIG, function (d) {
        var c = d.charCodeAt(0);
        return String(c >= 0x06F0 ? c - 0x06F0 : c - 0x0660);
      });
      v = v.replace(/[^\w\u0600-\u06FF]+/g, ' ');
      return ' ' + v.replace(/^ +| +$/g, '') + ' ';
    }
    function esc2(t) {
      return String(t).replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
      });
    }
    function snippet(txt, term) {
      var i = txt.toLowerCase().indexOf(term);
      if (i < 0) { i = 0; }
      var a = Math.max(0, i - 70), b = Math.min(txt.length, i + 130);
      return (a > 0 ? '…' : '') + txt.slice(a, b) + (b < txt.length ? '…' : '');
    }
    function renderHits() {
      var q = hitInput ? hitInput.value : '';
      var terms = hnorm(q).split(' ').filter(Boolean);
      if (!terms.length || !hitIndex) {
        hitsBox.innerHTML = '';
        if (hitsNote) {
          hitsNote.textContent = 'البحث كمان بيدوّر جوه نص كل صفحات الموقع، مش في العناوين بس.';
        }
        return;
      }
      var found = [];
      hitIndex.forEach(function (e) {
        var hay = ' ' + hnorm(e.t) + hnorm(e.x);
        var ok = true;
        for (var i = 0; i < terms.length; i++) {
          if (hay.indexOf(terms[i]) < 0) { ok = false; break; }
        }
        if (!ok) { return; }
        var score = hnorm(e.t).indexOf(terms[0]) >= 0 ? 10 : 0;
        found.push([score, e]);
      });
      found.sort(function (a, b) { return b[0] - a[0]; });
      if (hitsNote) {
        hitsNote.textContent = found.length
          ? found.length + ' صفحة فيها الكلمة دي في نصّها'
          : 'مفيش صفحة فيها الكلمة دي في نصّها.';
      }
      hitsBox.innerHTML = found.slice(0, 12).map(function (row) {
        var e = row[1];
        return '<a class="hit" href="' + (e.u ? '../' + e.u + 'index.html' : '../index.html') + '">' +
          '<b class="hit-t">' + esc2(e.t) + '</b>' +
          '<span class="hit-x">' + esc2(snippet(e.x, terms[0])) + '</span></a>';
      }).join('');
    }
    function loadIndex() {
      if (hitIndex || hitBusy) { return; }
      hitBusy = true;
      fetch('../search-index.json', { cache: 'force-cache' })
        .then(function (r) { return r.json(); })
        .then(function (d) { hitIndex = d; hitBusy = false; renderHits(); })
        .catch(function () {
          hitBusy = false;
          if (hitsNote) { hitsNote.textContent = 'فهرس البحث مش متاح دلوقتي — جرّب تحديث الصفحة.'; }
        });
    }
    if (hitInput) {
      hitInput.addEventListener('input', function () { loadIndex(); renderHits(); });
      hitInput.addEventListener('search', function () { loadIndex(); renderHits(); });
      if (hitInput.value) { loadIndex(); }
    }
  }
})();


/* ===== زر الراديو العائم: يستخبى وقت القراءة (نزول) ويرجع مع الطلوع ===== */
(function () {
  var btn = document.getElementById('radbtn');
  if (!btn) return;
  var last = window.pageYOffset || document.documentElement.scrollTop || 0;
  var hidden = false;
  var narrow = window.matchMedia('(max-width:600px)');
  var idleTimer = null;
  function scheduleHide() {
    if (!narrow.matches) return;
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(function () { if (window.pageYOffset > 160) hide(); }, 2200);
  }
  function show() { if (hidden) { btn.classList.remove('radhide'); hidden = false; } scheduleHide(); }
  function hide() {
    if (hidden) return;
    if (btn.matches(':hover') || document.activeElement === btn) return;
    btn.classList.add('radhide'); hidden = true;
  }
  window.addEventListener('scroll', function () {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (y > last + 6) { if (y > 220) hide(); }
    else if (y < last - 6) show();
    last = y;
  }, { passive: true });
  btn.addEventListener('mouseenter', show);
  btn.addEventListener('focus', show);
  btn.addEventListener('touchstart', show, { passive: true });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Tab') show();
  });
  /* على الشاشات الضيقة الزر ما يغطّيش النص: يبدأ مستخبي ويرجع مع الطلوع بس */
  if (narrow.matches && (window.pageYOffset || 0) < 220) {
    btn.classList.add('radhide'); hidden = true;
  }
})();
