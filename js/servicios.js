/* Servicios: marca en el índice el servicio que estás leyendo.
   Sin este fichero el índice sigue siendo una lista de enlaces normal. */
(function () {
  var nav = document.querySelector('[data-index]');
  if (!nav) return;
  var links = [].slice.call(nav.querySelectorAll('li a'));
  var items = links.map(function (a) { return document.getElementById(a.hash.slice(1)); });
  var at = -1, queued = false;

  /* Actual: el último servicio cuyo borde superior ha pasado el 40 % de la pantalla. */
  function update() {
    var line = innerHeight * 0.4, i = 0;
    queued = false;
    items.forEach(function (el, k) { if (el && el.getBoundingClientRect().top <= line) i = k; });
    if (i === at) return;
    at = i;
    nav.style.setProperty('--at', i);
    links.forEach(function (a, k) {
      if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }

  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  update();
})();
