/* Сторис о направлениях, как в Instagram.
   Кружки под глобусом (globe.js) открывают это окно. У каждой страны 3 кадра:
   1) фото или видео страны, 2) коротко о поездке, 3) горящий тур с кнопкой брони.
   Видео: положите public/img/stories/<страна>.mp4 (например turkey.mp4), и оно
   заменит фото на первом кадре. Пока видео нет, показывается фото страны.
   Управление: тап справа/слева, стрелки, Esc; удержание ставит паузу. */
(function () {
  'use strict';
  if (!window.DESTINATIONS || !window.Safar) return;
  var DEST = window.DESTINATIONS;
  var t = function (k, v) { return I18N.t(k, v); };
  var SLIDES = 3, SLIDE_MS = 5000, VIDEO_MAX_MS = 15000;

  // ---- просмотренные (серое кольцо) ------------------------------------------
  var seen = {};
  try { (JSON.parse(localStorage.getItem('storiesSeen') || '[]') || []).forEach(function (id) { seen[id] = 1; }); } catch (e) {}
  function markSeen(id) {
    seen[id] = 1;
    try { localStorage.setItem('storiesSeen', JSON.stringify(Object.keys(seen))); } catch (e) {}
    paintSeen();
  }
  function paintSeen() {
    document.querySelectorAll('.story-dot').forEach(function (b) { b.classList.toggle('is-seen', !!seen[b.dataset.dest]); });
  }
  document.addEventListener('storydots', paintSeen);
  paintSeen();

  // ---- окно ------------------------------------------------------------------
  var dlg = document.createElement('dialog');
  dlg.className = 'story';
  dlg.innerHTML =
    '<div class="story__frame">' +
      '<div class="story__bars"></div>' +
      '<div class="story__head"><span class="story__avatar"><img alt=""></span>' +
        '<span class="story__who"><b></b><small></small></span>' +
        '<button type="button" class="story__close">×</button></div>' +
      '<div class="story__stage"></div>' +
      '<button type="button" class="story__tap story__tap--prev"></button>' +
      '<button type="button" class="story__tap story__tap--next"></button>' +
    '</div>';
  document.body.appendChild(dlg);
  var bars = dlg.querySelector('.story__bars');
  var stage = dlg.querySelector('.story__stage');
  var who = dlg.querySelector('.story__who b');
  var sub = dlg.querySelector('.story__who small');
  var avatar = dlg.querySelector('.story__avatar img');
  var btnClose = dlg.querySelector('.story__close');
  var btnPrev = dlg.querySelector('.story__tap--prev');
  var btnNext = dlg.querySelector('.story__tap--next');
  for (var b = 0; b < SLIDES; b++) bars.appendChild(document.createElement('span')).appendChild(document.createElement('i'));
  var fills = bars.querySelectorAll('i');

  var cur = 0, slide = 0, elapsed = 0, duration = SLIDE_MS, paused = false, raf = 0, last = 0, video = null;

  function labels() {
    dlg.setAttribute('aria-label', t('stories.label'));
    btnClose.setAttribute('aria-label', t('close'));
    btnPrev.setAttribute('aria-label', t('story.prev'));
    btnNext.setAttribute('aria-label', t('story.next'));
  }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function bg(id, src) {
    var im = el('img', 'story__bg ph--' + id); im.alt = ''; im.src = src || '/img/' + id + '.jpg';
    im.onerror = function () { im.removeAttribute('src'); };
    return im;
  }

  function render() {
    var d = DEST[cur], id = d.id, name = t(id + '.name');
    who.textContent = name;
    sub.textContent = t('route.from') + ' · ' + t('route.hours', { h: I18N.lang === 'en' ? d.hours.replace(',', '.') : d.hours });
    avatar.src = '/img/' + id + '.jpg';
    stage.innerHTML = ''; video = null; duration = SLIDE_MS;
    stage.className = 'story__stage story__stage--' + slide;

    if (slide === 0) {
      stage.appendChild(bg(id));
      // видео, если загружено в public/img/stories/
      var v = el('video', 'story__bg');
      v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', '');
      v.src = '/img/stories/' + id + '.mp4';
      v.addEventListener('loadedmetadata', function () {
        if (v !== video) return;
        duration = Math.min(VIDEO_MAX_MS, Math.max(SLIDE_MS, (v.duration || 5) * 1000));
        stage.querySelector('img.story__bg') && stage.querySelector('img.story__bg').remove();
        if (!paused) v.play().catch(function () {});
      });
      v.addEventListener('error', function () { v.remove(); });
      stage.appendChild(v); video = v;
      var cap = el('div', 'story__cap');
      cap.appendChild(el('h2', 'story__title', name));
      cap.appendChild(el('p', 'story__line', t(id + '.line')));
      stage.appendChild(cap);
    } else if (slide === 1) {
      stage.appendChild(bg(id));
      var card = el('div', 'story__card');
      card.appendChild(el('p', 'story__kicker', t('story.facts')));
      [['story.where', t(id + '.place')],
       ['story.flight', 'TAS → ' + (d.iata || '') + ' · ' + t('route.hours', { h: I18N.lang === 'en' ? d.hours.replace(',', '.') : d.hours })],
       ['story.season', t(id + '.season').replace(/^[^:]+:\s*/, '')]].forEach(function (r) {
        var row = el('div', 'story__fact');
        row.appendChild(el('span', '', t(r[0])));
        row.appendChild(el('b', '', r[1]));
        card.appendChild(row);
      });
      stage.appendChild(card);
    } else {
      var box = el('div', 'story__card story__card--deal');
      stage.appendChild(bg(id));
      stage.appendChild(box);
      Safar.loadTours().then(function (list) {
        if (DEST[cur].id !== id || slide !== 2) return;
        var tour = list.filter(function (x) { return x.country === id; })
          .sort(function (a, b) { return a.price - b.price; })[0];
        box.appendChild(el('p', 'story__kicker', t(tour ? 'story.deal' : 'story.nodeal')));
        if (tour) {
          if (tour.image) { var im = stage.querySelector('img.story__bg'); if (im) im.src = tour.image; }
          box.appendChild(el('h3', 'story__deal-title', I18N.pick(tour.title)));
          box.appendChild(el('p', 'story__deal-meta', [tour.hotel, t('hot.nights', { n: tour.nights }), t('hot.from', { d: I18N.date(tour.date) })].filter(Boolean).join(' · ')));
          var pr = el('p', 'story__price');
          if (tour.oldPrice > tour.price) pr.appendChild(el('s', '', '$' + tour.oldPrice));
          pr.appendChild(el('b', '', '$' + tour.price));
          pr.appendChild(el('small', '', t('hot.person')));
          box.appendChild(pr);
        } else {
          box.appendChild(el('p', 'story__deal-meta', t('story.nodeal.p')));
        }
        var go = el('button', 'btn btn--accent story__cta', t('cta'));
        go.type = 'button';
        go.addEventListener('click', function () {
          dlg.close();
          Safar.openBooking(tour ? { tour: tour } : { dest: id });
        });
        box.appendChild(go);
      });
    }
    fills.forEach(function (f, k) { f.style.width = k < slide ? '100%' : '0%'; });
    elapsed = 0;
  }

  function go(country, s) {
    cur = country; slide = s;
    markSeen(DEST[cur].id);
    if (window.SafarGlobe) window.SafarGlobe.scrollToDest(cur); // глобус за окном летит туда же
    render();
  }
  function next() {
    if (slide < SLIDES - 1) { slide++; render(); }
    else if (cur < DEST.length - 1) go(cur + 1, 0);
    else dlg.close();
  }
  function prev() {
    if (elapsed > 900 || slide === 0 && cur === 0) { render(); return; } // в начало кадра
    if (slide > 0) { slide--; render(); }
    else go(cur - 1, SLIDES - 1);
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    var dt = Math.min(500, now - last); last = now; // редкие кадры на слабых телефонах не тормозят сторис
    if (paused || document.hidden) return;
    elapsed += dt;
    fills[slide].style.width = Math.min(100, elapsed / duration * 100) + '%';
    if (elapsed >= duration) next();
  }

  function open(i) {
    labels();
    if (!dlg.open) dlg.showModal();
    paused = false; dlg.classList.remove('is-paused');
    go(i, 0);
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(tick);
  }
  dlg.addEventListener('close', function () {
    cancelAnimationFrame(raf);
    if (video) video.pause();
    stage.innerHTML = '';
  });

  btnClose.addEventListener('click', function () { dlg.close(); });
  btnNext.addEventListener('click', function () { if (!held) next(); });
  btnPrev.addEventListener('click', function () { if (!held) prev(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); }); // клик по фону
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    if (e.key === ' ') { e.preventDefault(); setPaused(!paused); }
  });

  // Удержание пальцем или мышью ставит паузу, как в Instagram
  var holdTimer = 0, held = false;
  function setPaused(v) {
    paused = v; dlg.classList.toggle('is-paused', v);
    if (video) { if (v) video.pause(); else video.play().catch(function () {}); }
  }
  [btnPrev, btnNext].forEach(function (btn) {
    btn.addEventListener('pointerdown', function () {
      held = false;
      holdTimer = setTimeout(function () { held = true; setPaused(true); }, 220);
    });
    btn.addEventListener('pointerup', function () {
      clearTimeout(holdTimer);
      if (held) { setPaused(false); setTimeout(function () { held = false; }, 0); }
    });
    btn.addEventListener('pointerleave', function () { clearTimeout(holdTimer); if (held) { setPaused(false); held = false; } });
  });

  // Свайп вниз на телефоне закрывает
  var sy = null;
  dlg.addEventListener('touchstart', function (e) { sy = e.touches[0].clientY; }, { passive: true });
  dlg.addEventListener('touchend', function (e) {
    if (sy != null && e.changedTouches[0].clientY - sy > 90) dlg.close();
    sy = null;
  });
  // Пока сторис открыты, страница под ними не прокручивается
  dlg.addEventListener('wheel', function (e) { e.preventDefault(); }, { passive: false });
  dlg.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });

  document.addEventListener('langchange', function () { if (dlg.open) { labels(); render(); } });

  window.SafarStories = { open: open };
})();
