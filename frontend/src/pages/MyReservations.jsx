import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import { getMyReservations, cancelReservation } from '../services/reservationService';
import ReservationCard from '../components/ReservationCard';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import ConfirmDialog from '../components/ConfirmDialog';

const MyReservations = () => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toCancel, setToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const fetchReservations = async () => {
      try {
        const data = await getMyReservations();
        setReservations(data.reservations);
      } catch {
        setError('Error al cargar las reservas');
      } finally {
        setLoading(false);
      }
    };
    fetchReservations();
  }, []);

  const confirmCancel = async () => {
    setCancelling(true);
    setError('');
    try {
      await cancelReservation(toCancel._id);
      setReservations((prev) =>
        prev.map((r) => (r._id === toCancel._id ? { ...r, status: 'cancelled' } : r))
      );
      setToCancel(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Error al cancelar la reserva');
      setToCancel(null);
    } finally {
      setCancelling(false);
    }
  };

  const active = reservations.filter((r) => r.status === 'active');
  const cancelled = reservations.filter((r) => r.status === 'cancelled');

  const renderGroup = (title, items, muted = false) => items.length > 0 && (
    <section className="reservation-group">
      <h2 className={`section-title${muted ? ' text-muted' : ''}`}>{title} ({items.length})</h2>
      <div className="grid grid-gap-sm">
        {items.map((r) => (
          <ReservationCard
            key={r._id}
            reservation={r}
            onCancel={setToCancel}
            cancelling={cancelling && toCancel?._id === r._id}
          />
        ))}
      </div>
    </section>
  );

  return (
    <div className="page">
      <div className="container container-narrow">
        <div className="page-header">
          <h1 className="page-title">Mis reservas</h1>
          <p className="page-subtitle">{reservations.length} reserva{reservations.length !== 1 ? 's' : ''} en total</p>
        </div>

        <ErrorMessage message={error} />

        {loading ? (
          <Loader />
        ) : reservations.length === 0 ? (
          !error && (
            <div className="empty-state">
              <div className="empty-state-icon" aria-hidden="true"><ClipboardList size="1em" strokeWidth={1.5} aria-hidden="true" /></div>
              <h2 className="empty-state-title">No tenés reservas aún</h2>
              <p className="empty-state-text">Explorá las actividades disponibles y hacé tu primera reserva.</p>
              <Link to="/activities" className="btn btn-primary">Ver actividades</Link>
            </div>
          )
        ) : (
          <>
            {renderGroup('Activas', active)}
            {renderGroup('Canceladas', cancelled, true)}
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(toCancel)}
        title="¿Cancelar esta reserva?"
        message={toCancel && `Se liberarán ${toCancel.quantity} cupo(s) de "${toCancel.activity?.title || 'la actividad'}". La reserva quedará en tu historial como cancelada.`}
        confirmLabel="Sí, cancelar reserva"
        danger
        loading={cancelling}
        onConfirm={confirmCancel}
        onCancel={() => setToCancel(null)}
      />
    </div>
  );
};

export default MyReservations;
