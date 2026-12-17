// Light and dark toggle. The choice is saved; until then the page follows the device.
(function () {
  var root = document.documentElement;
  var toggle = document.querySelector('.theme-toggle');
  var deviceDark = window.matchMedia('(prefers-color-scheme: dark)');
  function saved() {
    try { return localStorage.getItem('theme'); } catch (e) { return null; }
  }
  function show() {
    toggle.setAttribute('aria-pressed', root.getAttribute('data-theme') === 'dark' ? 'true' : 'false');
  }
  toggle.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    show();
  });
  deviceDark.addEventListener('change', function (e) {
    if (saved() !== 'light' && saved() !== 'dark') {
      root.setAttribute('data-theme', e.matches ? 'dark' : 'light');
      show();
    }
  });
  show();
  toggle.hidden = false;
})();

// Dots around the mouse pointer. Touch screens never get it, and it trails the pointer
// slightly unless the device asks for reduced motion.
(function () {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var R = 170;
  var dots = document.createElement('div');
  dots.className = 'cursor-dots';
  dots.setAttribute('aria-hidden', 'true');
  document.body.appendChild(dots);
  var x = 0, y = 0, tx = 0, ty = 0, frame = 0;
  function place() {
    dots.style.transform = 'translate(' + (x - R) + 'px, ' + (y - R) + 'px)';
    // Keep the dots on a fixed grid so they are revealed, not dragged along
    dots.style.backgroundPosition = (R - x) + 'px ' + (R - y) + 'px';
  }
  function step() {
    var ease = calm.matches ? 1 : 0.2;
    x += (tx - x) * ease;
    y += (ty - y) * ease;
    place();
    frame = Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3 ? requestAnimationFrame(step) : 0;
  }
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    tx = e.clientX;
    ty = e.clientY;
    if (!dots.classList.contains('on')) {
      x = tx;
      y = ty;
      place();
      dots.classList.add('on');
    }
    if (!frame) frame = requestAnimationFrame(step);
  });
  // Fade out when the pointer leaves the window
  document.addEventListener('mouseout', function (e) {
    if (!e.relatedTarget) dots.classList.remove('on');
  });
})();

// Contents list: mark the section being read. A clicked link stays marked while the page
// scrolls to it, until the visitor scrolls or clicks again.
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.toc a'));
  if (!links.length) return;
  var targets = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var picked = -1;
  var queued = false;
  function mark(n) {
    links.forEach(function (a, i) {
      if (i === n) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  function update() {
    queued = false;
    if (picked > -1) { mark(picked); return; }
    // The current section is the last heading above a line 30% of the way down the window.
    // The last headings can never scroll that high, so over the final screen of the page the
    // line slides down to the bottom of the window and each of them gets its turn.
    var view = window.innerHeight;
    var left = document.documentElement.scrollHeight - view - window.scrollY;
    var line = view * 0.3 + Math.max(0, view - left) * 0.7;
    var n = -1;
    targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top <= line) n = i; });
    mark(n);
  }
  function queue() {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  }
  links.forEach(function (a, i) {
    a.addEventListener('click', function () { picked = i; mark(i); });
  });
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (type) {
    window.addEventListener(type, function () {
      if (picked > -1) { picked = -1; queue(); }
    }, { passive: true });
  });
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
})();
