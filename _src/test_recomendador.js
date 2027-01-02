/* node _src/test_recomendador.js
   Comprueba la tabla y las reglas de recomendar(), en js/recomendador.js. */
const assert = require('node:assert');
const { recomendar } = require('../js/recomendador.js');

const CM = 'cleaner-manager';
/* problema: servicio y segundo */
const TABLA = {
  ingresos:    ['listing', 'operations'],
  tiempo:      ['operations', 'listing'],
  limpiezas:   [CM, 'operations'],
  lejos:       ['operations', 'mantenimiento'],
  automatizar: ['hogar', CM],
  gestora:     ['operations', CM],
  empezando:   ['listing', 'operations'],
  estado:      ['mantenimiento', 'interiorismo'],
};
const NOTAS = { malaga: null, costa: 'bajo-consulta', fuera: 'a-distancia' };
/* Cactus (id interno: cleaner-manager) es una app: se usa igual en cualquier zona y no lleva nota */
const SIN_NOTA = { servicio: CM, segundo: 'operations', nota: null };
/* Lo que cambia fuera de la Costa del Sol, donde no se trabaja en persona */
const FUERA = {
  lejos:       { servicio: 'operations', segundo: CM, nota: 'a-distancia' },
  automatizar: { servicio: 'hogar', segundo: CM, nota: 'solo-consultoria' },
  estado:      { servicio: null, segundo: null, nota: 'sin-cobertura' },
};

let casos = 0;
for (const [problema, [servicio, segundo]] of Object.entries(TABLA)) {
  for (const [zona, nota] of Object.entries(NOTAS)) {
    const esperado = problema === 'limpiezas' ? SIN_NOTA : zona === 'fuera' && FUERA[problema] || { servicio, segundo, nota };
    assert.deepStrictEqual(recomendar(problema, zona), esperado, `${problema} ${zona}`);
    casos++;
  }
}
assert.strictEqual(casos, 24);

/* Un valor desconocido en cualquiera de los dos devuelve null */
for (const raro of ['', 'otro', 'constructor', '__proto__', null, undefined]) {
  assert.strictEqual(recomendar(raro, 'malaga'), null);
  assert.strictEqual(recomendar('ingresos', raro), null);
}

console.log(`recomendador: ${casos} casos correctos`);
