import { Calendar, MapPin } from 'lucide-react';
import { formatDate, formatPrice } from '../utils/format';

const DATE_TIME = { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' };

// Componente de presentación: la cancelación la resuelve la página (MyReservations).
const ReservationCard = ({ reservation, onCancel, cancelling = false }) => {
  const activity = reservation.activity;
  const isActive = reservation.status === 'active';

  return (
    <article className="card">
      <div className="card-body reservation-card">
        <div className="reservation-card-header">
          <div>
            <h3 className="reservation-card-title">{activity?.title || 'Actividad eliminada'}</h3>
            <div className="meta-item mt-1">
              <Calendar size={16} aria-hidden="true" /> {activity?.date ? formatDate(activity.date, DATE_TIME) : 'Sin fecha'}
            </div>
            {activity?.location && (
              <div className="meta-item"><MapPin size={16} aria-hidden="true" /> {activity.location}</div>
            )}
          </div>
          <span className={`badge ${isActive ? 'badge-success' : 'badge-danger'}`}>
            {isActive ? 'Activa' : 'Cancelada'}
          </span>
        </div>

        <div className="tags-row">
          <span className="badge badge-secondary">Cantidad: {reservation.quantity}</span>
          {activity?.category && <span className="badge badge-primary">{activity.category}</span>}
          {activity?.price !== undefined && (
            <span className="badge badge-secondary">{formatPrice(activity.price)}</span>
          )}
        </div>

        <div className="text-sm text-muted">
          Reservado el {formatDate(reservation.createdAt)}
        </div>

        {isActive && onCancel && (
          <button
            type="button"
            className="btn btn-outline-danger btn-sm align-start"
            onClick={() => onCancel(reservation)}
            disabled={cancelling}
          >
            {cancelling ? 'Cancelando...' : 'Cancelar reserva'}
          </button>
        )}
      </div>
    </article>
  );
};

export default ReservationCard;
