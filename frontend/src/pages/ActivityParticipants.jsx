import { useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import { getActivityParticipants } from '../services/activityService';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import CapacitySummary from '../components/CapacitySummary';
import Pagination from '../components/Pagination';
import usePaginatedList from '../hooks/usePaginatedList';
import { formatDate, formatDateTime } from '../utils/format';

// Vista de consulta para el organizador (o un admin): quién reservó y cuántos lugares.
const ActivityParticipants = ({ backTo = '/my-activities' }) => {
  const { id } = useParams();
  const list = usePaginatedList(getActivityParticipants, { pageSize: 10, filters: { id } });
  const { data, loading } = list;
  const titleRef = useRef(null);
  const status = list.error?.response?.status;
  const error = list.error && (status === 403
    ? 'Solo el organizador de la actividad o un administrador pueden ver sus participantes.'
    : status === 404 || status === 400
      ? 'La actividad no existe o fue eliminada.'
      : 'No se pudieron cargar los participantes.');

  // Al cambiar de página solo se recarga la tabla: los totales son de toda la actividad.
  if (loading && !data) return <Loader />;

  return (
    <div className="page">
      <div className="container">
        <Link to={backTo} className="btn btn-ghost btn-sm back-link">← Volver</Link>
        <ErrorMessage message={error} />

        {data && (
          <>
            <div className="page-header">
              <h1 className="page-title" ref={titleRef} tabIndex={-1}>Participantes</h1>
              <p className="page-subtitle">
                <Link to={`/activities/${data.activity._id}`} className="link-strong">{data.activity.title}</Link>
                {' · '}{formatDateTime(data.activity.date)} h
              </p>
            </div>

            <div className="card mb-2">
              <div className="card-body">
                <CapacitySummary capacity={data.totals.capacity} reserved={data.totals.reservedSeats} />
                <p className="text-sm text-muted m-0 mt-1">
                  {data.totals.activeReservations} reserva{data.totals.activeReservations !== 1 ? 's' : ''} activa{data.totals.activeReservations !== 1 ? 's' : ''}
                  {' '}ocupa{data.totals.activeReservations === 1 ? '' : 'n'} {data.totals.reservedSeats} lugar{data.totals.reservedSeats !== 1 ? 'es' : ''}
                  {data.totals.cancelledReservations > 0 && ` · ${data.totals.cancelledReservations} cancelada${data.totals.cancelledReservations !== 1 ? 's' : ''} (no ocupan lugar)`}
                </p>
              </div>
            </div>

            {loading ? (
              <Loader />
            ) : list.total === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon" aria-hidden="true"><Users size="1em" strokeWidth={1.5} aria-hidden="true" /></div>
                <h2 className="empty-state-title">Todavía no hay reservas</h2>
                <p className="empty-state-text">Cuando alguien reserve, lo vas a ver acá.</p>
              </div>
            ) : (
              <>
                <div className="table-container">
                  <table className="table">
                    <caption className="sr-only">Reservas de {data.activity.title}</caption>
                    <thead>
                      <tr>
                        <th scope="col">Participante</th>
                        <th scope="col">Lugares</th>
                        <th scope="col">Estado</th>
                        <th scope="col">Fecha de reserva</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.participants.map((r) => (
                        <tr key={r._id}>
                          <td className="cell-strong">{r.user?.name || 'Usuario eliminado'}</td>
                          <td>{r.quantity}</td>
                          <td>
                            <span className={`badge ${r.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                              {r.status === 'active' ? 'Activa' : 'Cancelada'}
                            </span>
                          </td>
                          <td className="nowrap">{formatDate(r.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination list={list} label="Paginación de participantes" targetRef={titleRef} />
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ActivityParticipants;
