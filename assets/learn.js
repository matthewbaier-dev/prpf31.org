/* PRPF31 Academy: site menu and progress saved in this browser only. */
(function () {
  var nav = document.querySelector('.sitenav');
  if (!nav) { return; }
  var toggle = nav.querySelector('.menu-toggle');
  var groups = Array.prototype.slice.call(nav.querySelectorAll('.menu-group'))
    .filter(function (g) { return g.querySelector('.group-toggle'); });
  function setGroup(g, open) {
    if (open) { g.setAttribute('data-open', ''); } else { g.removeAttribute('data-open'); }
    g.querySelector('.group-toggle').setAttribute('aria-expanded', String(open));
  }
  function setMenu(open) {
    if (open) { nav.setAttribute('data-open', ''); } else { nav.removeAttribute('data-open'); }
    toggle.setAttribute('aria-expanded', String(open));
  }
  function closeAll() { setMenu(false); groups.forEach(function (g) { setGroup(g, false); }); }
  toggle.addEventListener('click', function () { setMenu(!nav.hasAttribute('data-open')); });
  groups.forEach(function (g) {
    g.querySelector('.group-toggle').addEventListener('click', function () {
      var open = !g.hasAttribute('data-open');
      groups.forEach(function (o) { if (o !== g) { setGroup(o, false); } });
      setGroup(g, open);
    });
    g.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !g.contains(e.relatedTarget)) { setGroup(g, false); }
    });
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) { closeAll(); } });
  nav.addEventListener('focusout', function (e) { if (e.relatedTarget && !nav.contains(e.relatedTarget)) { closeAll(); } });
  document.addEventListener('click', function (e) { if (!nav.contains(e.target)) { closeAll(); } });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') { return; }
    var open = groups.filter(function (g) { return g.hasAttribute('data-open'); })[0];
    var menuOpen = nav.hasAttribute('data-open');
    if (!open && !menuOpen) { return; }
    closeAll();
    if (open && open.contains(document.activeElement)) { open.querySelector('.group-toggle').focus(); }
    else if (menuOpen) { toggle.focus(); }
  });
})();

(function () {
  var KEY = 'prpf31-learn-v2';
  var root = document.documentElement;
  var TOTAL = Number(root.getAttribute('data-total')) || 22;
  var STAGE_START = (root.getAttribute('data-stage-starts') || '1,4,10,14,18').split(',').map(Number);
  var done = {};

  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      var list = raw ? JSON.parse(raw) : [];
      done = {};
      (list || []).forEach(function (n) { done[n] = true; });
    } catch (e) { done = {}; }
  }
  function save() {
    try {
      var list = Object.keys(done).filter(function (k) { return done[k]; }).map(Number).sort(function (a, b) { return a - b; });
      window.localStorage.setItem(KEY, JSON.stringify(list));
    } catch (e) { /* storage unavailable: progress lasts for this visit only */ }
  }
  function ids(el, attr) {
    return (el.getAttribute(attr) || '').split(',').filter(Boolean).map(Number);
  }
  function stageOf(n) {
    var s = 1;
    STAGE_START.forEach(function (start, i) { if (n >= start) { s = i + 1; } });
    return s;
  }

  function render() {
    var all = true, next = null;
    for (var k = 1; k <= TOTAL; k++) {
      if (!done[k]) { all = false; if (next === null) { next = k; } }
    }
    document.querySelectorAll('input[data-step]').forEach(function (box) {
      var n = Number(box.getAttribute('data-step'));
      box.checked = !!done[n];
      var label = box.closest('.done');
      if (label) { label.querySelector('.done-text').textContent = box.checked ? 'Done' : 'Mark as done'; }
      var card = document.getElementById('step-' + n);
      if (card) { card.classList.toggle('is-done', box.checked); }
    });
    document.querySelectorAll('[data-progress]').forEach(function (p) {
      var list = ids(p, 'data-steps');
      var count = list.filter(function (n) { return done[n]; }).length;
      var pct = list.length ? Math.round((count / list.length) * 100) : 0;
      var bar = p.querySelector('.progress-bar');
      bar.setAttribute('aria-valuenow', String(count));
      bar.querySelector('span').style.width = pct + '%';
      p.querySelector('[data-done]').textContent = String(count);
      p.classList.toggle('is-complete', count === list.length);
    });
    document.querySelectorAll('[data-stage-steps]').forEach(function (el) {
      var list = ids(el, 'data-stage-steps');
      var all = list.length && list.every(function (n) { return done[n]; });
      el.classList.toggle('is-complete', !!all);
    });
    document.querySelectorAll('[data-stage-done]').forEach(function (el) {
      var list = ids(el, 'data-stage-done');
      var complete = list.length > 0 && list.every(function (n) { return done[n]; });
      var replaced = all && el.hasAttribute('data-last') && document.querySelector('[data-course-done]');
      el.hidden = !(complete && !replaced);
      var open = el.querySelector('[data-next-open]');
      if (open && next !== null) {
        open.textContent = 'continue with step ' + next;
        open.setAttribute('href', '/learn/chapter-' + stageOf(next) + '/#step-' + next);
      }
    });
    document.querySelectorAll('[data-course-done]').forEach(function (el) { el.hidden = !all; });
    var cont = document.querySelector('[data-continue]');
    if (cont) {
      var any = false, next = null;
      for (var n = 1; n <= TOTAL; n++) {
        if (done[n]) { any = true; } else if (next === null) { next = n; }
      }
      var arrow = cont.querySelector('svg');
      if (!cont.hasAttribute('data-label')) {
        cont.setAttribute('data-label', cont.firstChild.nodeValue);
        cont.setAttribute('data-href', cont.getAttribute('href'));
      }
      if (!any) {
        cont.firstChild.nodeValue = cont.getAttribute('data-label');
        cont.setAttribute('href', cont.getAttribute('data-href'));
      } else if (next === null) {
        cont.firstChild.nodeValue = 'You finished all ' + TOTAL + ' steps ';
        cont.setAttribute('href', '#chapters');
      } else {
        cont.firstChild.nodeValue = 'Continue with step ' + next + ' ';
        cont.setAttribute('href', '/learn/chapter-' + stageOf(next) + '/#step-' + next);
      }
      if (arrow) { cont.appendChild(arrow); }
    }
  }

  load();
  render();

  document.addEventListener('change', function (e) {
    var box = e.target;
    if (!box.matches || !box.matches('input[data-step]')) { return; }
    done[Number(box.getAttribute('data-step'))] = box.checked;
    save();
    render();
  });

  var reset = document.querySelector('[data-reset]');
  if (reset) {
    var armed = false;
    reset.addEventListener('click', function () {
      if (!armed) {
        armed = true;
        reset.textContent = 'Click again to clear all ticks on this device';
        setTimeout(function () { armed = false; reset.textContent = 'Clear my progress on this device'; }, 6000);
        return;
      }
      done = {};
      save();
      render();
      armed = false;
      reset.textContent = 'Progress cleared';
    });
  }

  window.addEventListener('storage', function (e) { if (e.key === KEY) { load(); render(); } });
})();
