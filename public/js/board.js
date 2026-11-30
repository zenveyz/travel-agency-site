/* Табло вылетов под каждой страной на глобусе.
   Строки берутся из горящих туров (админка → /api/tours) этой страны.
   Когда страна появляется, буквы «перещёлкиваются», как на табло в аэропорту.
   Клик по строке открывает бронь с этим туром. */
(function () {
  'use strict';
  var panels = Array.prototype.slice.call(document.querySelectorAll('.dest-panel[data-dest]'));
  if (!panels.length || !window.Safar) return;
  var t = function (k, v) { return I18N.t(k, v); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MAX_ROWS = 3;
  var GLYPHS = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';

  function destOf(id) { return DESTINATIONS.filter(function (d) { return d.id === id; })[0] || {}; }
  function ddmm(iso) { return iso ? iso.slice(8, 10) + '.' + iso.slice(5, 7) : '--.--'; }

  // Текст ячейки → «флажки» по одной букве
  function flaps(text) {
    var wrap = document.createElement('span');
    wrap.className = 'board__cell';
    wrap.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < text.length; i++) {
      var s = document.createElement('span');
      s.className = text[i] === ' ' ? 'flap flap--sp' : 'flap';
      s.textContent = text[i] === ' ' ? ' ' : text[i];
      wrap.appendChild(s);
    }
    return wrap;
  }

  function row(cells, label, onClick) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'board__row';
    b.setAttribute('aria-label', label);
    cells.forEach(function (c) { b.appendChild(flaps(c)); });
    b.addEventListener('click', onClick);
    return b;
  }

  function build() {
    Safar.loadTours().then(function (list) {
      panels.forEach(function (p) {
        var id = p.dataset.dest, d = destOf(id), code = d.iata || '???';
        var box = p.querySelector('.board');
        if (!box) { box = document.createElement('div'); box.className = 'board'; p.appendChild(box); }
        box.innerHTML = '';
        var title = document.createElement('p'); title.className = 'board__title'; title.textContent = t('board.title');
        box.appendChild(title);
        var head = document.createElement('div'); head.className = 'board__head'; head.setAttribute('aria-hidden', 'true');
        ['board.flight', 'board.date', 'board.nights', 'board.price'].forEach(function (k) {
          var s = document.createElement('span'); s.textContent = t(k); head.appendChild(s);
        });
        box.appendChild(head);

        var tours = list.filter(function (x) { return x.country === id; })
          .sort(function (a, b) { return (a.date || '').localeCompare(b.date || ''); })
          .slice(0, MAX_ROWS);
        if (tours.length) {
          tours.forEach(function (tour) {
            var label = [t(id + '.name'), I18N.pick(tour.title), t('hot.from', { d: I18N.date(tour.date) }),
              t('hot.nights', { n: tour.nights }), '$' + tour.price].join(', ');
            box.appendChild(row(['TAS ' + code, ddmm(tour.date), String(tour.nights), '$' + tour.price], label,
              function () { Safar.openBooking({ tour: tour }); }));
          });
        } else {
          box.appendChild(row(['TAS ' + code, '--.--', '-', '?'], t('board.ask'),
            function () { Safar.openBooking({ dest: id }); }));
          var note = document.createElement('p'); note.className = 'board__note'; note.textContent = t('board.ask');
          box.appendChild(note);
        }
        if (p.getAttribute('aria-hidden') === 'false') flip(p);
      });
    });
  }

  // Перещёлкивание: каждая буква крутит случайные символы и встаёт на место по очереди
  var running = new WeakMap();
  function flip(panel) {
    if (reduce) return;
    var cells = panel.querySelectorAll('.board__row .flap:not(.flap--sp)');
    if (!cells.length) return;
    var jobs = Array.prototype.map.call(cells, function (el, n) {
      return { el: el, fin: el.dataset.fin || (el.dataset.fin = el.textContent), stop: 220 + n * 28 + Math.random() * 160 };
    });
    var prev = running.get(panel); if (prev) cancelAnimationFrame(prev);
    var t0 = performance.now(), last = 0;
    (function tick(now) {
      var left = 1;
      if (now - last > 45) {
        last = now; left = 0;
        jobs.forEach(function (j) {
          if (now - t0 >= j.stop) { j.el.textContent = j.fin; return; }
          left++;
          j.el.textContent = /\d/.test(j.fin) ? String(Math.floor(Math.random() * 10))
            : /[A-Z]/.test(j.fin) ? GLYPHS[Math.floor(Math.random() * 23)] : j.fin;
        });
      }
      if (left) running.set(panel, requestAnimationFrame(tick));
      else running.delete(panel);
    })(t0);
  }

  // Страна появилась на экране → перещёлкнуть её табло
  var mo = new MutationObserver(function (list) {
    list.forEach(function (m) {
      if (m.target.getAttribute('aria-hidden') === 'false' && m.oldValue !== 'false') flip(m.target);
    });
  });
  panels.forEach(function (p) { mo.observe(p, { attributes: true, attributeFilter: ['aria-hidden'], attributeOldValue: true }); });

  build();
  document.addEventListener('langchange', build);
})();
