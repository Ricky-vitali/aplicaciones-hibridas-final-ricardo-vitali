import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Calendar, CalendarDays, MapPin } from 'lucide-react';
import { getMyActivities, deleteActivity } from '../services/activityService';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import CapacitySummary from '../components/CapacitySummary';
import DeleteActivityDialog from '../components/DeleteActivityDialog';
import useFavorites from '../hooks/useFavorites';
import { formatDateTime, formatPrice, isPastDate } from '../utils/format';

// Tarjeta de una actividad propia con sus cupos y acciones de gestión.
const MyActivityItem = ({ activity, onDelete }) => {
  const past = isPastDate(activity.date);
  return (
    <article className="card my-activity">
      <div className="card-body">
        <div className="my-activity-header">
          <div>
            <div className="tags-row">
              <span className="badge badge-primary">{activity.category}</span>
              {past
                ? <span className="badge badge-secondary">Finalizada</span>
                : <span className="badge badge-success">Próxima</span>}
            </div>
            <h3 className="my-activity-title">
              <Link to={`/activities/${activity._id}`} className="table-link">{activity.title}</Link>
            </h3>
            <p className="text-sm text-muted m-0">
              <Calendar size={16} aria-hidden="true" /> {formatDateTime(activity.date)} h · <span className="icon-joined"><MapPin size={16} aria-hidden="true" />&nbsp;</span>{activity.location} · {formatPrice(activity.price)}
            </p>
          </div>
        </div>

        <CapacitySummary capacity={activity.capacity} reserved={activity.reservedCount} compact />

        <div className="my-activity-actions">
          <Link to={`/my-activities/${activity._id}/participants`} className="btn btn-secondary btn-sm"
            aria-label={`Ver participantes de ${activity.title}`}>
            Participantes
          </Link>
          <Link to={`/my-activities/${activity._id}/edit`} className="btn btn-secondary btn-sm"
            aria-label={`Editar ${activity.title}`}>
            Editar
          </Link>
          <button type="button" className="btn btn-outline-danger btn-sm"
            aria-label={`Eliminar ${activity.title}`} onClick={() => onDelete(activity)}>
            Eliminar
          </button>
        </div>
      </div>
    </article>
  );
};

const MyActivities = () => {
  const location = useLocation();
  const { reload: reloadFavorites } = useFavorites();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const flash = location.state?.message;

  useEffect(() => {
    getMyActivities()
      .then((data) => setActivities(data.activities))
      .catch(() => setError('No se pudieron cargar tus actividades.'))
      .finally(() => setLoading(false));
  }, []);

  const confirmDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await deleteActivity(toDelete._id);
      setActivities((prev) => prev.filter((a) => a._id !== toDelete._id));
      reloadFavorites(); // por si estaba en favoritos
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo eliminar la actividad.');
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

  const upcoming = activities.filter((a) => !isPastDate(a.date));
  const finished = activities.filter((a) => isPastDate(a.date)).reverse();

  return (
    <div className="page">
      <div className="container">
        <div className="page-header page-header-row">
          <div>
            <h1 className="page-title">Mis actividades</h1>
            <p className="page-subtitle">Actividades que organizás. Las reservas que hiciste están en <Link to="/my-reservations" className="link-strong">Mis reservas</Link>.</p>
          </div>
          <Link to="/my-activities/new" className="btn btn-primary">+ Publicar actividad</Link>
        </div>

        {flash && <div className="alert alert-success" role="status">{flash}</div>}
        <ErrorMessage message={error} />

        {loading ? (
          <Loader />
        ) : activities.length === 0 ? (
          !error && (
            <div className="empty-state">
              <div className="empty-state-icon" aria-hidden="true"><CalendarDays size="1em" strokeWidth={1.5} aria-hidden="true" /></div>
              <h2 className="empty-state-title">Todavía no publicaste actividades</h2>
              <p className="empty-state-text">Organizá un taller, una clase o una salida y recibí reservas.</p>
              <Link to="/my-activities/new" className="btn btn-primary">Publicar mi primera actividad</Link>
            </div>
          )
        ) : (
          <>
            <section className="section-block" aria-labelledby="upcoming-title">
              <h2 id="upcoming-title" className="section-title">Próximas ({upcoming.length})</h2>
              {upcoming.length === 0
                ? <p className="text-muted">No tenés actividades próximas.</p>
                : <div className="my-activity-list">{upcoming.map((a) => <MyActivityItem key={a._id} activity={a} onDelete={setToDelete} />)}</div>}
            </section>
            {finished.length > 0 && (
              <section className="section-block" aria-labelledby="finished-title">
                <h2 id="finished-title" className="section-title">Finalizadas ({finished.length})</h2>
                <div className="my-activity-list">{finished.map((a) => <MyActivityItem key={a._id} activity={a} onDelete={setToDelete} />)}</div>
              </section>
            )}
          </>
        )}
      </div>

      <DeleteActivityDialog activity={toDelete} loading={deleting} onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />
    </div>
  );
};

export default MyActivities;
