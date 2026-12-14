import { useEffect, useId, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { ACTIVITY_TIME_ZONE_LABEL, todayInZone } from '../utils/timezone';

// Calendario + selector de horario, sin librerías.
// Trabaja con fechas "de reloj" en Buenos Aires como texto ('YYYY-MM-DD' y 'HH:MM');
// los cálculos de días usan Date.UTC, así nunca interviene la zona horaria del navegador.

const WEEKDAYS = [
  { short: 'Lu', long: 'lunes' }, { short: 'Ma', long: 'martes' }, { short: 'Mi', long: 'miércoles' },
  { short: 'Ju', long: 'jueves' }, { short: 'Vi', long: 'viernes' }, { short: 'Sá', long: 'sábado' },
  { short: 'Do', long: 'domingo' },
];
const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'));
const MINUTE_STEPS = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

const pad = (n) => String(n).padStart(2, '0');
const toKey = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const parseKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return { y, m, d };
};
const utcDate = (key) => {
  const { y, m, d } = parseKey(key);
  return new Date(Date.UTC(y, m - 1, d));
};
const addDays = (key, days) => {
  const date = utcDate(key);
  date.setUTCDate(date.getUTCDate() + days);
  return toKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
};
const daysInMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const addMonths = (key, months) => {
  const { y, m, d } = parseKey(key);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const ty = target.getUTCFullYear();
  const tm = target.getUTCMonth() + 1;
  return toKey(ty, tm, Math.min(d, daysInMonth(ty, tm)));
};
const weekdayIndex = (key) => (utcDate(key).getUTCDay() + 6) % 7; // lunes = 0

const longDateFormatter = new Intl.DateTimeFormat('es-AR', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const monthFormatter = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

export const describeDate = (key) => longDateFormatter.format(utcDate(key));

const DateTimePicker = ({ id, date, time, onChange, minDate, error, errorId }) => {
  const today = todayInZone();
  const initialView = date || (minDate && minDate > today ? minDate : today);
  const [focusedKey, setFocusedKey] = useState(initialView);
  const [shouldFocus, setShouldFocus] = useState(false);
  const gridRef = useRef(null);
  const titleId = useId();
  const hintId = useId();

  const { y: viewYear, m: viewMonth } = parseKey(focusedKey);
  const firstOfMonth = toKey(viewYear, viewMonth, 1);
  const isDisabled = (key) => Boolean(minDate) && key < minDate;
  const canGoPrev = !minDate || firstOfMonth > minDate.slice(0, 8) + '01';

  // Mueve el foco del teclado al día activo después de navegar con flechas.
  useEffect(() => {
    if (!shouldFocus) return;
    gridRef.current?.querySelector(`[data-day="${focusedKey}"]`)?.focus();
    setShouldFocus(false);
  }, [focusedKey, shouldFocus]);

  const selectDay = (key) => {
    if (isDisabled(key)) return;
    setFocusedKey(key);
    onChange({ date: key, time });
  };

  const moveFocus = (key) => {
    setFocusedKey(key);
    setShouldFocus(true);
  };

  const handleKeyDown = (e) => {
    const moves = {
      ArrowLeft: () => addDays(focusedKey, -1),
      ArrowRight: () => addDays(focusedKey, 1),
      ArrowUp: () => addDays(focusedKey, -7),
      ArrowDown: () => addDays(focusedKey, 7),
      Home: () => addDays(focusedKey, -weekdayIndex(focusedKey)),
      End: () => addDays(focusedKey, 6 - weekdayIndex(focusedKey)),
      PageUp: () => addMonths(focusedKey, -1),
      PageDown: () => addMonths(focusedKey, 1),
    };
    if (!moves[e.key]) return;
    e.preventDefault();
    moveFocus(moves[e.key]());
  };

  // Celdas del mes: espacios vacíos hasta el primer día y luego cada día.
  const leading = weekdayIndex(firstOfMonth);
  const cells = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth(viewYear, viewMonth) }, (_, i) => toKey(viewYear, viewMonth, i + 1)),
  ];
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    const week = cells.slice(i, i + 7);
    while (week.length < 7) week.push(null);
    weeks.push(week);
  }

  // Si el horario guardado no coincide con los pasos de 5 minutos, igual se ofrece.
  const [hour, minute] = time ? time.split(':') : ['', ''];
  const minuteOptions = minute && !MINUTE_STEPS.includes(minute) ? [...MINUTE_STEPS, minute].sort() : MINUTE_STEPS;
  const setTime = (nextHour, nextMinute) => {
    onChange({ date, time: `${nextHour || '00'}:${nextMinute || '00'}` });
  };

  const describedBy = [hintId, error ? errorId : null].filter(Boolean).join(' ');

  return (
    <div className={`datetime-picker${error ? ' has-error' : ''}`}>
      <div className="calendar">
        <div className="calendar-header">
          <button type="button" className="calendar-nav" onClick={() => setFocusedKey(addMonths(focusedKey, -1))}
            disabled={!canGoPrev} aria-label="Mes anterior">
            <span aria-hidden="true">‹</span>
          </button>
          <h3 id={titleId} className="calendar-title" aria-live="polite">
            {capitalize(monthFormatter.format(utcDate(firstOfMonth)))}
          </h3>
          <button type="button" className="calendar-nav" onClick={() => setFocusedKey(addMonths(focusedKey, 1))}
            aria-label="Mes siguiente">
            <span aria-hidden="true">›</span>
          </button>
        </div>

        <table className="calendar-grid" aria-labelledby={titleId} aria-describedby={describedBy}
          ref={gridRef} onKeyDown={handleKeyDown}>
          <thead>
            <tr>
              {WEEKDAYS.map((w) => (
                <th key={w.short} scope="col" abbr={w.long}>{w.short}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week.find(Boolean)}>
                {week.map((key, i) => {
                  if (!key) return <td key={`empty-${i}`} />;
                  const disabled = isDisabled(key);
                  const selected = key === date;
                  return (
                    <td key={key}>
                      <button
                        type="button"
                        data-day={key}
                        className={`calendar-day${selected ? ' selected' : ''}${key === today ? ' today' : ''}`}
                        tabIndex={key === focusedKey ? 0 : -1}
                        aria-pressed={selected}
                        aria-disabled={disabled || undefined}
                        aria-current={key === today ? 'date' : undefined}
                        aria-label={`${describeDate(key)}${disabled ? ', no disponible' : ''}`}
                        onClick={() => selectDay(key)}
                        onFocus={() => setFocusedKey(key)}
                      >
                        {parseKey(key).d}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p id={hintId} className="form-hint calendar-hint">
          Usá las flechas para moverte entre días y Re Pág / Av Pág para cambiar de mes.
        </p>
      </div>

      <div className="time-picker">
        <div className="time-picker-fields">
          <div className="form-group m-0">
            <label className="form-label" htmlFor={`${id}-hour`}>Hora</label>
            <select id={`${id}-hour`} className="form-input" value={hour}
              onChange={(e) => setTime(e.target.value, minute)}
              aria-describedby={error ? errorId : undefined}>
              <option value="" disabled>--</option>
              {HOURS.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
          </div>
          <span className="time-separator" aria-hidden="true">:</span>
          <div className="form-group m-0">
            <label className="form-label" htmlFor={`${id}-minute`}>Minutos</label>
            <select id={`${id}-minute`} className="form-input" value={minute}
              onChange={(e) => setTime(hour, e.target.value)}
              aria-describedby={error ? errorId : undefined}>
              <option value="" disabled>--</option>
              {minuteOptions.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        </div>

        <div className="datetime-summary" aria-live="polite">
          <span className="datetime-summary-label">Seleccionado</span>
          <strong>
            {date ? capitalize(describeDate(date)) : 'Sin fecha'}
            {time ? `, ${time} h` : ''}
          </strong>
        </div>
        <p className="timezone-note">
          <Clock size={14} aria-hidden="true" /> {ACTIVITY_TIME_ZONE_LABEL}
        </p>
      </div>
    </div>
  );
};

export default DateTimePicker;
