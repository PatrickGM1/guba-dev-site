// Three small jobs. Equipment sits on whole rack units, so pad each panel down
// to the next 48px boundary and the rail's U numbers line up with panel edges.
// And the cabinet lights: the rocker in the top strip flips light/dark and
// remembers it; with nothing stored the OS setting wins.
// And the idle life of the rack: LEDs flicker with traffic, unless reduced motion is on.
(function () {
  var U = 48;
  var root = document.documentElement;

  function fit() {
    var panels = document.querySelectorAll('.bezel, .server, .panel');
    var i, el, h, rem, pad;
    for (i = 0; i < panels.length; i++) panels[i].style.paddingBottom = '';
    // innermost first, so a parent measures its children already snapped
    for (i = panels.length - 1; i >= 0; i--) {
      el = panels[i];
      h = el.getBoundingClientRect().height;
      rem = (U - (h % U)) % U;
      if (rem < 0.5) continue;
      pad = parseFloat(getComputedStyle(el).paddingBottom) || 0;
      el.style.paddingBottom = (pad + rem) + 'px';
    }
  }
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  var t;
  addEventListener('resize', function () { clearTimeout(t); t = setTimeout(fit, 80); });

  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  idle();
  trace();

  var rocker = document.querySelector('.rocker');
  if (!rocker) return;
  function isDark() {
    var set = root.getAttribute('data-theme');
    if (set) return set === 'dark';
    return matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function paint() {
    var dark = isDark();
    rocker.setAttribute('aria-pressed', dark ? 'true' : 'false');
    rocker.setAttribute('aria-label', dark ? 'Switch to the white cabinet' : 'Switch to the black cabinet');
  }
  rocker.addEventListener('click', function () {
    var next = isDark() ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('cabinet', next); } catch (e) {}
    paint();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint);
  paint();

  // the nth link on the page owns the nth cable in the run beside the name
  function trace() {
    var strands = document.querySelectorAll('.loom.run .c');
    if (!strands.length) return;
    var rows = Array.from(document.querySelectorAll('.ports > li, .servers > li'));
    var hot = null;
    function show(e) {
      var row = e.target.closest && e.target.closest('.ports > li, .servers > li');
      var next = strands[rows.indexOf(row)] || null;
      if (next === hot) return;
      if (hot) hot.classList.remove('hot');
      if (next) next.classList.add('hot');
      hot = next;
    }
    document.addEventListener('pointerover', show);
    document.addEventListener('focusin', show);
  }

  function idle() {
    var leds = document.querySelectorAll('.port .led.up, .sled .led.up, .nic .led.up');
    if (!leds.length || !window.IntersectionObserver) return;
    var timer = 0, seen = new Set();
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
      wake();
    });
    leds.forEach(function (l) { io.observe(l); });

    function wake() {
      if (!timer && seen.size && !calm.matches) timer = setTimeout(blip, 1500); // after link-up
    }
    function blip() {
      timer = 0;
      if (calm.matches || !seen.size) return;
      if (!document.hidden) {
        var pool = Array.from(seen);
        var led = pool[Math.floor(Math.random() * pool.length)];
        led.classList.add('blip');
        setTimeout(function () { led.classList.remove('blip'); }, 60 + Math.random() * 80);
        // a drive LED also moves its sled's activity row, a few segments at a time
        var sled = led.closest('.sled');
        if (sled) {
          var load = +sled.style.getPropertyValue('--load') || 3;
          load += Math.round(Math.random() * 6 - 3);
          sled.style.setProperty('--load', Math.max(1, Math.min(10, load)));
        }
      }
      // traffic comes in bursts with gaps between them
      timer = setTimeout(blip, Math.random() < 0.7 ? 90 + Math.random() * 160 : 500 + Math.random() * 900);
    }
    calm.addEventListener('change', wake);
  }
})();
