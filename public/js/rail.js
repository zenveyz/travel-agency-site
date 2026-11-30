/* Лента «Куда полетим?»: кроме прокрутки колёсиком её можно тянуть мышкой
   (и пальцем в сторону). Перетаскивание двигает саму прокрутку страницы,
   поэтому колёсико и мышь всегда показывают одно и то же место ленты. */
(function () {
  'use strict';
  var act = document.getElementById('pick');
  if (!act) return;
  var stage = act.querySelector('[data-sc-stage]');
  var rail = act.querySelector('[data-sc-pan]');
  var extra = parseFloat(rail.getAttribute('data-sc-pan')) || 0;

  // Сколько пикселей прокрутки страницы соответствует 1 px сдвига ленты
  function ratio() {
    var travel = act.offsetHeight - innerHeight;
    var over = (rail.scrollWidth - innerWidth) * (1 + extra);
    return over > 0 ? travel / over : 0;
  }

  var drag = null, moved = false, lastX = 0, lastT = 0, vel = 0, raf = 0;

  stage.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || e.target.closest('a, button, input, select, textarea')) return;
    cancelAnimationFrame(raf);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, axis: e.pointerType === 'mouse' ? 'x' : null };
    moved = false; lastX = e.clientX; lastT = performance.now(); vel = 0;
  });

  stage.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.axis) { // палец: решаем, горизонталь это или обычная прокрутка
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (drag.axis === 'y') { drag = null; return; }
    }
    if (!moved && Math.abs(dx) > 4) {
      moved = true; act.classList.add('is-dragging');
      try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    }
    if (!moved) return;
    var step = e.clientX - lastX;
    var now = performance.now();
    vel = 0.8 * vel + 0.2 * (step / Math.max(1, now - lastT));
    lastX = e.clientX; lastT = now;
    window.scrollBy({ top: -step * ratio(), behavior: 'instant' });
    e.preventDefault();
  });

  function end(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    drag = null;
    act.classList.remove('is-dragging');
    if (!moved || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Инерция после отпускания
    var v = vel * 16;
    (function glide() {
      if (Math.abs(v) < 0.4) return;
      window.scrollBy({ top: -v * ratio(), behavior: 'instant' });
      v *= 0.92;
      raf = requestAnimationFrame(glide);
    })();
  }
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('lostpointercapture', end);
  addEventListener('wheel', function () { cancelAnimationFrame(raf); }, { passive: true });

  // Клик после перетаскивания не должен открывать ссылку
  stage.addEventListener('click', function (e) {
    if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
  }, true);
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); });
})();
