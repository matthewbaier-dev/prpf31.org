/* PRPF31 Vision Loss Simulator: sliders for side vision loss and night blindness, checkboxes for added effects. */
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
  function pick(levels, v) {
    for (var i = 0; i < levels.length; i++) { if (v <= levels[i][0]) { return levels[i]; } }
    return levels[levels.length - 1];
  }
  Array.prototype.forEach.call(document.querySelectorAll('.sim-scene'), function (scene) {
    var view = scene.querySelector('.sim-view');
    if (!view) { return; }
    var range = scene.querySelector('.sim-range[data-sim="side"]');
    var level = scene.querySelector('.sim-level[data-sim="side"]');
    if (range) {
      var updateSide = function () {
        var v = Number(range.value);
        var r = (6 + 84 * Math.pow(1 - v / 100, 1.5)) * (Number(view.getAttribute('data-scale')) || 1);
        view.style.setProperty('--r', r.toFixed(1) + '%');
        var l = pick(sideLevels, v);
        if (level) { level.textContent = l[1]; }
        range.setAttribute('aria-valuetext', l[1] + ': ' + l[2]);
      };
      range.addEventListener('input', updateSide);
      updateSide();
    }
    var night = scene.querySelector('.sim-range[data-sim="night"]');
    var nightLevel = scene.querySelector('.sim-level[data-sim="night"]');
    var funcs = document.querySelectorAll('#rp-night feFuncR, #rp-night feFuncG, #rp-night feFuncB');
    if (night && funcs.length) {
      var updateNight = function () {
        var v = Number(night.value) / 100;
        var exponent = (1.5 + 6.5 * v).toFixed(2);
        var amplitude = (1 - 0.25 * v).toFixed(2);
        Array.prototype.forEach.call(funcs, function (f) { f.setAttribute('exponent', exponent); f.setAttribute('amplitude', amplitude); });
        var l = pick(nightLevels, Number(night.value));
        if (nightLevel) { nightLevel.textContent = l[1]; }
        night.setAttribute('aria-valuetext', l[1] + ': ' + l[2]);
      };
      night.addEventListener('input', updateNight);
      updateNight();
    }
    Array.prototype.forEach.call(scene.querySelectorAll('[data-sim-toggle]'), function (box) {
      var target = box.getAttribute('data-sim-scope') === 'scene' ? scene : view;
      var apply = function () { target.classList.toggle('is-' + box.getAttribute('data-sim-toggle'), box.checked); };
      box.addEventListener('change', apply);
      apply();
    });
  });
})();
