/* Общее для всех страниц: фото с заглушками, карточки туров, форма брони. */
(function () {
  'use strict';
  var t = function (k, v) { return I18N.t(k, v); };

  // ---- Фото: если файла ещё нет, показываем подписанную заглушку ------------
  function photos(root) {
    (root || document).querySelectorAll('[data-photo]').forEach(function (box) {
      if (box.dataset.ready) return; box.dataset.ready = '1';
      var name = box.getAttribute('data-photo');
      var src = box.getAttribute('data-src') || ('img/' + name + '.jpg');
      var img = new Image();
      img.alt = box.getAttribute('data-alt') || '';
      img.loading = 'lazy'; img.decoding = 'async';
      img.onload = function () { box.classList.add('has-img'); };
      img.onerror = function () {
        box.classList.add('is-empty');
        var tag = document.createElement('span');
        tag.className = 'ph-tag';
        tag.innerHTML = '<b data-i18n="photo.slot">' + t('photo.slot') + '</b><code></code>';
        tag.querySelector('code').textContent = src.replace(/^\//, 'public/');
        box.appendChild(tag);
      };
      // вертикальная версия для телефона, если есть
      if (!box.getAttribute('data-src') && matchMedia('(max-width: 760px)').matches && box.hasAttribute('data-mobile')) {
        var mob = new Image();
        mob.onload = function () { img.src = mob.src; };
        mob.onerror = function () { img.src = src; };
        mob.src = 'img/' + name + '-m.jpg';
      } else img.src = src;
      box.appendChild(img);
    });
  }

  // ---- Карточка тура -------------------------------------------------------
  function el(tag, cls, text) {
    var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e;
  }
  function tourCard(tour) {
    var a = el('article', 'tour');
    a.dataset.country = tour.country;
    var ph = el('div', 'tour__img ph ph--' + tour.country);
    ph.setAttribute('data-photo', 'tour-' + tour.id);
    if (tour.image) ph.setAttribute('data-src', tour.image.replace(/^\//, ''));
    else ph.setAttribute('data-src', 'img/' + tour.country + '.jpg');
    ph.setAttribute('data-alt', I18N.pick(tour.title));
    a.appendChild(ph);
    if (tour.oldPrice > tour.price) {
      a.appendChild(el('span', 'tour__badge', '−' + Math.round((1 - tour.price / tour.oldPrice) * 100) + '%'));
    }
    var body = el('div', 'tour__body');
    body.appendChild(el('p', 'tour__country', t(tour.country + '.name')));
    body.appendChild(el('h3', 'tour__title', I18N.pick(tour.title)));
    var meta = el('p', 'tour__meta');
    meta.textContent = [
      tour.hotel + (tour.stars ? ' ' + '★'.repeat(tour.stars) : ''),
      t('hot.nights', { n: tour.nights }),
      tour.meals ? t('meals.' + tour.meals) : '',
      tour.date ? t('hot.from', { d: I18N.date(tour.date) }) : '',
    ].filter(Boolean).join(' · ');
    body.appendChild(meta);
    var txt = I18N.pick(tour.text); if (txt) body.appendChild(el('p', 'tour__text', txt));
    var foot = el('div', 'tour__foot');
    var price = el('p', 'tour__price');
    if (tour.oldPrice > tour.price) price.appendChild(el('s', '', '$' + tour.oldPrice));
    price.appendChild(el('b', '', '$' + tour.price));
    price.appendChild(el('small', '', t('hot.person')));
    foot.appendChild(price);
    var btn = el('button', 'btn btn--accent', t('cta'));
    btn.type = 'button';
    btn.addEventListener('click', function () { openBooking({ tour: tour }); });
    foot.appendChild(btn);
    body.appendChild(foot);
    if (tour.until) body.appendChild(el('p', 'tour__until', t('hot.until', { d: I18N.date(tour.until) })));
    a.appendChild(body);
    return a;
  }

  var toursCache = null; // один запрос на всю страницу (табло, сторис и карточки берут отсюда)
  function loadTours() {
    if (!toursCache) {
      // Без сервера (демо на GitHub Pages) берём туры из статичного tours.json
      // и фильтруем так же, как сервер: только активные и не просроченные.
      var fromFile = function () {
        return fetch('tours.json').then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
          var today = new Date().toISOString().slice(0, 10);
          return list.filter(function (x) { return x.active && (!x.until || x.until >= today); });
        });
      };
      toursCache = fetch('api/tours').then(function (r) { return r.ok ? r.json() : fromFile(); })
        .catch(fromFile)
        .then(function (list) {
          list.forEach(function (x) { if (x.image) x.image = x.image.replace(/^\//, ''); });
          return list;
        })
        .catch(function () { return []; });
    }
    return toursCache;
  }
  // На GitHub Pages нет сервера: заявку отправить некуда, показываем демо-ответ
  var STATIC_HOST = /\.github\.io$/.test(location.hostname);
  function renderTours(container, filter, limit) {
    return loadTours().then(function (list) {
      var items = list.filter(function (x) { return !filter || filter === 'all' || x.country === filter; });
      if (limit) items = items.slice(0, limit);
      container.innerHTML = '';
      if (!items.length) { container.appendChild(el('p', 'empty', t('hot.empty'))); return; }
      items.forEach(function (x) { container.appendChild(tourCard(x)); });
      photos(container);
    });
  }

  // ---- Форма бронирования --------------------------------------------------
  function fillDestSelect(sel) {
    var cur = sel.value;
    sel.innerHTML = '';
    var o = el('option', '', t('f.dest.any')); o.value = ''; sel.appendChild(o);
    DESTINATIONS.forEach(function (d) { var op = el('option', '', t(d.id + '.name')); op.value = d.id; sel.appendChild(op); });
    sel.value = cur;
  }

  // ---- Посадочный талон: форма брони в виде билета ------------------------
  // Справа «корешок», который заполняется по мере ввода, после отправки
  // отрывается и получает штамп «Талон выдан».
  var PLANE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V8.5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z" transform="rotate(90 12 12)"/></svg>';
  function makePass(form) {
    var pass = el('div', 'pass');
    form.parentNode.insertBefore(pass, form);
    pass.appendChild(form);
    var head = el('p', 'pass__head');
    head.innerHTML = PLANE + '<span data-i18n="pass.title"></span><span data-brand></span>';
    form.insertBefore(head, form.firstChild);
    var stub = el('aside', 'pass__stub');
    stub.setAttribute('aria-hidden', 'true');
    stub.innerHTML =
      '<div><span class="pass__lbl" data-i18n="pass.passenger"></span><span class="pass__val" data-p="name">—</span></div>' +
      '<div class="pass__route"><span>TAS</span>' + PLANE + '<span data-p="to">•••</span></div>' +
      '<div class="pass__grid"><div><span class="pass__lbl" data-i18n="pass.date"></span><span class="pass__val" data-p="date">—</span></div>' +
      '<div><span class="pass__lbl" data-i18n="pass.pax"></span><span class="pass__val" data-p="pax">—</span></div></div>' +
      '<div class="pass__barcode"></div>' +
      '<div class="pass__stamp" data-i18n="pass.issued"></div>';
    pass.appendChild(stub);
    I18N.apply(pass);
    var out = {}; stub.querySelectorAll('[data-p]').forEach(function (n) { out[n.dataset.p] = n; });

    function monthLabel(v) { // '2027-01' → 'янв 2027'
      if (!v) return '—';
      var d = new Date(v.length === 7 ? v + '-01T00:00:00' : v + 'T00:00:00');
      if (isNaN(d)) return v;
      var loc = { ru: 'ru-RU', uz: 'uz-Latn-UZ', en: 'en-GB' }[I18N.lang];
      try {
        return v.length === 7 ? d.toLocaleDateString(loc, { month: 'short', year: 'numeric' }) : d.toLocaleDateString(loc, { day: 'numeric', month: 'short' });
      } catch (e) { return v; }
    }
    function update() {
      if (pass.classList.contains('is-issued')) return;
      var f = form.elements;
      var name = (f.name && f.name.value.trim()) || '';
      out.name.textContent = name ? name.toUpperCase() : '—';
      // сменили страну вручную → дата выбранного тура больше не относится к брони
      if (form.dataset.tourDate && f.destination && f.destination.value !== form.dataset.tourCountry) {
        delete form.dataset.tourDate; delete form.dataset.tourCountry;
      }
      var d = DESTINATIONS.filter(function (x) { return f.destination && x.id === f.destination.value; })[0];
      out.to.textContent = d ? d.iata : '•••';
      out.date.textContent = form.dataset.tourDate ? monthLabel(form.dataset.tourDate) : monthLabel(f.date && f.date.value);
      out.pax.textContent = (f.people && f.people.value) || '—';
    }
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    document.addEventListener('langchange', update);
    update();
    return {
      update: update,
      issue: function () {
        pass.classList.add('is-issued');
        setTimeout(function () { pass.classList.remove('is-issued'); update(); }, 4500);
      },
    };
  }

  function bindForm(form) {
    var sel = form.querySelector('select[name=destination]');
    if (sel) { fillDestSelect(sel); document.addEventListener('langchange', function () { fillDestSelect(sel); }); }
    var ticket = makePass(form);
    var status = form.querySelector('.form__status');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = Object.fromEntries(new FormData(form).entries());
      data.lang = I18N.lang;
      if ((data.name || '').trim().length < 2 || (data.phone || '').replace(/\D/g, '').length < 7) {
        status.textContent = t('f.bad'); status.dataset.state = 'err'; return;
      }
      var btn = form.querySelector('button[type=submit]');
      btn.disabled = true; status.textContent = '…'; status.dataset.state = '';
      var send = STATIC_HOST
        ? new Promise(function (ok) { setTimeout(function () { ok({ ok: true, demo: true }); }, 500); })
        : fetch('api/book', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
          .then(function (r) { return r.json().then(function (j) { return { ok: r.ok && j.ok }; }); });
      send
        .then(function (res) {
          if (res.ok) {
            status.textContent = t(res.demo ? 'f.demo' : 'f.ok'); status.dataset.state = 'ok';
            ticket.issue(); // корешок с данными пассажира отрывается, штамп «Талон выдан»
            form.reset(); if (sel) fillDestSelect(sel);
            var tid = form.querySelector('[name=tourId]'); if (tid) tid.value = '';
            delete form.dataset.tourDate; delete form.dataset.tourCountry;
            var lbl = form.querySelector('.form__tour'); if (lbl) lbl.hidden = true;
          } else { status.textContent = t('f.err'); status.dataset.state = 'err'; }
        })
        .catch(function () { status.textContent = t('f.err'); status.dataset.state = 'err'; })
        .then(function () { btn.disabled = false; });
    });
  }

  // Модалка брони (горящие туры) или прокрутка к форме на главной
  function openBooking(opts) {
    opts = opts || {};
    var dlg = document.getElementById('book-dialog');
    var form = dlg ? dlg.querySelector('form') : document.querySelector('#book form');
    if (!form) return;
    var tid = form.querySelector('[name=tourId]');
    var sel = form.querySelector('select[name=destination]');
    var label = form.querySelector('.form__tour');
    if (tid) tid.value = opts.tour ? opts.tour.id : '';
    if (sel) sel.value = opts.tour ? opts.tour.country : (opts.dest || '');
    if (label) {
      label.hidden = !opts.tour;
      label.textContent = opts.tour ? t('f.tour') + ': ' + I18N.pick(opts.tour.title) + ', $' + opts.tour.price : '';
    }
    var st = form.querySelector('.form__status'); if (st) { st.textContent = ''; st.dataset.state = ''; }
    if (opts.tour && opts.tour.date) { form.dataset.tourDate = opts.tour.date; form.dataset.tourCountry = opts.tour.country; }
    else { delete form.dataset.tourDate; delete form.dataset.tourCountry; }
    form.dispatchEvent(new Event('change')); // обновить посадочный талон
    if (dlg) { dlg.showModal(); form.querySelector('input[name=name]').focus(); }
    else {
      jumpTo(document.getElementById('book'), 'end');
      setTimeout(function () { form.querySelector('input[name=name]').focus({ preventScroll: true }); }, 400);
    }
  }

  // Переход по ссылке-якорю сразу, без плавной прокрутки: иначе по дороге
  // проигрываются все анимации (глобус быстро «пролетает» все страны).
  function jumpTo(el, block) {
    if (!el) return;
    var top = el.getBoundingClientRect().top + scrollY;
    if (block === 'end') top += el.offsetHeight - innerHeight;
    window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
    if (el.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
    }
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-book]');
    if (a) { e.preventDefault(); openBooking({ dest: a.getAttribute('data-book') || '' }); return; }
    a = e.target.closest && e.target.closest('a[href*="#"]');
    if (!a || a.target === '_blank') return;
    var url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || url.hash.length < 2) return;
    var el = document.getElementById(url.hash.slice(1));
    if (!el) return;
    e.preventDefault();
    history.replaceState(null, '', url.hash);
    jumpTo(el);
  });

  // Пришли по ссылке вида /#pick с другой страницы: встать точно на место,
  // когда движок уже разметил высоту сцен.
  if (location.hash.length > 1) {
    // иначе при обновлении страницы браузер вернёт старую позицию поверх нашей
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    addEventListener('load', function () {
      var el = document.getElementById(location.hash.slice(1));
      if (el) setTimeout(function () { jumpTo(el); }, 60);
    });
  }

  window.Safar = { photos: photos, renderTours: renderTours, loadTours: loadTours, openBooking: openBooking };

  document.addEventListener('DOMContentLoaded', function () {
    photos();
    document.querySelectorAll('form.booking').forEach(bindForm);
    document.querySelectorAll('[data-year]').forEach(function (e) { e.textContent = new Date().getFullYear(); });
    document.querySelectorAll('[data-phone]').forEach(function (e) {
      e.textContent = SITE.phone; e.href = 'tel:' + SITE.phone.replace(/[^\d+]/g, '');
    });
    document.querySelectorAll('[data-tg]').forEach(function (e) { e.href = 'https://t.me/' + SITE.telegram; });
    document.querySelectorAll('[data-ig]').forEach(function (e) { e.href = 'https://instagram.com/' + SITE.instagram; });
    var dlg = document.getElementById('book-dialog');
    if (dlg) {
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
      dlg.querySelector('.dialog__close').addEventListener('click', function () { dlg.close(); });
    }
    var home = document.getElementById('hot-home');
    if (home) {
      renderTours(home, 'all', 3);
      document.addEventListener('langchange', function () { renderTours(home, 'all', 3); });
    }
  });
})();
