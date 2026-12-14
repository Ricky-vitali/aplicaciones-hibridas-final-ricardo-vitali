import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList } from 'lucide-react';
import { getAllReservations, cancelReservation, deleteReservation } from '../services/reservationService';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import AdminNav from '../components/AdminNav';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDate } from '../utils/format';

const STATUS_FILTERS = [
  { value: 'all', label: 'Todas' },
  { value: 'active', label: 'Activas' },
  { value: 'cancelled', label: 'Canceladas' },
];

const AdminReservations = () => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  // pending = { type: 'cancel' | 'delete', reservation }
  const [pending, setPending] = useState(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const fetchReservations = async () => {
      try {
        const data = await getAllReservations();
        setReservations(data.reservations);
      } catch {
        setError('Error al cargar las reservas');
      } finally {
        setLoading(false);
      }
    };
    fetchReservations();
  }, []);

  const handleConfirm = async () => {
    const { type, reservation } = pending;
    setProcessing(true);
    setError('');
    try {
      if (type === 'cancel') {
        await cancelReservation(reservation._id);
        setReservations((prev) => prev.map((r) => (r._id === reservation._id ? { ...r, status: 'cancelled' } : r)));
      } else {
        await deleteReservation(reservation._id);
        setReservations((prev) => prev.filter((r) => r._id !== reservation._id));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo completar la operación');
    } finally {
      setProcessing(false);
      setPending(null);
    }
  };

  const visible = statusFilter === 'all' ? reservations : reservations.filter((r) => r.status === statusFilter);
  const activeCount = reservations.filter((r) => r.status === 'active').length;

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
            <h1 className="page-title">Gestión de reservas</h1>
            <p className="page-subtitle">{reservations.length} reserva{reservations.length !== 1 ? 's' : ''} · {activeCount} activa{activeCount !== 1 ? 's' : ''}</p>
          </div>
          <div className="filter-field">
            <label htmlFor="reservation-status" className="form-label">Estado</label>
            <select id="reservation-status" className="form-input" value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}>
              {STATUS_FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
          </div>
        </div>

        <ErrorMessage message={error} />

        {loading ? (
          <Loader />
        ) : visible.length === 0 ? (
          !error && (
            <div className="empty-state">
              <div className="empty-state-icon" aria-hidden="true"><ClipboardList size="1em" strokeWidth={1.5} aria-hidden="true" /></div>
              <h2 className="empty-state-title">No hay reservas{statusFilter !== 'all' ? ' con ese estado' : ''}</h2>
            </div>
          )
        ) : (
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
                {visible.map((r) => (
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
