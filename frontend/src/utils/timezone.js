// Zona horaria de las actividades: todas se muestran y editan en hora de Buenos Aires.
// En la base se guarda el instante en UTC; esta conversión no usa la zona del navegador.
export const ACTIVITY_TIME_ZONE = 'America/Argentina/Buenos_Aires';
export const ACTIVITY_TIME_ZONE_LABEL = 'Hora de Argentina (Buenos Aires, UTC−3)';

const pad = (n) => String(n).padStart(2, '0');

const partsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: ACTIVITY_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

// Fecha y hora "de reloj" en Buenos Aires para un instante dado.
export const getZonedParts = (value) => {
  const parts = Object.fromEntries(
    partsFormatter.formatToParts(new Date(value)).map((p) => [p.type, p.value])
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour) % 24,
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
};

// Diferencia (ms) entre la hora de Buenos Aires y UTC en ese instante.
const zoneOffset = (timestamp) => {
  const p = getZonedParts(timestamp);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(timestamp / 1000) * 1000;
};

// Instante guardado (ISO UTC) -> { date: 'YYYY-MM-DD', time: 'HH:MM' } en Buenos Aires.
export const toZonedInput = (value) => {
  if (!value) return { date: '', time: '' };
  const p = getZonedParts(value);
  return { date: `${p.year}-${pad(p.month)}-${pad(p.day)}`, time: `${pad(p.hour)}:${pad(p.minute)}` };
};

// { date, time } en Buenos Aires -> instante ISO en UTC, listo para enviar a la API.
export const fromZonedInput = (date, time) => {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const wallClockAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  // Se corrige con el desfase de la zona; se recalcula por si cambiara en ese instante.
  let result = wallClockAsUtc - zoneOffset(wallClockAsUtc);
  result = wallClockAsUtc - zoneOffset(result);
  return new Date(result).toISOString();
};

// Día de hoy en Buenos Aires ('YYYY-MM-DD').
export const todayInZone = () => toZonedInput(Date.now()).date;
