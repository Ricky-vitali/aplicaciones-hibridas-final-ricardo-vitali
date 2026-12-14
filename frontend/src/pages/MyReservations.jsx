import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import { getMyReservations, cancelReservation } from '../services/reservationService';
import ReservationCard from '../components/ReservationCard';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import usePaginatedList from '../hooks/usePaginatedList';

const ACTIVE = { status: 'active' };
const CANCELLED = { status: 'cancelled' };

// Un grupo (activas o canceladas) con su propio total y su propia paginación.
const ReservationGroup = ({ title, list, muted = false, onCancel, cancellingId }) => {
  const titleRef = useRef(null);
  if (list.total === 0) return null;
  return (
    <section className="reservation-group">
      <h2 className={`section-title${muted ? ' text-muted' : ''}`} ref={titleRef} tabIndex={-1}>{title} ({list.total})</h2>
      {list.loading ? (
        <Loader />
      ) : (
        <>
          <div className="grid grid-gap-sm">
            {list.data.reservations.map((r) => (
              <ReservationCard key={r._id} reservation={r} onCancel={onCancel} cancelling={cancellingId === r._id} />
            ))}
          </div>
          <Pagination list={list} label={`Paginación de reservas ${title.toLowerCase()}`} targetRef={titleRef} />
        </>
      )}
    </section>
  );
};

const MyReservations = () => {
  const active = usePaginatedList(getMyReservations, { pageSize: 10, filters: ACTIVE });
  const cancelled = usePaginatedList(getMyReservations, { pageSize: 10, filters: CANCELLED });
  const [actionError, setActionError] = useState('');
  const [toCancel, setToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadError = active.error || cancelled.error;
  const firstLoad = [active, cancelled].some((list) => list.loading && !list.data);
  const total = active.total + cancelled.total;
  const cancellingId = cancelling ? toCancel?._id : null;

  const confirmCancel = async () => {
    setCancelling(true);
    setActionError('');
    try {
      await cancelReservation(toCancel._id);
      // La reserva pasa de un grupo al otro.
      active.reload();
      cancelled.reload();
      setToCancel(null);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Error al cancelar la reserva');
      setToCancel(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="page">
      <div className="container container-narrow">
        <div className="page-header">
          <h1 className="page-title">Mis reservas</h1>
          <p className="page-subtitle">{total} reserva{total !== 1 ? 's' : ''} en total</p>
        </div>

        <ErrorMessage message={actionError || (loadError && 'Error al cargar las reservas')} />

        {firstLoad ? (
          <Loader />
        ) : total === 0 ? (
          !loadError && (
            <div className="empty-state">
              <div className="empty-state-icon" aria-hidden="true"><ClipboardList size="1em" strokeWidth={1.5} aria-hidden="true" /></div>
              <h2 className="empty-state-title">No tenés reservas aún</h2>
              <p className="empty-state-text">Explorá las actividades disponibles y hacé tu primera reserva.</p>
              <Link to="/activities" className="btn btn-primary">Ver actividades</Link>
            </div>
          )
        ) : (
          <>
            <ReservationGroup title="Activas" list={active} onCancel={setToCancel} cancellingId={cancellingId} />
            <ReservationGroup title="Canceladas" list={cancelled} muted onCancel={setToCancel} cancellingId={cancellingId} />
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
