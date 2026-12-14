import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import { getAllReservations, cancelReservation, deleteReservation } from '../services/reservationService';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import AdminNav from '../components/AdminNav';
import AdminSearch from '../components/AdminSearch';
import Pagination from '../components/Pagination';
import usePaginatedList from '../hooks/usePaginatedList';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDate } from '../utils/format';

const STATUS_FILTERS = [
  { value: 'all', label: 'Todas' },
  { value: 'active', label: 'Activas' },
  { value: 'cancelled', label: 'Canceladas' },
];

const AdminReservations = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const list = usePaginatedList(getAllReservations, {
    pageSize: 10,
    filters: {
      search: search.trim() || undefined,
      status: statusFilter === 'all' ? undefined : statusFilter,
    },
    debounce: 300,
  });
  const { loading, total } = list;
  const reservations = list.data?.reservations ?? [];
  const titleRef = useRef(null);
  const [actionError, setActionError] = useState('');
  // pending = { type: 'cancel' | 'delete', reservation }
  const [pending, setPending] = useState(null);
  const [processing, setProcessing] = useState(false);

  const handleConfirm = async () => {
    const { type, reservation } = pending;
    setProcessing(true);
    setActionError('');
    try {
      if (type === 'cancel') {
        await cancelReservation(reservation._id);
      } else {
        await deleteReservation(reservation._id);
      }
      list.reload();
    } catch (err) {
      setActionError(err.response?.data?.message || 'No se pudo completar la operación');
    } finally {
      setProcessing(false);
      setPending(null);
    }
  };

  // Cuentan todas las reservas, sin importar los filtros ni la página.
  const { total: reservationCount, active: activeCount } = list.data?.summary ?? { total: 0, active: 0 };
  const hasFilters = search.trim() || statusFilter !== 'all';

  const dialogText = () => {
    if (!pending) return null;
    const { type, reservation } = pending;
    const who = reservation.user?.name || 'el usuario';
    const what = reservation.activity?.title || 'la actividad';
    return type === 'cancel'
      ? `La reserva de ${who} para "${what}" pasará a estado cancelada y se liberarán ${reservation.quantity} cupo(s). El registro se conserva.`
      : `Se eliminará definitivamente el registro de la reserva de ${who} para "${what}"${reservation.status === 'active' ? ` y se liberarán ${reservation.quantity} cupo(s)` : ''}. Esta acción no se puede deshacer.`;
  };

  return (
    <div className="page">
      <div className="container">
        <AdminNav />
        <div className="page-header page-header-row">
          <div>
            <h1 className="page-title" ref={titleRef} tabIndex={-1}>Gestión de reservas</h1>
            <p className="page-subtitle">{reservationCount} reserva{reservationCount !== 1 ? 's' : ''} · {activeCount} activa{activeCount !== 1 ? 's' : ''}</p>
          </div>
          <div className="filter-field">
            <label htmlFor="reservation-status" className="form-label">Estado</label>
            <select id="reservation-status" className="form-input" value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}>
              {STATUS_FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>
        </div>

        <AdminSearch id="admin-reservations-search" label="Buscar reservas" placeholder="Buscar por usuario, email o actividad..."
          value={search} onChange={setSearch} />

        <ErrorMessage message={actionError || (list.error && 'Error al cargar las reservas')} />

        {loading ? (
          <Loader />
        ) : total === 0 ? (
          !list.error && (
            <div className="empty-state">
              <div className="empty-state-icon" aria-hidden="true"><ClipboardList size="1em" strokeWidth={1.5} aria-hidden="true" /></div>
              <h2 className="empty-state-title">No hay reservas{hasFilters ? ' con esos filtros' : ''}</h2>
            </div>
          )
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <caption className="sr-only">Reservas de todos los usuarios</caption>
                <thead>
                  <tr>
                    <th scope="col">Usuario</th>
                    <th scope="col">Actividad</th>
                    <th scope="col">Fecha actividad</th>
                    <th scope="col">Cant.</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Creada</th>
                    <th scope="col"><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {reservations.map((r) => (
                    <tr key={r._id}>
                      <td>
                        <div className="cell-strong">{r.user?.name || 'Usuario eliminado'}</div>
                        <div className="text-sm text-muted">{r.user?.email}</div>
                      </td>
                      <td>
                        {r.activity
                          ? <Link to={`/activities/${r.activity._id}`} className="table-link">{r.activity.title}</Link>
                          : 'Actividad eliminada'}
                      </td>
                      <td className="nowrap">{r.activity?.date ? formatDate(r.activity.date) : '—'}</td>
                      <td>{r.quantity}</td>
                      <td>
                        <span className={`badge ${r.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                          {r.status === 'active' ? 'Activa' : 'Cancelada'}
                        </span>
                      </td>
                      <td className="nowrap">{formatDate(r.createdAt)}</td>
                      <td>
                        <div className="table-actions">
                          {r.status === 'active' && (
                            <button type="button" className="btn btn-secondary btn-sm"
                              onClick={() => setPending({ type: 'cancel', reservation: r })}>
                              Cancelar
                            </button>
                          )}
                          <button type="button" className="btn btn-outline-danger btn-sm"
                            onClick={() => setPending({ type: 'delete', reservation: r })}>
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination list={list} label="Paginación de reservas" targetRef={titleRef} />
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pending)}
        title={pending?.type === 'cancel' ? '¿Cancelar reserva?' : '¿Eliminar reserva?'}
        message={dialogText()}
        confirmLabel={pending?.type === 'cancel' ? 'Cancelar reserva' : 'Eliminar definitivamente'}
        danger={pending?.type === 'delete'}
        loading={processing}
        onConfirm={handleConfirm}
        onCancel={() => setPending(null)}
      />
    </div>
  );
};

export default AdminReservations;
