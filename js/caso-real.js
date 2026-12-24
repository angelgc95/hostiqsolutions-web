/* Caso real · comparador de recreación y foto real. Sin dependencias.
   El control es el <input type="range"> (teclado y lectores de pantalla); el puntero
   solo le cambia el valor. Si este fichero no carga, quedan las dos imágenes enteras. */
(function () {
  [].forEach.call(document.querySelectorAll('[data-ba]'), function (ba) {
    var frame = ba.querySelector('.ba__frame'), range = ba.querySelector('.ba__range');
    var tag = ba.querySelector('.ba__tag--rec'), min = 0;

    function paint() {
      var w = frame.offsetWidth, v = range.value / 100;
      frame.style.setProperty('--v', v);
      range.setAttribute('aria-valuetext', range.dataset.valuetext.replace('{n}', Math.round((min + (w - min) * v) / w * 100)));
    }
    /* Ancho mínimo de la recreación: el de su etiqueta, para que siempre se lea. */
    function measure() {
      min = tag.offsetLeft + tag.offsetWidth + 10;
      frame.style.setProperty('--min', min + 'px');
      paint();
    }
    function drag(e) {
      var r = frame.getBoundingClientRect();
      range.value = (e.clientX - r.left - min) / (r.width - min) * 100;
      paint();
    }

    ba.classList.add('ba--live');
    measure();
    range.addEventListener('input', paint);
    addEventListener('resize', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    frame.addEventListener('pointerdown', function (e) {
      frame.setPointerCapture(e.pointerId);
      drag(e);
    });
    frame.addEventListener('pointermove', function (e) {
      if (frame.hasPointerCapture(e.pointerId)) drag(e);
    });
  });
})();
