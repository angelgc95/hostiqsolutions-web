/* Recomendador: tres preguntas y un servicio por el que empezar. Sin red ni almacenamiento.
   recomendar() es pura y se prueba con node _src/test_recomendador.js. El resto solo corre en el
   navegador: enseña los textos que ya están en el HTML. Sin este fichero queda a la vista el
   botón de WhatsApp genérico. */
var PROBLEMAS = {
  ingresos: ['listing', 'operations'],
  tiempo: ['operations', 'listing'],
  limpiezas: ['cleaner-manager', 'operations'],
  lejos: ['operations', 'mantenimiento'],
  automatizar: ['hogar', 'cleaner-manager'],
  gestora: ['operations', 'cleaner-manager'],
  empezando: ['listing', 'operations'],
  estado: ['mantenimiento', 'interiorismo']
};
var NOTAS = { malaga: null, costa: 'bajo-consulta', fuera: 'a-distancia' };

/* El número de alojamientos no decide nada: solo viaja en el mensaje de WhatsApp. */
function recomendar(problema, zona) {
  if (!Object.hasOwn(PROBLEMAS, problema) || !Object.hasOwn(NOTAS, zona)) return null;
  var servicio = PROBLEMAS[problema][0], segundo = PROBLEMAS[problema][1], nota = NOTAS[zona];
  /* Cleaner Manager es una app: la zona de trabajo en persona no le afecta. */
  if (servicio === 'cleaner-manager') nota = null;
  if (zona === 'fuera') {
    /* Los arreglos y la ejecución del interiorismo solo se hacen en persona. */
    if (problema === 'estado') return { servicio: null, segundo: null, nota: 'sin-cobertura' };
    /* A distancia se asesora sobre los dispositivos, pero no se instalan. */
    if (problema === 'automatizar') nota = 'solo-consultoria';
    /* Quien vive lejos necesita coordinar a distancia, y Mantenimiento no llega hasta allí. */
    if (problema === 'lejos') segundo = 'cleaner-manager';
  }
  return { servicio: servicio, segundo: segundo, nota: nota };
}

if (typeof module !== 'undefined') module.exports = { recomendar: recomendar };

if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', function () {
  var box = document.querySelector('[data-reco]');
  if (!box) return;
  function $(s) { return box.querySelector(s); }
  var form = $('form'), pasos = [].slice.call(form.querySelectorAll('fieldset'));
  var aviso = $('[data-aviso]'), atras = $('[data-atras]'), resultado = $('[data-resultado]'), enlace = $('[data-enlace]');
  var paso = 0;

  /* Pasos 0, 1 y 2; el 3 es el resultado. */
  function ver(n) {
    paso = n;
    pasos.forEach(function (f, i) { f.hidden = i !== n; });
    form.hidden = n === pasos.length;
    resultado.hidden = !form.hidden;
    atras.hidden = n === 0;
    aviso.hidden = true;
    $('[data-ver]').hidden = n !== 2;
    $('[data-siguiente]').hidden = n === 2;
  }
  function ir(n) {
    ver(n);
    (pasos[n] ? pasos[n].querySelector('legend') : resultado.querySelector('h2')).focus();
  }
  function elegida(nombre) { return form.querySelector('[name="' + nombre + '"]:checked'); }
  function texto(el) { return el.textContent.trim(); }

  function recomendacion() {
    var c = elegida('cantidad'), p = elegida('problema'), z = elegida('zona');
    var r = c && p && z && recomendar(p.value, z.value);
    if (!r) return ir(0);
    /* Sin servicio no hay cobertura. Operations optimization ya incluye Cleaner Manager.
       La nota solo-consultoria va en lugar del motivo, que promete lo que a distancia no se hace. */
    var conApp = r.servicio === 'operations' && r.segundo === 'cleaner-manager';
    var si = !r.servicio ? [r.nota] : ['recomendado', 'servicio-' + r.servicio, 'nota-' + r.nota].concat(
      r.nota === 'solo-consultoria' ? [] : 'problema-' + p.value,
      conApp ? 'con-app' : ['despues', 'segundo-' + r.segundo]);
    resultado.querySelectorAll('[data-si]').forEach(function (el) { el.hidden = si.indexOf(el.dataset.si) < 0; });

    /* Cortar a 80 puede dejar medio emoji, que encodeURIComponent no admite: \p{Cs} lo quita. */
    var ciudad = form.elements.ciudad.value.slice(0, 80).replace(/\p{Cs}/gu, '').trim();
    var datos = {
      cantidad: texto(c.closest('label')),
      problema: texto(p.closest('label')),
      zona: texto(z.closest('label')) + (ciudad && ' (' + ciudad + ')')
    };
    if (r.servicio) {
      datos.servicio = r.nota === 'solo-consultoria' ? $('[data-servicio]').dataset.servicio : texto($('[data-si="servicio-' + r.servicio + '"]'));
      datos.segundo = conApp ? texto($('[data-si="con-app"] span')) : texto($('[data-si="despues"] span')) + ', ' + texto($('[data-si="segundo-' + r.segundo + '"]'));
    }
    var mensaje = (form.dataset.mensaje + '\n' + form.dataset[r.servicio ? 'recomendacion' : 'alternativas'])
      .replace(/\{(\w+)\}/g, function (_, k) { return datos[k]; });
    enlace.href = enlace.href.split('?')[0] + '?text=' + encodeURIComponent(mensaje);
    ir(3);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    aviso.hidden = !!pasos[paso].querySelector(':checked');
    if (!aviso.hidden) return;
    if (paso < 2) ir(paso + 1); else recomendacion();
  });
  form.addEventListener('change', function () { aviso.hidden = true; });
  atras.addEventListener('click', function () { ir(paso - 1); });
  $('[data-reinicio]').addEventListener('click', function () { form.reset(); ir(0); });

  ver(0);
  $('[data-con]').hidden = false;
  $('[data-sin]').hidden = true;
});
