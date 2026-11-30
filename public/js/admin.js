/* Админка: вход по паролю, редактирование горящих туров, просмотр заявок. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var token = sessionStorage.getItem('adm') || '';
  var tours = [], sel = -1, dirty = false;
  var COUNTRY = { turkey: 'Турция', egypt: 'Египет', uae: 'ОАЭ', thailand: 'Таиланд', malaysia: 'Малайзия', maldives: 'Мальдивы' };

  function api(method, url, body) {
    return fetch(url, {
      method: method,
      headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}),
      body: body ? JSON.stringify(body) : undefined,
    }).then(function (r) {
      if (r.status === 401 && url !== '/api/admin/login') { logout(); throw new Error('auth'); }
      return r.json().then(function (j) { if (!r.ok) throw Object.assign(new Error('http'), { body: j }); return j; });
    });
  }

  function msg(text, ok) { var m = $('#msg'); m.textContent = text; m.className = 'msg ' + (ok ? 'ok' : 'err'); }
  function setDirty(v) { dirty = v; $('#dirty').hidden = !v; }
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  // ---- вход ----------------------------------------------------------------
  $('#login').addEventListener('submit', function (e) {
    e.preventDefault();
    api('POST', '/api/admin/login', { password: e.target.password.value })
      .then(function (j) { token = j.token; sessionStorage.setItem('adm', token); start(); })
      .catch(function (err) {
        $('#login-msg').textContent = err.body && err.body.error === 'rate' ? 'Слишком много попыток, подождите 15 минут.' : 'Неверный пароль.';
      });
  });
  function logout() { token = ''; sessionStorage.removeItem('adm'); $('#app').hidden = true; $('#login').hidden = false; }
  $('#logout').addEventListener('click', logout);

  function start() {
    $('#login').hidden = true; $('#app').hidden = false;
    api('GET', '/api/admin/tours').then(function (list) { tours = list; sel = -1; drawList(); showEdit(); setDirty(false); }).catch(function () {});
  }

  // ---- вкладки -------------------------------------------------------------
  document.querySelectorAll('[data-tab]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-tab]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $('#tab-tours').hidden = b.dataset.tab !== 'tours';
      $('#tab-bookings').hidden = b.dataset.tab !== 'bookings';
      if (b.dataset.tab === 'bookings') loadBookings();
    });
  });

  // ---- список туров --------------------------------------------------------
  function drawList() {
    var box = $('#list'); box.innerHTML = '';
    if (!tours.length) { var p = document.createElement('p'); p.className = 'hint'; p.textContent = 'Туров пока нет.'; box.appendChild(p); }
    tours.forEach(function (t, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'item' + (t.active ? '' : ' off');
      b.setAttribute('aria-current', String(i === sel));
      var im;
      if (t.image) { im = document.createElement('img'); im.src = t.image; im.alt = ''; }
      else { im = document.createElement('span'); im.className = 'noimg'; }
      var tx = document.createElement('span');
      var bb = document.createElement('b'); bb.textContent = (t.title && t.title.ru) || '(без названия)';
      var sm = document.createElement('small');
      sm.textContent = (COUNTRY[t.country] || t.country) + ' · $' + (t.price || 0) + (t.active ? '' : ' · скрыт');
      tx.appendChild(bb); tx.appendChild(sm);
      b.appendChild(im); b.appendChild(tx);
      b.addEventListener('click', function () { sel = i; drawList(); showEdit(); });
      box.appendChild(b);
    });
  }

  // ---- форма тура ----------------------------------------------------------
  var form = $('#edit');
  function get(o, k) { return k.split('.').reduce(function (a, p) { return a ? a[p] : undefined; }, o); }
  function put(o, k, v) {
    var parts = k.split('.'); var last = parts.pop();
    var tgt = parts.reduce(function (a, p) { return (a[p] = a[p] || {}); }, o);
    tgt[last] = v;
  }
  function showEdit() {
    var t = tours[sel];
    form.hidden = !t; $('#empty-hint').hidden = !!t;
    if (!t) return;
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      var v = get(t, el.name);
      if (el.type === 'checkbox') el.checked = !!v; else el.value = v == null ? '' : v;
    });
    $('#preview').src = t.image || '';
    $('#preview').style.visibility = t.image ? 'visible' : 'hidden';
  }
  form.addEventListener('input', function (e) {
    var el = e.target, t = tours[sel]; if (!t || !el.name) return;
    var v = el.type === 'checkbox' ? el.checked : (el.type === 'number' || el.name === 'stars') ? Number(el.value) : el.value;
    put(t, el.name, v); setDirty(true); drawList();
  });

  document.querySelectorAll('.lang-tabs [data-l]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.lang-tabs [data-l]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      document.querySelectorAll('.lang-pane').forEach(function (p) { p.hidden = p.dataset.pane !== b.dataset.l; });
    });
  });

  function blank() {
    var d = new Date(); var iso = function (x) { return x.toISOString().slice(0, 10); };
    var dep = new Date(d.getTime() + 14 * 864e5), until = new Date(d.getTime() + 10 * 864e5);
    return { id: 't-' + Date.now().toString(36), country: 'turkey', title: { ru: '', uz: '', en: '' }, text: { ru: '', uz: '', en: '' },
      hotel: '', stars: 4, nights: 7, meals: 'AI', date: iso(dep), until: iso(until), price: 0, oldPrice: 0, image: '', active: true };
  }
  $('#add').addEventListener('click', function () { tours.unshift(blank()); sel = 0; drawList(); showEdit(); setDirty(true); form.querySelector('[name="title.ru"]').focus(); });
  $('#dup').addEventListener('click', function () {
    var c = JSON.parse(JSON.stringify(tours[sel])); c.id = 't-' + Date.now().toString(36);
    tours.splice(sel + 1, 0, c); sel = sel + 1; drawList(); showEdit(); setDirty(true);
  });
  $('#del').addEventListener('click', function () {
    var t = tours[sel]; if (!t) return;
    if (!confirm('Удалить тур «' + ((t.title && t.title.ru) || t.id) + '»? После «Сохранить» вернуть нельзя.')) return;
    tours.splice(sel, 1); sel = -1; drawList(); showEdit(); setDirty(true);
  });

  // ---- фото ----------------------------------------------------------------
  $('#file').addEventListener('change', function (e) {
    var f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { msg('Фото больше 5 МБ. Сожмите его (например, на squoosh.app).'); return; }
    var rd = new FileReader();
    rd.onload = function () {
      msg('Загружаю фото…', true);
      api('POST', '/api/admin/upload', { data: rd.result }).then(function (j) {
        tours[sel].image = j.url; form.image.value = j.url; showEdit(); drawList(); setDirty(true); msg('Фото загружено. Не забудьте сохранить.', true);
      }).catch(function () { msg('Не удалось загрузить фото (нужен JPG, PNG или WEBP).'); });
    };
    rd.readAsDataURL(f);
  });
  $('#no-photo').addEventListener('click', function () { if (!tours[sel]) return; tours[sel].image = ''; showEdit(); drawList(); setDirty(true); });

  // ---- сохранить -----------------------------------------------------------
  $('#save').addEventListener('click', function () {
    var bad = tours.filter(function (t) { return !t.title || !t.title.ru || !t.price; });
    if (bad.length) { msg('У каждого тура должны быть название (RU) и цена.'); return; }
    $('#save').disabled = true;
    api('PUT', '/api/admin/tours', tours)
      .then(function (j) { tours = j.tours; drawList(); showEdit(); setDirty(false); msg('Сохранено. Сайт уже обновился.', true); })
      .catch(function () { msg('Ошибка сохранения.'); })
      .then(function () { $('#save').disabled = false; });
  });

  // ---- telegram и заявки ---------------------------------------------------
  $('#tg-test').addEventListener('click', function () {
    api('POST', '/api/admin/tg-test').then(function (j) {
      if (!j.configured) alert('Telegram не настроен: заполните TG_BOT_TOKEN и TG_CHAT_ID в .env и перезапустите сервер.');
      else alert(j.ok ? 'Готово! Проверьте Telegram.' : 'Telegram ответил ошибкой. Проверьте токен и chat id (подробности в окне сервера).');
    }).catch(function () {});
  });
  function loadBookings() {
    api('GET', '/api/admin/bookings').then(function (list) {
      var tb = $('#bookings'); tb.innerHTML = '';
      if (!list.length) { var tr0 = tb.insertRow(); var c = tr0.insertCell(); c.colSpan = 7; c.textContent = 'Заявок пока нет.'; return; }
      list.forEach(function (b) {
        var tr = tb.insertRow();
        var tour = b.tourId ? tours.find(function (t) { return t.id === b.tourId; }) : null;
        [new Date(b.at).toLocaleString('ru-RU'), b.name, b.phone + (b.contact ? '\n' + b.contact : ''),
          tour ? (tour.title.ru || tour.id) : (COUNTRY[b.destination] || b.destination || '—'),
          b.date || '—', b.people || '—', b.comment || ''].forEach(function (v) {
          var td = tr.insertCell(); td.textContent = v; td.style.whiteSpace = 'pre-line';
        });
      });
    }).catch(function () {});
  }

  if (token) start();
})();
