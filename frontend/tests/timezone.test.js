// Pruebas de la conversión de fechas del frontend (node:test, sin dependencias).
// Cada caso se repite con distintas zonas horarias del "navegador" (process.env.TZ):
// el resultado debe ser siempre el mismo porque la conversión usa la zona de las actividades.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toZonedInput, fromZonedInput } from '../src/utils/timezone.js';
import { formatDateTime } from '../src/utils/format.js';

const BROWSER_ZONES = ['UTC', 'America/Argentina/Buenos_Aires', 'Asia/Tokyo', 'America/Los_Angeles', 'Europe/Madrid'];

const inEachZone = (fn) => {
  const original = process.env.TZ;
  try {
    for (const zone of BROWSER_ZONES) {
      process.env.TZ = zone;
      fn(zone);
    }
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
};

test('un instante UTC se muestra en hora de Buenos Aires', () => {
  inEachZone((zone) => {
    assert.deepEqual(toZonedInput('2027-03-15T21:30:00.000Z'), { date: '2027-03-15', time: '18:30' }, zone);
    // Cerca de medianoche UTC el día en Buenos Aires es el anterior.
    assert.deepEqual(toZonedInput('2027-01-01T02:00:00.000Z'), { date: '2026-12-31', time: '23:00' }, zone);
  });
});

test('la fecha y hora elegidas en Buenos Aires se convierten al instante UTC correcto', () => {
  inEachZone((zone) => {
    assert.equal(fromZonedInput('2027-03-15', '18:30'), '2027-03-15T21:30:00.000Z', zone);
    assert.equal(fromZonedInput('2026-12-31', '23:00'), '2027-01-01T02:00:00.000Z', zone);
    assert.equal(fromZonedInput('2027-07-09', '00:00'), '2027-07-09T03:00:00.000Z', zone);
  });
});

test('ida y vuelta sin desplazamientos', () => {
  inEachZone((zone) => {
    for (const iso of ['2027-03-15T21:30:00.000Z', '2026-12-20T12:05:00.000Z', '2027-10-04T02:55:00.000Z']) {
      const { date, time } = toZonedInput(iso);
      assert.equal(fromZonedInput(date, time), iso, `${zone} ${iso}`);
    }
  });
});

test('el formato visible usa la zona de las actividades', () => {
  inEachZone((zone) => {
    assert.match(formatDateTime('2027-03-15T21:30:00.000Z'), /15 de marzo de 2027.*18:30/, zone);
  });
});
