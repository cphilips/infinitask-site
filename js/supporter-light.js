/* ULTRA and INFINITE's moving backgrounds, in a canvas. The sums, colours and speeds are
   the app's own (SupporterLook.swift), so change them there first, then here.
   SupporterLight(canvas, 'ultra' | 'infinite' | 'stars') returns paint(seconds), or null.
   The burst comes from the middle of the card's [data-burst], as it does from the badge in the app. */
window.SupporterLight = (function () {
  var TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, pow = Math.pow, min = Math.min, max = Math.max;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var rgb = function (hex) { var n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  var ink = function (c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + max(0, min(1, a)).toFixed(4) + ')'; };
  var WHITE = [255, 255, 255];
  /* The same scatter every time, 0 to 1. */
  var noise = function (i, salt) { var x = sin(i * 12.9898 + salt * 78.233) * 43758.5453; return x - Math.floor(x); };
  var part = function (x) { return x - Math.floor(x); };
  var sheet = function (w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* stops: [[where, colour, alpha]…] */
  var round = function (g, x, y, r, stops) {
    var f = g.createRadialGradient(x, y, 0, x, y, r);
    stops.forEach(function (s) { f.addColorStop(s[0], ink(s[1], s[2])); });
    g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  };

  /* Soft beams from the middle. They only ever turn, so each set is drawn once. */
  var beams = function (count, strength, colour, fill, middle) {
    var S = 720, c = sheet(S, S), g = c.getContext('2d'), f = g.createConicGradient(0, S / 2, S / 2);
    for (var i = 0; i < count; i++) {
      var from = i / count, width = fill / count, peak = strength * (0.55 + 0.45 * Math.abs(sin(i * 2.4)));
      f.addColorStop(from, ink(colour, 0)); f.addColorStop(from + width / 2, ink(colour, peak)); f.addColorStop(min(1, from + width), ink(colour, 0));
    }
    f.addColorStop(1, ink(colour, 0));
    g.fillStyle = f; g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'destination-in';
    round(g, S / 2, S / 2, S / 2, [[0, WHITE, 1], [0.5, WHITE, middle], [1, WHITE, 0]]);
    return c;
  };
  var turned = function (g, image, x, y, side, degrees) {
    g.save(); g.translate(x, y); g.rotate(degrees * Math.PI / 180); g.drawImage(image, -side / 2, -side / 2, side, side); g.restore();
  };
  /* A burst is put together on its own sheet, then added to what's behind it. */
  var burst = function (g, s, draw) {
    var k = 0.5, w = Math.ceil(s.w * k), h = Math.ceil(s.h * k);
    if (!s.sheet) { s.sheet = sheet(w, h); }
    if (s.sheet.width !== w || s.sheet.height !== h) { s.sheet.width = w; s.sheet.height = h; }
    var b = s.sheet.getContext('2d');
    b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, w, h); b.setTransform(k, 0, 0, k, 0, 0);
    draw(b);
    g.globalCompositeOperation = 'lighter'; g.drawImage(s.sheet, 0, 0, w / k, h / k); g.globalCompositeOperation = 'source-over';
  };

  // ------------------------------------------------------------------ ULTRA
  var MESH = ['#0F6BFF', '#1B7BFF', '#1560F5', '#3A35F5', '#5A1FE6', '#2F4DFF', '#8A00CC', '#7A08DA', '#A000C8', '#9B1FD6', '#B03AE0', '#8A2BE8'].map(rgb);
  var TINTS = ['#FFFFFF', '#FFC4F2', '#BFD4FF', '#E3C8FF'].map(rgb), FLARE = rgb('#E6D9FF'), SHADE = rgb('#2C0A9A');
  /* The app's 3 by 4 mesh gradient, worked out small and stretched. */
  var mesh = function (s, t) {
    var N = 48, m = s.mesh || (s.mesh = sheet(N, N)), g = m.getContext('2d'), d = s.dots || (s.dots = g.createImageData(N, N)), at = 0;
    var ease = function (x) { return x + (x * x * (3 - 2 * x) - x) * 0.6; };
    for (var row = 0; row < N; row++) {
      for (var col = 0; col < N; col++) {
        var x = (col + 0.5) / N, y = (row + 0.5) / N, u = x, v = y;
        for (var k = 0; k < 4; k++) {
          var px = x - 0.09 * sin(v * 3 + t * 0.7), py = y - 0.08 * sin(u * 3.4 + t * 0.55);
          u = max(0, min(1, (px + 0.12) / 1.24));
          v = max(0, min(1, py < 1 / 3 ? (py + 0.12) / (1 / 3 + 0.12) / 3 : py > 2 / 3 ? 2 / 3 + (py - 2 / 3) / (1.12 - 2 / 3) / 3 : py));
        }
        var i = min(1, Math.floor(u * 2)), j = min(2, Math.floor(v * 3)), a = ease(u * 2 - i), b = ease(v * 3 - j);
        for (var c = 0; c < 3; c++) {
          var top = MESH[j * 3 + i][c] * (1 - a) + MESH[j * 3 + i + 1][c] * a, foot = MESH[j * 3 + i + 3][c] * (1 - a) + MESH[j * 3 + i + 4][c] * a;
          d.data[at++] = top * (1 - b) + foot * b;
        }
        d.data[at++] = 255;
      }
    }
    g.putImageData(d, 0, 0);
    return m;
  };
  /* Every disc and halo is the same shape, bigger or fainter, so each colour is drawn once. */
  var stamps = {};
  var stamp = function (g, kind, stops, x, y, r, c, a) {
    if (a <= 0.004) { return; }
    var key = kind + c, S = 128, m = stamps[key];
    if (!m) { m = stamps[key] = sheet(S, S); round(m.getContext('2d'), S / 2, S / 2, S / 2, stops.map(function (f) { return [f[0], c, f[1]]; })); }
    g.globalAlpha = min(1, a); g.drawImage(m, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
  };
  var disc = function (g, x, y, r, c, a) { stamp(g, 'disc', [[0, 0.55], [0.78, 0.7], [0.9, 1], [1, 0]], x, y, r, c, a); };
  var halo = function (g, x, y, r, c, a) { stamp(g, 'halo', [[0, 1], [0.35, 0.3], [1, 0]], x, y, r, c, a); };

  /* Bokeh, dust and a flare: brightest round the burst, faint on the far side. */
  var lens = function (g, s, t) {
    var w = s.w, h = s.h, far = s.far, unit = min(1.3, max(0.45, Math.sqrt(w * h) / 360)), i;
    var near = function (x, y, least) { var d = 1 - min(1, Math.hypot(x - s.x, y - s.y) / far); return least + (1 - least) * d * d; };
    for (i = 0; i < 16; i++) {
      var on = t * (0.028 + 0.022 * noise(i, 1)) + noise(i, 2), life = part(on), seed = i + Math.floor(on) % 97 * 31;
      var x = w * (noise(seed, 3) * 1.1 - 0.05) + 10 * unit * sin(t * 0.3 + i), y = h * (noise(seed, 4) * 1.1 - 0.05) - 34 * unit * life;
      disc(g, x, y, (6 + 24 * pow(noise(seed, 5), 1.6)) * unit, TINTS[seed % 4], 0.26 * pow(sin(life * Math.PI), 2) * (0.5 + 0.5 * noise(seed, 6)) * near(x, y, 0.22));
    }
    for (i = 0; i < 34; i++) {
      var age = part(t * (0.035 + 0.03 * noise(i, 11)) + noise(i, 12)), angle = noise(i, 13) * TAU + 0.25 * sin(t * 0.2 + i);
      var away = far * (0.08 + 0.85 * age * (0.45 + 0.55 * noise(i, 14))), dx = s.x + cos(angle) * away, dy = s.y + sin(angle) * away;
      var alpha = 0.85 * sin(age * Math.PI) * (0.55 + 0.45 * sin(t * (1.1 + 1.4 * noise(i, 15)) + 9 * noise(i, 16))) * near(dx, dy, 0.3);
      var r = (0.7 + 1.1 * noise(i, 17)) * max(0.7, unit);
      halo(g, dx, dy, r * 4, TINTS[i % 4], alpha * 0.35);
      g.fillStyle = ink(WHITE, alpha); g.beginPath(); g.arc(dx, dy, r, 0, TAU); g.fill();
    }
    var breath = 0.75 + 0.25 * sin(t * 0.55), length = far * (0.62 + 0.06 * sin(t * 0.37));
    [[15, 0.30], [2.2, 0.85]].forEach(function (f) {
      g.save(); g.translate(s.x, s.y); g.rotate((-9 + 2 * sin(t * 0.21)) * Math.PI / 180); g.scale(1, f[0] * unit / length);
      halo(g, 0, 0, length, FLARE, 0.5 * f[1] * breath); g.restore();
    });
    [[0.42, 9, 0.30], [0.78, 20, 0.17], [1.22, 13, 0.18], [1.62, 34, 0.10]].forEach(function (f, n) {
      var along = f[0] + 0.03 * sin(t * 0.25 + n);
      disc(g, s.x + (w * 0.5 - s.x) * along, s.y + (h * 0.42 - s.y) * along, f[1] * unit, TINTS[n], 0.5 * f[2] * breath);
    });
  };

  var ultra = function (g, s, t) {
    var base = max(s.w, s.h) * 1.5, reach = max(base, 2 * s.far);
    if (!s.rays) { s.rays = [beams(12, 0.34, TINTS[2], 0.8, 0.5), beams(7, 0.24, TINTS[2], 0.8, 0.5)]; }
    g.imageSmoothingQuality = 'high';
    g.drawImage(mesh(s, t), 0, 0, s.w, s.h);
    burst(g, s, function (b) {
      turned(b, s.rays[0], s.x, s.y, reach, t * 7);
      turned(b, s.rays[1], s.x, s.y, reach, -t * 4.2);
      // The glow they come out of, breathing.
      round(b, s.x, s.y, base * 0.26, [[0, WHITE, 0.42 + 0.12 * sin(t * 1.3)], [1, WHITE, 0]]);
    });
    g.globalCompositeOperation = 'lighter'; lens(g, s, t); g.globalCompositeOperation = 'source-over';
    // The words sit nearer the burst than in the app, so the light is softened behind them.
    if (s.words && s.words.length > 1) {
      // Everything but the small print, which is well below the burst.
      var most = s.words.slice(0, -1), a = most[0], b = most[most.length - 1];
      var right = max.apply(null, most.map(function (n) { return n[2]; })), rx = (right - a[0]) * 0.78, ry = (b[3] - a[1]) * 0.8;
      g.save(); g.translate((a[0] + right) / 2, (a[1] + b[3]) / 2); g.scale(1, ry / rx);
      round(g, 0, 0, rx, [[0, SHADE, 0.46], [0.5, SHADE, 0.42], [0.75, SHADE, 0.2], [1, SHADE, 0]]); g.restore();
    }
  };

  // --------------------------------------------------------------- INFINITE
  var SPACE = [[0, '#2B2B31'], [0.38, '#3A1558'], [0.72, '#7F0CB4'], [1, '#A44BD4']], HAZE = rgb('#D45CFF'), DEEP = rgb('#1A0833'), PINK = rgb('#F3B8FF');
  var art = {};
  var picture = function (name, ready) {
    var a = art[name];
    if (!a) { a = art[name] = new Image(); a.src = 'img/art/infinite-' + name + '.webp'; }
    if (!a.complete) { a.addEventListener('load', ready); }
    return a;
  };
  var has = function (a) { return a.complete && a.naturalWidth; };
  var backdrop = function (g, s) {
    var f = g.createLinearGradient(0, 0, 0, s.h);
    SPACE.forEach(function (c) { f.addColorStop(c[0], c[1]); });
    g.fillStyle = f; g.fillRect(0, 0, s.w, s.h);
  };
  var stars = function (g, s, t, count, scale, speed, tail) {
    var reach = max(s.w, s.h);
    round(g, s.x, s.y, reach * (0.46 + 0.04 * sin(t * 0.8)), [[0, HAZE, 0.42], [1, HAZE, 0]]);
    g.lineCap = 'round';
    for (var i = 0; i < count; i++) {
      var angle = noise(i, 1) * TAU, ring = (0.05 + 0.5 * noise(i, 2)) * reach * 0.34;
      // 0 = far away, 1 = passing you.
      var near = part(t * speed * (0.7 + 0.6 * noise(i, 3)) + noise(i, 4)), r = ring / (1.06 - near), from = ring / (1.06 - max(0, near - tail));
      var x = s.x + cos(angle) * r, y = s.y + sin(angle) * r;
      if (x < -20 || y < -20 || x > s.w + 20 || y > s.h + 20) { continue; }
      g.lineWidth = (0.6 + 1.5 * near * near) * scale;
      // Fainter behind the card's words, so they stay readable.
      var hush = 1;
      (s.words || []).forEach(function (b) {
        hush = min(hush, 0.25 + 0.75 * min(1, Math.hypot(max(b[0] - x, 0, x - b[2]), max(b[1] - y, 0, y - b[3])) / 20));
      });
      g.strokeStyle = ink(i % 5 ? WHITE : PINK, min(1, near * 3) * min(1, (1 - near) * 5) * 0.9 * hush);
      g.beginPath(); g.moveTo(s.x + cos(angle) * from, s.y + sin(angle) * from); g.lineTo(x, y); g.stroke();
    }
  };
  /* A blazing core in a tilted disc, with a jet from each pole. */
  var quasar = function (g, r, t) {
    var flicker = 0.88 + 0.12 * sin(t * 5.3) * sin(t * 3.1);
    [[0.13, 0.55, rgb('#7FA8FF')], [0.045, 1, rgb('#EAF2FF')]].forEach(function (j) {
      [-1, 1].forEach(function (way) {
        var f = g.createLinearGradient(0, 0, 0, way * r), b = r * j[0];
        f.addColorStop(0, ink(j[2], j[1] * flicker)); f.addColorStop(0.5, ink(j[2], j[1] * 0.35)); f.addColorStop(1, ink(j[2], 0));
        g.fillStyle = f; g.beginPath(); g.moveTo(0, 0);
        g.quadraticCurveTo(-b * 0.35, way * r / 2, -b, way * r); g.lineTo(b, way * r); g.quadraticCurveTo(b * 0.35, way * r / 2, 0, 0); g.fill();
      });
    });
    g.save(); g.scale(1, 0.24);
    round(g, 0, 0, r * 0.72, [[0, WHITE, 1], [0.333, rgb('#FF9BE6'), 0.75], [0.667, rgb('#9A4DFF'), 0.4], [1, rgb('#9A4DFF'), 0]]); g.restore();
    round(g, 0, 0, r * 0.42, [[0, rgb('#FFD9FA'), 0.75 * flicker], [0.5, rgb('#C46BFF'), 0.25], [1, rgb('#C46BFF'), 0]]);
    round(g, 0, 0, r * 0.13, [[0, WHITE, 1], [0.5, WHITE, 0.9], [1, WHITE, 0]]);
  };
  /* A black hole and a quasar take turns to whirl past, on the side away from the words. */
  var travellers = function (g, s, t) {
    var turn = Math.floor(t / 16), life = (t - turn * 16) / 10;
    if (life >= 1) { return; }
    var hole = turn % 2 === 0, unit = min(1.5, max(0.42, Math.sqrt(s.w * s.h) / 360)), along = pow(life, 1.25);
    var bend = hole ? [0.62, 0.12] : [0.35, 0.10], to = hole ? [1.2, 0.46] : [1.22, 0.32];
    var a = (1 - along) * (1 - along), b = 2 * along * (1 - along), c = along * along;
    g.save();
    g.translate(a * s.x + s.w * (b * bend[0] + c * to[0]), a * s.y + s.h * (b * bend[1] + c * to[1]));
    g.scale(0.1 + 0.9 * life, 0.1 + 0.9 * life);
    g.globalAlpha = min(1, life * 5) * min(1, (1 - life) * 6);
    if (!hole) {
      g.globalCompositeOperation = 'lighter'; g.rotate((24 + 110 * life) * Math.PI / 180); quasar(g, 85 * unit, t);
    } else if (has(s.art[2])) {
      g.rotate((-28 + 70 * life) * Math.PI / 180); g.drawImage(s.art[2], -95 * unit, -95 * unit, 190 * unit, 190 * unit);
    }
    g.restore();
  };

  var infinite = function (g, s, t) {
    var far = s.far, breathe = sin(t * 0.19);
    if (!s.rays) { s.rays = [beams(9, 0.30, rgb('#F0C8FF'), 0.6, 0.4), beams(14, 0.21, TINTS[2], 0.35, 0.4)]; }
    if (!s.art) { s.art = ['nebula', 'dust', 'blackhole'].map(function (n) { return picture(n, s.again); }); }
    backdrop(g, s);
    // Clouds turning round the burst, nearer ones faster.
    if (has(s.art[0])) {
      g.globalCompositeOperation = 'screen';
      g.globalAlpha = 0.55; turned(g, s.art[0], s.x, s.y, far * 2.5 * (1 + 0.05 * breathe), t * 1.6);
      g.globalAlpha = 0.33; turned(g, s.art[0], s.x, s.y, far * 1.5 * (1 + 0.08 * breathe), 140 - t * 2.6);
      g.globalCompositeOperation = 'source-over';
    }
    if (has(s.art[1])) { g.globalAlpha = 0.7; turned(g, s.art[1], s.x, s.y, far * 2.2 * (1 + 0.04 * breathe), t * 2.1); }
    g.globalAlpha = 1;
    // Deeper away from the burst, so white words stay readable over a pale cloud.
    round(g, s.x, s.y, far * 1.05, [[0.22 / 1.05, DEEP, 0], [0.62 / 1.05, DEEP, 0.46], [1, DEEP, 0.46]]);
    burst(g, s, function (b) {
      turned(b, s.rays[0], s.x, s.y, far * 1.7, t * 4);
      turned(b, s.rays[1], s.x, s.y, far * 1.7, -t * 3);
      round(b, s.x, s.y, far * 0.34, [[0, rgb('#FFE3FB'), 0.5 + 0.1 * sin(t * 1.1)], [0.5, HAZE, 0.2], [1, HAZE, 0]]);
    });
    stars(g, s, t, 150, 1, 0.125, 0.014);
    travellers(g, s, t);
  };
  /* The INFINITE badge keeps to the stars, a little quieter so its word stays readable. */
  var badge = function (g, s, t) {
    backdrop(g, s); stars(g, s, t, 30, s.h / 62, 0.085, 0.008);
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, s.w, s.h);
  };

  var DRAW = { ultra: ultra, infinite: infinite, stars: badge }, STILL = { ultra: 0, infinite: 37.4, stars: 40 };
  return function (canvas, kind) {
    var g = canvas.getContext('2d', { alpha: false });
    if (!g || !g.createConicGradient) { return null; }
    var from = kind === 'stars' ? null : canvas.parentNode.querySelector('[data-burst]'), s = {}, was = '', time = 0;
    // Just the words themselves, not the full width of their lines.
    var words = from ? Array.prototype.map.call(canvas.parentNode.querySelectorAll('p, li'), function (p) { var n = document.createRange(); n.selectNodeContents(p); return n; }) : [];
    var paint = function (now, force) {
      var r = min(window.devicePixelRatio || 1, kind === 'ultra' ? 1.5 : 2), // ULTRA is all soft light
        w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) { return; }
      time = now;
      // 30 frames a second is plenty, as in the app.
      var key = [w, h, r, still.matches].join(), t = still.matches ? STILL[kind] : now;
      if (!force && key === was && (still.matches || Math.abs(now - s.at) < 0.028)) { return; }
      if (key !== was) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); }
      was = key; s.at = now; s.w = w; s.h = h; s.x = w / 2; s.y = h / 2;
      if (from) {
        var a = canvas.getBoundingClientRect(), b = from.getBoundingClientRect();
        s.words = words.map(function (n) { var q = n.getBoundingClientRect(); return [q.left - a.left, q.top - a.top, q.right - a.left, q.bottom - a.top]; });
        s.x = b.left + b.width / 2 - a.left; s.y = b.top + b.height / 2 - a.top;
      }
      s.far = Math.hypot(max(s.x, w - s.x), max(s.y, h - s.y));
      g.setTransform(r, 0, 0, r, 0, 0);
      DRAW[kind](g, s, t);
    };
    s.again = function () { paint(time, true); };
    return paint;
  };
})();
