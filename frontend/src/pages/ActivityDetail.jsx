import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Calendar, CircleCheck, MapPin, User, Users } from 'lucide-react';
import { getActivityById, deleteActivity } from '../services/activityService';
import { createReservation } from '../services/reservationService';
import useAuth from '../hooks/useAuth';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import CategoryIcon from '../components/CategoryIcon';
import FavoriteButton from '../components/FavoriteButton';
import DeleteActivityDialog from '../components/DeleteActivityDialog';
import useFavorites from '../hooks/useFavorites';
import { formatDateTime, formatPrice, isPastDate } from '../utils/format';
import { isOwnActivity } from '../utils/ownership';
import { ACTIVITY_TIME_ZONE_LABEL } from '../utils/timezone';

const ActivityDetail = () => {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { reload: reloadFavorites } = useFavorites();

  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reserving, setReserving] = useState(false);
  const [reserveError, setReserveError] = useState('');
  const [reserveSuccess, setReserveSuccess] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadActivity = useCallback(async () => {
    const data = await getActivityById(id);
    setActivity(data.activity);
  }, [id]);

  useEffect(() => {
    setLoading(true);
    setError('');
    loadActivity()
      .catch((err) => setError(err.response?.status === 404 || err.response?.status === 400
        ? 'La actividad no existe o fue eliminada.'
        : 'No se pudo cargar la actividad.'))
      .finally(() => setLoading(false));
  }, [loadActivity]);

  const handleReserve = async (e) => {
    e.preventDefault();
    setReserveError('');
    setReserveSuccess('');
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) { setReserveError('La cantidad debe ser un número entero mayor a 0'); return; }
    if (qty > activity.availableCapacity) {
      setReserveError(`Solo hay ${activity.availableCapacity} cupo(s) disponibles`);
      return;
    }

    setReserving(true);
    try {
      await createReservation({ activityId: id, quantity: qty });
      setReserveSuccess('¡Reserva realizada con éxito!');
      await loadActivity(); // refresca los cupos disponibles
    } catch (err) {
      const status = err.response?.status;
      setReserveError(status === 409
        ? 'Ya tenés una reserva activa para esta actividad.'
        : status === 403
          ? 'No podés reservar una actividad que organizás.'
          : err.response?.data?.message || 'Error al reservar');
    } finally {
      setReserving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteActivity(activity._id);
      reloadFavorites();
      navigate('/my-activities', { state: { message: `Se eliminó "${activity.title}".` } });
    } catch (err) {
      setReserveError(err.response?.data?.message || 'No se pudo eliminar la actividad');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (loading) return <Loader />;
  if (error) return (
    <div className="page">
      <div className="container container-narrow">
        <ErrorMessage message={error} />
        <Link to="/activities" className="btn btn-secondary">← Volver a actividades</Link>
      </div>
    </div>
  );

  const isPast = isPastDate(activity.date);
  const isAvailable = !isPast && activity.availableCapacity > 0;

  const isOwner = isOwnActivity(activity, user);

  const renderReservationArea = () => {
    // El organizador gestiona su actividad: no puede reservarla.
    if (isOwner) {
      return (
        <div className="owner-panel">
          <p className="text-sm text-muted m-0">Sos el organizador de esta actividad.</p>
          <div className="owner-actions">
            <Link to={`/my-activities/${activity._id}/participants`} className="btn btn-primary btn-sm">Ver participantes</Link>
            <Link to={`/my-activities/${activity._id}/edit`} className="btn btn-secondary btn-sm">Editar</Link>
            <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setConfirmDelete(true)}>Eliminar</button>
          </div>
        </div>
      );
    }
    if (isAdmin) {
      return (
        <div className="owner-actions">
          <Link to={`/admin/activities/${activity._id}/participants`} className="btn btn-secondary btn-sm">Participantes</Link>
          <Link to={`/admin/activities/${activity._id}/edit`} className="btn btn-secondary btn-sm">Editar actividad</Link>
        </div>
      );
    }
    if (isPast) return <div className="alert alert-info m-0">Esta actividad ya finalizó.</div>;
    if (!user) {
      return (
        <div className="alert alert-info m-0">
          <Link to="/login" state={{ from: { pathname: `/activities/${id}` } }} className="link-strong">Iniciá sesión</Link> para reservar esta actividad
        </div>
      );
    }
    if (reserveSuccess) {
      return (
        <div>
          <div className="alert alert-success" role="status">{reserveSuccess}</div>
          <Link to="/my-reservations" className="btn btn-secondary btn-sm">Ver mis reservas</Link>
        </div>
      );
    }
    return (
      <form className="reserve-form" onSubmit={handleReserve} noValidate>
        <div className="form-group m-0">
          <label className="form-label" htmlFor="reserve-quantity">Cantidad</label>
          <input id="reserve-quantity" type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)}
            min="1" max={Math.max(activity.availableCapacity, 1)} step="1"
            className="form-input input-qty" disabled={!isAvailable}
            aria-describedby={reserveError ? 'reserve-error' : undefined} />
        </div>
        <button type="submit" className="btn btn-primary btn-lg" disabled={reserving || !isAvailable}>
          {reserving ? 'Reservando...' : isAvailable ? 'Reservar ahora' : 'Sin cupos'}
        </button>
      </form>
    );
  };

  return (
    <div className="page">
      <div className="container container-narrow">
        <Link to="/activities" className="btn btn-ghost btn-sm back-link">← Volver a actividades</Link>

        <article className="card">
          {activity.imageUrl ? (
            <img src={activity.imageUrl} alt="" className="detail-img" />
          ) : (
            <div className="detail-img-placeholder" aria-hidden="true"><CategoryIcon category={activity.category} /></div>
          )}

          <div className="card-body detail-body">
            <div className="detail-heading">
              <div className="tags-row">
                <span className="badge badge-primary">{activity.category}</span>
                {isPast && <span className="badge badge-secondary">Finalizada</span>}
                {!isPast && activity.availableCapacity <= 0 && <span className="badge badge-danger">Sin cupos</span>}
                {isAvailable && activity.availableCapacity <= 5 && (
                  <span className="badge badge-warning">¡Últimos {activity.availableCapacity} cupos!</span>
                )}
              </div>
              <FavoriteButton activityId={activity._id} activityTitle={activity.title} variant="inline" />
            </div>

            <h1 className="detail-title">{activity.title}</h1>

            <div className="detail-meta">
              <div className="meta-item">
                <Calendar size={16} aria-hidden="true" />
                <span>{formatDateTime(activity.date)} h <span className="text-sm text-muted" title={ACTIVITY_TIME_ZONE_LABEL}>(hora de Argentina)</span></span>
              </div>
              <div className="meta-item"><MapPin size={16} aria-hidden="true" /> {activity.location}</div>
              <div className="meta-item"><Users size={16} aria-hidden="true" /> {activity.reservedCount} / {activity.capacity} reservados</div>
              <div className="meta-item"><CircleCheck size={16} aria-hidden="true" /> {Math.max(activity.availableCapacity, 0)} cupos disponibles</div>
              {activity.createdBy && (
                <div className="meta-item"><User size={16} aria-hidden="true" /> Organiza: <strong>{isOwner ? 'vos' : activity.createdBy.name}</strong></div>
              )}
            </div>

            <div className="divider" />
            <p className="detail-description">{activity.description}</p>
            <div className="divider" />

            <div className="detail-footer">
              <div>
                <div className="price-display">{formatPrice(activity.price)}</div>
                <div className="text-sm text-muted">por persona</div>
              </div>
              <div>
                {renderReservationArea()}
                {reserveError && <div id="reserve-error" className="alert alert-error mt-1" role="alert">{reserveError}</div>}
              </div>
            </div>
          </div>
        </article>
      </div>

      {isOwner && (
        <DeleteActivityDialog
          activity={confirmDelete ? activity : null}
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </div>
  );
};

export default ActivityDetail;
