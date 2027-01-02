/* Hostiq Solutions · movimiento e interacción. Sin dependencias.
   Va en el <head> sin defer: pone la clase "js" antes del primer pintado.
   Si este fichero no carga o falla, la clase no queda puesta y todo el contenido se ve. */
(function () {
  var d = document, root = d.documentElement;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  function clamp(n) { return n < 0 ? 0 : n > 1 ? 1 : n; }

  /* Cifra que cuenta una vez y termina en el texto exacto que ya traía el HTML.
     Solo cuentan los valores de 100 o más; el resto se queda en su valor final. */
  function count(el) {
    var end = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length;
    var done = el.textContent, t0;
    (function step(t) {
      t0 = t0 || t;
      var k = clamp((t - t0) / 1000);
      el.textContent = k < 1
        ? (end * (1 - Math.pow(1 - k, 4))).toLocaleString(root.lang, { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' })
        : done;
      if (k < 1) requestAnimationFrame(step);
    })(performance.now());
  }

  function init() {
    var header = d.querySelector('[data-header]'), toggle = d.querySelector('[data-menu-toggle]');
    var tracked = [].slice.call(d.querySelectorAll('[data-scroll]'));
    var last = scrollY, queued = false;

    /* Menú móvil */
    function menu(open) {
      header.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', open);
      toggle.setAttribute('aria-label', toggle.dataset[open ? 'close' : 'open']);
      if (open) header.querySelector('nav summary').focus();
    }
    if (header && toggle) {
      toggle.addEventListener('click', function () { menu(!header.classList.contains('menu-open')); });
      /* Con el menú abierto, ni el botón ni el desplegable mueven el foco al pulsarlos: así el
         focusout de abajo no cierra el menú justo antes del clic (Safari no los enfoca al pulsarlos). */
      header.addEventListener('mousedown', function (e) {
        if (header.classList.contains('menu-open') && e.target.closest('button,summary')) e.preventDefault();
      });
      header.addEventListener('focusout', function (e) {
        if (header.classList.contains('menu-open') && !header.contains(e.relatedTarget)) menu(false);
      });
      header.addEventListener('keydown', function (e) { if (e.key === 'Escape') { menu(false); toggle.focus(); } });
      header.addEventListener('click', function (e) { if (e.target.closest('nav a')) menu(false); });
      header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });
    }

    /* Desplegable de Soluciones: <details> nativo. Aquí solo se cierra: con Escape, al pulsar o
       enfocar fuera y al elegir una página. Escape va en captura para cerrar antes esto que el menú. */
    var drop = d.querySelector('[data-drop]');
    if (drop) {
      ['click', 'focusin'].forEach(function (type) {
        d.addEventListener(type, function (e) { if (!drop.contains(e.target) || (type === 'click' && e.target.closest('a'))) drop.open = false; });
      });
      d.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || !drop.open) return;
        e.stopPropagation();
        drop.open = false;
        drop.querySelector('summary').focus();
      }, true);
    }

    /* Scroll: cabecera que se compacta y, por debajo de 880 px, se esconde al bajar; y progreso de cada bloque [data-scroll].
       --p: 0 a 1 mientras el bloque cruza la pantalla. --f: 0 a 1 según lo recorre la línea de lectura.
       --q: como --p, pero vale 0 con la página arriba del todo aunque el bloque ya se vea al cargar. */
    function onScroll() {
      var y = scrollY, vh = innerHeight;
      queued = false;
      if (header) {
        header.classList.toggle('is-compact', y > 24);
        if (Math.abs(y - last) > 6) {
          header.classList.toggle('is-hidden', y > last && y > 200 && innerWidth < 880 && !header.classList.contains('menu-open'));
          last = y;
        }
      }
      if (calm) return;
      tracked.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > 2 * vh) return;
        el.style.setProperty('--p', clamp((vh - r.top) / (vh + r.height)).toFixed(4));
        var from = Math.min(vh, r.top + y);
        el.style.setProperty('--q', clamp((from - r.top) / (from + r.height)).toFixed(4));
        el.style.setProperty('--f', clamp((vh * 0.62 - r.top) / r.height).toFixed(4));
      });
    }
    addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();

    /* Entradas: cada [data-reveal] recibe .is-in una vez; cada [data-count] cuenta una vez. */
    var targets = [].slice.call(d.querySelectorAll('[data-reveal],[data-count]'));
    function enter(el) {
      el.classList.add('is-in');
      if (parseFloat(el.dataset.count) >= 100 && !calm) count(el);
    }
    function start() {
      if (!('IntersectionObserver' in window)) return targets.forEach(enter);
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); enter(e.target); } });
      }, { rootMargin: '0px 0px -10% 0px' });
      targets.forEach(function (el) { io.observe(el); });
    }
    /* Espera a las tipografías (con tope) para que el titular no entre con la letra de reserva. */
    var started = false;
    function go() { if (!started) { started = true; start(); } }
    requestAnimationFrame(function () {
      if (d.fonts && d.fonts.ready) d.fonts.ready.then(go);
      setTimeout(go, 500);
    });
  }

  function safe() {
    try { init(); } catch (e) { root.classList.remove('js'); }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', safe); else safe();
})();
