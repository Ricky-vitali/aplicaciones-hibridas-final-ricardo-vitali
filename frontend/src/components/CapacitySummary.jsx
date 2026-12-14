// Resumen de cupos: capacidad total, lugares reservados (reservas activas) y disponibles.
const CapacitySummary = ({ capacity, reserved, compact = false }) => {
  const available = Math.max(capacity - reserved, 0);
  const percent = capacity > 0 ? Math.min(Math.round((reserved / capacity) * 100), 100) : 0;

  return (
    <div className={`capacity-summary${compact ? ' compact' : ''}`}>
      <dl className="capacity-numbers">
        <div><dt>Capacidad</dt><dd>{capacity}</dd></div>
        <div><dt>Reservados</dt><dd>{reserved}</dd></div>
        <div><dt>Disponibles</dt><dd>{available}</dd></div>
      </dl>
      <div className="capacity-bar" role="img" aria-label={`${reserved} de ${capacity} lugares reservados`}>
        <span style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
};

export default CapacitySummary;
