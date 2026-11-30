/* Глобус-навигация (сигнатурный ход сайта).
   Прокрутка акта #route поворачивает планету к каждому направлению и рисует
   дугу перелёта из Ташкента. Клик по точке страны прокручивает к ней.
   Зависимости (CDN): d3, topojson-client, world-atlas. */
(function () {
  'use strict';

  var act = document.getElementById('route');
  var canvas = document.getElementById('globe');
  if (!act || !canvas || !window.d3) return;

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ctx = canvas.getContext('2d');
  var DEST = window.DESTINATIONS;
  var HOME = window.SITE.home.lonlat;
  var panels = Array.prototype.slice.call(document.querySelectorAll('.dest-panel'));
  var heroCopy = document.querySelector('.hero-copy');

  // Фото страны: одно на направление, лежат друг на друге в .route-photo
  var photoBox = document.querySelector('.route-photo');
  var photoImgs = [];
  if (photoBox) {
    photoImgs = DEST.map(function (d) {
      var im = new Image();
      im.alt = ''; im.decoding = 'async';
      im.className = 'route-photo__img ph--' + d.id;
      im.onerror = function () { im.removeAttribute('src'); im.classList.add('is-empty'); };
      im.src = '/img/' + d.id + '.jpg';
      photoBox.appendChild(im);
      return im;
    });
  }
  var shownPhoto = -1;
  var photoVis = 0;                              // 0…1, плавно догоняет цель
  var panelVis = DEST.map(function () { return 0; });
  var heroVis = 1;

  // Доля прокрутки: интро, затем направления. Мальдивы (пик) длиннее.
  var INTRO = 0.1;
  var weights = DEST.map(function (d) { return d.id === 'maldives' ? 1.6 : 1; });
  var wsum = weights.reduce(function (a, b) { return a + b; }, 0);
  var bounds = []; var acc = INTRO;
  weights.forEach(function (w) { var len = (1 - INTRO) * w / wsum; bounds.push([acc, acc + len]); acc += len; });

  var css = getComputedStyle(document.documentElement);
  var C = {
    ocean1: css.getPropertyValue('--globe-ocean-1').trim() || '#bfeaf0',
    ocean2: css.getPropertyValue('--globe-ocean-2').trim() || '#69c3d1',
    land: css.getPropertyValue('--globe-land').trim() || '#f7efe0',
    landLine: css.getPropertyValue('--globe-land-line').trim() || '#d9c9ab',
    hot: css.getPropertyValue('--sc-accent').trim() || '#ff6b4a',
    ink: css.getPropertyValue('--sc-ink').trim() || '#0e2a33',
    soft: css.getPropertyValue('--globe-soft').trim() || '#9fd9c4',
  };

  var projection = d3.geoOrthographic().clipAngle(90).precision(0.4);
  var path = d3.geoPath(projection, ctx);
  var graticule = d3.geoGraticule10();
  var land = null, countries = null;
  var W = 0, H = 0, R = 0, dpr = 1;

  // Текущий и целевой поворот
  var rot = [-HOME[0] + 40, -20, 0];
  var spin = 0;
  var scaleK = 1, scaleTarget = 1;
  var markers = [];
  var PEAK_ZOOM = 1.08;
  var FLIGHT_MS = 1500;
  // Прямой перелёт по клику: страница прыгает к стране без перелистывания
  // остальных, глобус сам поворачивается, самолёт летит по времени.
  var flight = null; // { i, start, y }

  function resize() {
    var box = canvas.parentElement.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = box.width; H = box.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    // Глобус всегда целиком внутри своей колонки (с учётом приближения на пике)
    R = Math.min(W, H) * 0.44 / PEAK_ZOOM;
  }

  function progress() {
    var r = act.getBoundingClientRect();
    var travel = r.height - innerHeight;
    return travel > 0 ? Math.min(1, Math.max(0, -r.top / travel)) : 0;
  }
  var clamp01 = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var ease = function (x) { x = clamp01(x); return x * x * (3 - 2 * x); };

  function focusOf(i) { return d3.geoInterpolate(HOME, DEST[i].lonlat)(0.62); }
  function rotFor(ll) { return [-ll[0], -ll[1] * 0.85, 0]; }
  function lerpAngle(a, b, t) {
    var d = ((b - a + 540) % 360) - 180;
    return a + d * t;
  }

  // Состояние кадра из прогресса
  function stateAt(p) {
    if (p < INTRO) {
      var k = ease(p / INTRO);
      var homeRot = rotFor(HOME);
      return { i: -1, t: 0, target: [homeRot[0] + 40 * (1 - k), lerpAngle(-20, homeRot[1], k), 0], idle: 1 - k, zoom: 1 };
    }
    for (var i = 0; i < bounds.length; i++) {
      var b = bounds[i];
      if (p <= b[1] || i === bounds.length - 1) {
        var t = clamp01((p - b[0]) / (b[1] - b[0]));
        var from = i === 0 ? rotFor(HOME) : rotFor(focusOf(i - 1));
        var to = rotFor(focusOf(i));
        var k2 = ease(t / 0.35);
        var isPeak = DEST[i].id === 'maldives';
        return {
          i: i, t: t,
          target: [lerpAngle(from[0], to[0], k2), from[1] + (to[1] - from[1]) * k2, 0],
          idle: 0,
          zoom: isPeak ? 1 + (PEAK_ZOOM - 1) * ease((t - 0.25) / 0.5) : 1,
        };
      }
    }
  }

  function drawArc(a, b, amount, color, width, plane) {
    if (amount <= 0) return;
    var interp = d3.geoInterpolate(a, b);
    var n = 64, pts = [];
    for (var s = 0; s <= n * amount; s++) pts.push(interp(s / n));
    if (amount < 1) pts.push(interp(amount));
    ctx.beginPath();
    path({ type: 'LineString', coordinates: pts });
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(plane ? [] : [3, 5]);
    ctx.stroke(); ctx.setLineDash([]);
    if (plane && amount < 1) {
      var head = interp(amount), prev = interp(Math.max(0, amount - 0.02));
      var p1 = projection(head), p0 = projection(prev);
      if (d3.geoDistance(head, invRot()) < Math.PI / 2 && p1 && p0) {
        var ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
        ctx.save(); ctx.translate(p1[0], p1[1]); ctx.rotate(ang);
        ctx.fillStyle = C.ink;
        ctx.beginPath(); // простой силуэт самолёта
        ctx.moveTo(9, 0); ctx.lineTo(-6, -2); ctx.lineTo(-9, -8); ctx.lineTo(-11, -8); ctx.lineTo(-9, -1.5);
        ctx.lineTo(-12, -1.2); ctx.lineTo(-14, -4); ctx.lineTo(-15, -4); ctx.lineTo(-14, 0);
        ctx.lineTo(-15, 4); ctx.lineTo(-14, 4); ctx.lineTo(-12, 1.2); ctx.lineTo(-9, 1.5);
        ctx.lineTo(-11, 8); ctx.lineTo(-9, 8); ctx.lineTo(-6, 2); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
  }
  function invRot() { var r = projection.rotate(); return [-r[0], -r[1]]; }
  function visible(ll) { return d3.geoDistance(ll, invRot()) < Math.PI / 2 - 0.05; }

  function dot(ll, r, fill, ring) {
    if (!visible(ll)) return null;
    var p = projection(ll);
    if (ring) { ctx.beginPath(); ctx.arc(p[0], p[1], r + ring, 0, 7); ctx.fillStyle = fill + '33'; ctx.fill(); }
    ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
    return p;
  }
  // Подписи-плашки у точек. Сторона подписи подобрана так, чтобы соседние
  // страны (Турция/Египет, Таиланд/Малайзия) не налезали друг на друга.
  var TAG_SIDE = { home: 'n', turkey: 'n', egypt: 'w', uae: 's', thailand: 'n', malaysia: 'e', maldives: 's' };
  var tagK = DEST.map(function () { return 0; }); // 0 = маленькая, 1 = крупная (выбранная)
  var hoverI = -1;

  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  // k: 0…1 насколько подпись «выбрана» (растёт и становится коралловой)
  // на маленьком глобусе (телефон) подписи компактнее, чтобы всем хватило места
  function tagScale() { return Math.max(0.8, Math.min(1, R / 200)); }
  function tagFont(k, home) {
    var sc = tagScale();
    var fs = (home ? 12 : 11 + 6 * k) * sc;
    return { fs: fs, sc: sc, css: (home || k > 0.5 ? '800 ' : '700 ') + fs.toFixed(1) + 'px Manrope, system-ui, sans-serif' };
  }
  // где встанет подпись с этой стороны точки: [x0, y0, x1, y1]
  function tagBox(p, text, side, k, home) {
    var f = tagFont(k, home), sc = f.sc;
    ctx.font = f.css;
    var tw = ctx.measureText(text).width;
    var padX = (7 + 3 * k) * sc, h = f.fs + (8 + 3 * k) * sc, w = tw + padX * 2;
    var gap = (home ? 8 : 7 + 5 * k) * sc + h / 2;
    var cx = p[0], cy = p[1];
    if (side === 'n') cy -= gap; else if (side === 's') cy += gap;
    else if (side === 'e') cx += gap - h / 2 + w / 2; else if (side === 'w') cx -= gap - h / 2 + w / 2;
    return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
  }
  function overlaps(a, list, self) { // self: своя точка, на неё подпись может заходить
    return list.some(function (b) { return b.own !== self && a[0] < b[2] + 3 && a[2] > b[0] - 3 && a[1] < b[3] + 3 && a[3] > b[1] - 3; });
  }
  function tag(p, text, side, k, home) {
    if (!p) return null;
    var f = tagFont(k, home);
    var r = tagBox(p, text, side, k, home);
    ctx.font = f.css;
    var x = r[0], y = r[1], w = r[2] - r[0], h = r[3] - r[1];
    var cx = x + w / 2, cy = y + h / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(14,42,51,.18)'; ctx.shadowBlur = 6 + 8 * k; ctx.shadowOffsetY = 2 + 2 * k;
    rrect(x, y, w, h, h / 2);
    ctx.fillStyle = home ? C.ink : 'rgba(255,255,255,.94)'; ctx.fill();
    ctx.restore();
    if (k > 0.01) { // коралловая заливка проявляется у выбранной
      ctx.globalAlpha = k; rrect(x, y, w, h, h / 2); ctx.fillStyle = C.hot; ctx.fill(); ctx.globalAlpha = 1;
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = home || k > 0.5 ? '#fff' : C.ink;
    ctx.fillText(text, cx, cy + 0.5);
    ctx.textBaseline = 'alphabetic';
    return [x, y, x + w, y + h];
  }

  var lastT = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    var r = act.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    var dt = Math.min(64, now - lastT);          // для вращения глобуса
    var dtS = Math.min(400, now - lastT); lastT = now; // для плавных появлений: реальное время, даже при редких кадрах

    var p = progress();
    var s = stateAt(p);
    // Пользователь сам прокрутил после клика: отдаём управление прокрутке
    if (flight && Math.abs(scrollY - flight.y) > 60) flight = null;
    var fk = flight ? (now - flight.start) / FLIGHT_MS : 1;
    if (flight && fk >= 1.4) flight = null;
    if (flight) s.t = Math.max(0, Math.min(s.t, 0.12 + 0.5 * ease(fk))); // дуга и панель идут по времени
    if (!reduce) spin += dt * 0.006 * s.idle;
    var target = [s.target[0] + spin * s.idle, s.target[1], 0];
    var k = reduce ? 1 : 1 - Math.pow(1 - (flight ? 0.07 : 0.12), dt / 16.7);
    rot[0] = lerpAngle(rot[0], target[0], k);
    rot[1] = rot[1] + (target[1] - rot[1]) * k;
    scaleTarget = s.zoom; scaleK += (scaleTarget - scaleK) * k;
    if (s.idle === 0) spin = 0;

    // Панели и заголовок героя
    if (heroCopy) {
      var hWant = 1 - ease((p - 0.03) / (INTRO - 0.03));
      heroVis += (hWant - heroVis) * (reduce ? 1 : 1 - Math.exp(-dtS / 200));
      var h = heroVis;
      heroCopy.style.opacity = h.toFixed(3); heroCopy.style.transform = 'translateY(' + (-20 * (1 - h)).toFixed(2) + 'px)';
      heroCopy.style.visibility = h < 0.02 ? 'hidden' : 'visible';
    }
    // Прокрутка задаёт только ЦЕЛЬ (показать / скрыть), а само движение идёт
    // по времени с мягким затуханием. Так рывки колёсика не видны.
    var soft = function (tau) { return reduce ? 1 : 1 - Math.exp(-dtS / tau); };
    var cur = flight ? flight.i : s.i;
    panels.forEach(function (el, i) {
      var want = 0;
      if (i === s.i) {
        var last = i === panels.length - 1;
        want = (s.t > 0.26 && (last || s.t < 0.9)) ? 1 : 0;   // текст после фото
      }
      if (flight && i === flight.i) want = now - flight.start > 520 ? 1 : 0;
      if (flight && i !== flight.i) want = 0;
      if (heroVis > 0.12) want = 0; // сначала уходит приветствие, потом появляется страна
      var v = panelVis[i] = panelVis[i] + (want - panelVis[i]) * soft(want ? 260 : 160);
      var o = v < 0.002 ? 0 : v;
      el.style.opacity = o;
      el.style.transform = 'translateY(' + ((1 - o) * 14).toFixed(2) + 'px)';
      el.style.visibility = o < 0.02 ? 'hidden' : 'visible';
      el.setAttribute('aria-hidden', o < 0.5 ? 'true' : 'false');
    });
    act.style.setProperty('--route-i', s.i);
    navBtns.forEach(function (b, i) { b.setAttribute('aria-current', String(i === s.i)); });

    // Подписи на глобусе: выбранная плавно растёт, под мышкой чуть подрастает
    tagK.forEach(function (k, i) {
      var want = i === cur ? 1 : i === hoverI ? 0.3 : 0;
      tagK[i] = k + (want - k) * soft(want > k ? 220 : 180);
    });

    // Фото: открывается один раз, когда самолёт подлетает к первой стране,
    // дальше остаётся открытым, а снимки стран плавно сменяют друг друга.
    var photoWant = cur >= 0 && (cur > 0 || flight || s.t > 0.14) && heroVis < 0.5 ? 1 : 0;
    photoVis += (photoWant - photoVis) * soft(photoWant ? 420 : 260);

    draw(s);
    revealPhoto(cur, photoVis);
  }

  // Мягкое раскрытие: размытый «свет» расходится от стороны глобуса,
  // карточка проявляется и чуть приближается. Без жёсткого края.
  var FEATHER = 220;   // ширина размытого края, px
  var maskOrigin = null;
  function revealPhoto(i, vis) {
    if (!photoBox) return;
    if (i >= 0 && i !== shownPhoto) {
      // смена страны: снимки плавно перетекают друг в друга (CSS transition);
      // если карточка была закрыта, фото сразу на месте и только мягко приближается
      var instant = photoBox.style.visibility !== 'visible'; // карточка была скрыта
      photoBox.classList.toggle('is-instant', instant);
      photoImgs.forEach(function (im, k) { im.classList.toggle('is-on', k === i); });
      shownPhoto = i;
      if (instant) {
        void photoBox.offsetWidth; // применить стили без перехода прямо сейчас
        requestAnimationFrame(function () { requestAnimationFrame(function () { photoBox.classList.remove('is-instant'); }); });
      }
    }
    if (vis <= 0.003) {
      if (photoBox.style.visibility !== 'hidden') photoBox.style.visibility = 'hidden';
      maskOrigin = null;
      return;
    }
    photoBox.style.visibility = 'visible';
    var box = photoBox.getBoundingClientRect();
    if (!maskOrigin) {
      // откуда идёт свет: точка страны на глобусе (или край у глобуса),
      // запоминаем один раз, чтобы центр не «плавал» вслед за вращением
      var cv = canvas.getBoundingClientRect();
      var m = markers.filter(function (x) { return x.i === i; })[0];
      maskOrigin = m ? [cv.left + m.x - box.left, cv.top + m.y - box.top] : [-40, box.height * 0.55];
    }
    var ox = maskOrigin[0], oy = maskOrigin[1];
    var far = Math.max(
      Math.hypot(ox, oy), Math.hypot(ox - box.width, oy),
      Math.hypot(ox, oy - box.height), Math.hypot(ox - box.width, oy - box.height));
    var k = reduce ? 1 : vis;
    var r = (far + FEATHER) * k;
    var mask = vis > 0.995 ? 'none'
      : 'radial-gradient(circle at ' + ox.toFixed(0) + 'px ' + oy.toFixed(0) + 'px, #000 ' +
        Math.max(0, r - FEATHER).toFixed(0) + 'px, transparent ' + r.toFixed(0) + 'px)';
    photoBox.style.webkitMaskImage = mask;
    photoBox.style.maskImage = mask;
    photoBox.style.opacity = Math.min(1, vis * 1.6).toFixed(3);
    photoBox.style.transform = reduce ? '' : 'scale(' + (0.965 + 0.035 * vis).toFixed(4) + ')';
  }

  function draw(s) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var rr = R * scaleK;
    projection.translate([W / 2, H / 2]).scale(rr).rotate(rot);

    // Тень и океан
    ctx.beginPath(); ctx.arc(W / 2 + rr * 0.04, H / 2 + rr * 0.08, rr * 1.0, 0, 7);
    ctx.fillStyle = 'rgba(14,42,51,0.10)'; ctx.filter = 'blur(18px)'; ctx.fill(); ctx.filter = 'none';
    var g = ctx.createRadialGradient(W / 2 - rr * 0.35, H / 2 - rr * 0.4, rr * 0.1, W / 2, H / 2, rr);
    g.addColorStop(0, C.ocean1); g.addColorStop(1, C.ocean2);
    ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = g; ctx.fill();

    ctx.beginPath(); path(graticule); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.6; ctx.stroke();

    if (land) {
      ctx.beginPath(); path(land); ctx.fillStyle = C.land; ctx.fill();
      ctx.strokeStyle = C.landLine; ctx.lineWidth = 0.6; ctx.stroke();
      DEST.forEach(function (d, i) {
        var f = countries[d.iso]; if (!f) return;
        ctx.beginPath(); path(f);
        ctx.fillStyle = i === s.i ? C.hot : C.soft; ctx.fill();
      });
      var uz = countries[860];
      if (uz) { ctx.beginPath(); path(uz); ctx.fillStyle = C.ink + '30'; ctx.fill(); }
    }

    // Блик
    var hl = ctx.createRadialGradient(W / 2 - rr * 0.45, H / 2 - rr * 0.5, 0, W / 2 - rr * 0.45, H / 2 - rr * 0.5, rr * 1.1);
    hl.addColorStop(0, 'rgba(255,255,255,0.35)'); hl.addColorStop(0.5, 'rgba(255,255,255,0)');
    ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = hl; ctx.fill();

    // Дуги: прошедшие пунктиром, текущая рисуется прокруткой
    DEST.forEach(function (d, i) {
      if (s.i > i) drawArc(HOME, d.lonlat, 1, C.ink + '55', 1.2, false);
    });
    if (s.i >= 0) {
      var amt = ease((s.t - 0.12) / 0.5);
      drawArc(HOME, DEST[s.i].lonlat, amt, C.hot, 2.4, true);
    }

    // Точки
    markers = [];
    var hp = dot(HOME, 5, C.ink, 6);
    var pts = DEST.map(function (d, i) {
      var k = tagK[i];
      return dot(d.lonlat, 5 + 2 * k, k > 0.5 ? C.hot : '#0f8a8f', k > 0.5 ? 9 * k : 0);
    });
    // Раскладка подписей: сначала выбранная и Ташкент (они видны всегда),
    // потом остальные. Если подпись налезает на уже поставленную, пробуем
    // другие стороны точки; если места нет нигде, прячем её (точка остаётся).
    var SIDES = ['n', 's', 'e', 'w'];
    var placed = [], plan = [];
    var homeName = I18N.t('home');
    var order = DEST.map(function (d, i) { return i; }).sort(function (a, b) { return tagK[b] - tagK[a]; });
    function place(p, text, pref, k, home, force) {
      var sides = [pref].concat(SIDES.filter(function (x) { return x !== pref; }));
      for (var n = 0; n < sides.length; n++) {
        var r = tagBox(p, text, sides[n], k, home);
        if (!overlaps(r, placed, p)) { placed.push(r); return sides[n]; }
      }
      if (force) { placed.push(tagBox(p, text, pref, k, home)); return pref; }
      return null;
    }
    // точки тоже занимают место, чтобы подпись не закрывала соседнюю точку
    pts.concat([hp]).forEach(function (p) { if (p) { var d = [p[0] - 5, p[1] - 5, p[0] + 5, p[1] + 5]; d.own = p; placed.push(d); } });
    var first = order[0];
    if (pts[first] && tagK[first] > 0.05) plan.push({ i: first, side: place(pts[first], I18N.t(DEST[first].id + '.name'), TAG_SIDE[DEST[first].id], tagK[first], false, true) });
    var homeSide = hp ? place(hp, homeName, TAG_SIDE.home, 0, true, true) : null;
    order.forEach(function (i) {
      if (plan.some(function (x) { return x.i === i; }) || !pts[i]) return;
      plan.push({ i: i, side: place(pts[i], I18N.t(DEST[i].id + '.name'), TAG_SIDE[DEST[i].id] || 's', tagK[i], false, false) });
    });
    // рисуем: маленькие снизу, выбранная последней — сверху
    if (homeSide) tag(hp, homeName, homeSide, 0, true);
    plan.slice().reverse().forEach(function (it) {
      var p = pts[it.i];
      var rect = it.side ? tag(p, I18N.t(DEST[it.i].id + '.name'), it.side, tagK[it.i], false) : null;
      markers.push({ i: it.i, x: p[0], y: p[1], rect: rect });
    });
  }
  // попадание по точке или по её подписи
  function hitAt(x, y) {
    for (var n = markers.length - 1; n >= 0; n--) {
      var m = markers[n], r = m.rect;
      if (Math.hypot(m.x - x, m.y - y) < 18) return m;
      if (r && x >= r[0] - 4 && x <= r[2] + 4 && y >= r[1] - 4 && y <= r[3] + 4) return m;
    }
    return null;
  }

  // Клик по стране: сразу к ней, без перелистывания остальных
  function scrollToDest(i) {
    var r = act.getBoundingClientRect();
    var top = scrollY + r.top;
    var travel = r.height - innerHeight;
    var b = bounds[i];
    var y = Math.round(top + travel * (b[0] + (b[1] - b[0]) * 0.62));
    window.scrollTo({ top: y, behavior: 'instant' });
    flight = reduce ? null : { i: i, start: performance.now(), y: y };
  }
  window.SafarGlobe = { scrollToDest: scrollToDest };

  // Кружки-сторис под глобусом: открывают сторис страны (stories.js),
  // а глобус за ними сразу летит в эту страну.
  var nav = document.querySelector('.route-nav');
  var navBtns = [];
  function drawNav() {
    if (!nav) return;
    nav.innerHTML = '';
    navBtns = DEST.map(function (d, i) {
      var name = I18N.t(d.id + '.name');
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'story-dot';
      b.dataset.dest = d.id;
      b.setAttribute('aria-label', I18N.t('story.open', { c: name }));
      var ring = document.createElement('span'); ring.className = 'story-dot__ring';
      var face = document.createElement('span'); face.className = 'story-dot__face ph--' + d.id;
      var im = new Image(); im.alt = ''; im.src = '/img/' + d.id + '.jpg';
      im.onerror = function () { im.remove(); };
      face.appendChild(im); ring.appendChild(face);
      var cap = document.createElement('span'); cap.className = 'story-dot__name'; cap.textContent = name;
      b.appendChild(ring); b.appendChild(cap);
      b.addEventListener('click', function () {
        if (window.SafarStories) window.SafarStories.open(i);
        else scrollToDest(i);
      });
      nav.appendChild(b); return b;
    });
    document.dispatchEvent(new CustomEvent('storydots'));
  }
  drawNav();
  document.addEventListener('langchange', drawNav);

  canvas.addEventListener('click', function (e) {
    var b = canvas.getBoundingClientRect();
    var x = e.clientX - b.left, y = e.clientY - b.top;
    var hit = hitAt(x, y);
    if (hit) scrollToDest(hit.i);
  });
  canvas.addEventListener('mousemove', function (e) {
    var b = canvas.getBoundingClientRect();
    var hit = hitAt(e.clientX - b.left, e.clientY - b.top);
    hoverI = hit ? hit.i : -1;
    canvas.style.cursor = hit ? 'pointer' : '';
  });
  canvas.addEventListener('mouseleave', function () { hoverI = -1; });

  document.querySelectorAll('[data-goto-dest]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var i = DEST.findIndex(function (d) { return d.id === a.getAttribute('data-goto-dest'); });
      if (i > -1) { e.preventDefault(); scrollToDest(i); }
    });
  });

  resize();
  addEventListener('resize', resize);
  requestAnimationFrame(frame);

  fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json')
    .then(function (r) { return r.json(); })
    .then(function (topo) {
      land = topojson.feature(topo, topo.objects.land);
      countries = {};
      topojson.feature(topo, topo.objects.countries).features.forEach(function (f) { countries[+f.id] = f; });
    })
    .catch(function () { /* без карты остаётся океан с точками */ });
})();
