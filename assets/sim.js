/* PRPF31 Vision Loss Simulator: sliders for side vision loss and night blindness, checkboxes for added effects,
   and Moving eyes, which makes the clear area jump the way our eyes do (optionally leaving a fading trace). */
(function () {
  var sideLevels = [
    [15, 'Little loss', 'the whole scene is visible'],
    [35, 'Mild loss', 'the edges are dimmer but things at the sides can still be seen'],
    [65, 'Moderate loss', 'things at the sides are hard or impossible to see'],
    [100, 'Severe loss', 'only a small area straight ahead is visible']
  ];
  var nightLevels = [
    [25, 'Mild night blindness', 'dark objects are dim but can still be made out'],
    [70, 'Moderate night blindness', 'only lights and brightly lit areas stand out'],
    [100, 'Severe night blindness', 'only the brightest lights can be seen']
  ];
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function pick(levels, v) {
    for (var i = 0; i < levels.length; i++) { if (v <= levels[i][0]) { return levels[i]; } }
    return levels[levels.length - 1];
  }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  function pct(view, name, fallback) {
    var v = parseFloat(getComputedStyle(view).getPropertyValue(name));
    return isNaN(v) ? fallback : v;
  }

  /* Moving eyes: one path per scene, shared by every RP view in it, so side-by-side views stay comparable. */
  function Scanner(scene, views) {
    this.scene = scene;
    this.views = views;
    this.timer = null;
    this.frame = null;
    this.trail = [];
    this.home = views.map(function (v) { return { x: pct(v, '--cx', 50), y: pct(v, '--cy', 50) }; });
    this.offset = { x: 0, y: 0 };
    this.traceMs = Number(scene.getAttribute('data-eyes-trace')) || 1000;
  }
  Scanner.prototype.rate = function () {
    var r = Number(this.scene.getAttribute('data-eyes-rate') || document.documentElement.getAttribute('data-eyes-rate'));
    return r > 0 ? r : 3.5;
  };
  Scanner.prototype.start = function () {
    if (this.timer || reduceMotion) { return; }
    var self = this;
    var tick = function () {
      self.jump();
      var gap = 1000 / self.rate();
      self.timer = setTimeout(tick, gap * (0.8 + Math.random() * 0.4));
    };
    tick();
    var draw = function () { self.drawTrail(); self.frame = requestAnimationFrame(draw); };
    this.frame = requestAnimationFrame(draw);
  };
  Scanner.prototype.stop = function () {
    clearTimeout(this.timer); this.timer = null;
    cancelAnimationFrame(this.frame); this.frame = null;
    this.trail = [];
    this.offset = { x: 0, y: 0 };
    var self = this;
    this.views.forEach(function (v, i) {
      v.style.setProperty('--cx', self.home[i].x + '%');
      v.style.setProperty('--cy', self.home[i].y + '%');
      var dark = v.querySelector('.sim-dark');
      if (dark) { dark.style.webkitMaskImage = ''; dark.style.maskImage = ''; }
    });
  };
  Scanner.prototype.jump = function () {
    var now = performance.now();
    this.trail.push({ x: this.offset.x, y: this.offset.y, t: now });
    var r = pct(this.views[0], '--rn', 30);
    if (Math.random() < 0.25 && (this.offset.x || this.offset.y)) {
      this.offset = { x: 0, y: 0 };
    } else {
      var angle = Math.random() * Math.PI * 2;
      var dist = r * (0.45 + Math.random() * 0.5);
      this.offset = { x: Math.cos(angle) * dist * 0.75, y: Math.sin(angle) * dist };
    }
    var self = this;
    this.views.forEach(function (v, i) {
      var x = Math.max(8, Math.min(92, self.home[i].x + self.offset.x));
      var y = Math.max(8, Math.min(92, self.home[i].y + self.offset.y));
      v.style.setProperty('--cx', x.toFixed(1) + '%');
      v.style.setProperty('--cy', y.toFixed(1) + '%');
    });
  };
  Scanner.prototype.drawTrail = function () {
    var now = performance.now();
    var ms = this.traceMs;
    this.trail = this.trail.filter(function (p) { return now - p.t < ms; });
    var self = this;
    this.views.forEach(function (v, i) {
      if (v.getAttribute('data-eyes-mode') !== 'trace') { return; }
      var dark = v.querySelector('.sim-dark');
      if (!dark) { return; }
      var layers = self.trail.map(function (p) {
        var x = Math.max(8, Math.min(92, self.home[i].x + p.x));
        var y = Math.max(8, Math.min(92, self.home[i].y + p.y));
        var keep = 1 - (now - p.t) / ms;
        var a = (1 - 0.8 * keep).toFixed(3);
        return 'radial-gradient(circle at ' + x.toFixed(1) + '% ' + y.toFixed(1) + '%, rgba(0,0,0,' + a + ') var(--r), #000 calc(var(--r) + var(--f)))';
      });
      if (layers.length && v.classList.contains('is-rim')) { layers.push('var(--rim)'); }
      var img = layers.length ? layers.join(', ') : '';
      dark.style.webkitMaskImage = img;
      dark.style.maskImage = img;
    });
  };

  /* Keep the clear area the same size wherever the eyes point: gradient stops are set in pixels,
     based on the distance from the view's resting point to its farthest corner. */
  function setUnit(view) {
    var w = view.clientWidth, h = view.clientHeight;
    if (!w || !h) { return; }
    var hx = view._homeX, hy = view._homeY;
    var dx = Math.max(hx, 100 - hx) / 100 * w, dy = Math.max(hy, 100 - hy) / 100 * h;
    view.style.setProperty('--u', (Math.sqrt(dx * dx + dy * dy) / 100).toFixed(3) + 'px');
  }
  /* Outer rim: a layer under the darkness that lifts bright spots at the edge, so lights and bright objects stand out more than the rest. */
  each(document.querySelectorAll('.sim-view .sim-dark'), function (dark) {
    var lift = document.createElement('div');
    lift.className = 'sim-layer sim-rimlight';
    lift.setAttribute('aria-hidden', 'true');
    dark.parentNode.insertBefore(lift, dark);
  });
  each(document.querySelectorAll('.sim-view'), function (view) {
    view._homeX = pct(view, '--cx', 50);
    view._homeY = pct(view, '--cy', 50);
    setUnit(view);
    if (window.ResizeObserver) { new ResizeObserver(function () { setUnit(view); }).observe(view); }
  });

  /* Clear-area radius for a side-loss slider value (0 = less, 100 = more). Scenes with a smaller tunnel
     (data-scale) still open fully at the "less" end: the last term grows only near 0 and takes every
     view to the same radius there, past the farthest corner, so nothing dark or blurred is left. */
  function sideRadius(v, view) {
    var t = 1 - v / 100;
    var s = Number(view.getAttribute('data-scale')) || 1;
    return (6 + 84 * Math.pow(t, 1.5)) * s + (115 - 90 * s) * Math.pow(t, 6);
  }

  /* Near the "less" end the loss also fades out (--fade, eased over the last quarter of the slider), so
     the dark, blurred edge dissolves instead of sliding off the picture as a ring. */
  function applySide(v, view) {
    var x = Math.min(1, Math.max(0, v / 25));
    view.style.setProperty('--rn', sideRadius(v, view).toFixed(1));
    view.style.setProperty('--fade', (x * x * (3 - 2 * x)).toFixed(3));
  }

  each(document.querySelectorAll('.sim-scene'), function (scene) {
    var views = Array.prototype.slice.call(scene.querySelectorAll('.sim-view'));
    if (!views.length) { return; }
    var range = scene.querySelector('.sim-range[data-sim="side"]');
    var level = scene.querySelector('.sim-level[data-sim="side"]');
    if (range) {
      var updateSide = function () {
        var v = Number(range.value);
        views.forEach(function (view) { applySide(v, view); });
        var l = pick(sideLevels, v);
        if (level) { level.textContent = l[1]; }
        range.setAttribute('aria-valuetext', l[1] + ': ' + l[2]);
      };
      range.addEventListener('input', updateSide);
      updateSide();
    }
    /* A scene with no slider can fix its side loss (data-side) and keep the eyes moving (data-eyes="on"),
       pausing while it is off screen. */
    if (!range && scene.hasAttribute('data-side')) {
      views.forEach(function (view) { applySide(Number(scene.getAttribute('data-side')), view); });
    }
    if (scene.getAttribute('data-eyes') === 'on') {
      var always = new Scanner(scene, views);
      if (reduceMotion) {
        var still = scene.querySelector('.sim-eyes-note');
        if (still) { still.hidden = false; }
      } else {
        views.forEach(function (v) { v.classList.add('is-eyes'); });
        if (window.IntersectionObserver) {
          new IntersectionObserver(function (entries) {
            if (entries[0].isIntersecting) { always.start(); } else { always.stop(); }
          }).observe(scene);
        } else {
          always.start();
        }
      }
    }
    var night = scene.querySelector('.sim-range[data-sim="night"]');
    var nightLevel = scene.querySelector('.sim-level[data-sim="night"]');
    var funcs = document.querySelectorAll('#rp-night feFuncR, #rp-night feFuncG, #rp-night feFuncB');
    if (night && funcs.length) {
      var updateNight = function () {
        var v = Number(night.value) / 100;
        var exponent = (1.5 + 6.5 * v).toFixed(2);
        var amplitude = (1 - 0.25 * v).toFixed(2);
        each(funcs, function (f) { f.setAttribute('exponent', exponent); f.setAttribute('amplitude', amplitude); });
        var l = pick(nightLevels, Number(night.value));
        if (nightLevel) { nightLevel.textContent = l[1]; }
        night.setAttribute('aria-valuetext', l[1] + ': ' + l[2]);
      };
      night.addEventListener('input', updateNight);
      updateNight();
    }
    var scanner = null;
    each(scene.querySelectorAll('[data-sim-toggle]'), function (box) {
      var name = box.getAttribute('data-sim-toggle');
      var targets = box.getAttribute('data-sim-scope') === 'scene' ? [scene] : views;
      if (name === 'eyes' && reduceMotion) {
        box.checked = false;
        box.disabled = true;
        var note = scene.querySelector('.sim-eyes-note');
        if (note) { note.hidden = false; }
      }
      var apply = function () {
        targets.forEach(function (t) { t.classList.toggle('is-' + name, box.checked); });
        if (name === 'eyes') {
          scanner = scanner || new Scanner(scene, views);
          if (box.checked) { scanner.start(); } else { scanner.stop(); }
        }
      };
      box.addEventListener('change', apply);
      apply();
    });
  });

  /* Review page only: switch between jump speeds. */
  each(document.querySelectorAll('input[name="eyes-rate"]'), function (radio) {
    var set = function () { if (radio.checked) { document.documentElement.setAttribute('data-eyes-rate', radio.value); } };
    radio.addEventListener('change', set);
    set();
  });
})();
