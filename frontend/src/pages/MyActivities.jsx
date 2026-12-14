import { useState, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Calendar, CalendarDays, MapPin } from 'lucide-react';
import { getMyActivities, deleteActivity } from '../services/activityService';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import CapacitySummary from '../components/CapacitySummary';
import DeleteActivityDialog from '../components/DeleteActivityDialog';
import Pagination from '../components/Pagination';
import useFavorites from '../hooks/useFavorites';
import usePaginatedList from '../hooks/usePaginatedList';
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

// Una sección (próximas o finalizadas) con su propio total y su propia paginación.
const ActivitySection = ({ id, title, list, emptyText, onDelete }) => {
  const titleRef = useRef(null);
  return (
    <section className="section-block" aria-labelledby={id}>
      <h2 id={id} className="section-title" ref={titleRef} tabIndex={-1}>{title} ({list.total})</h2>
      {list.loading ? (
        <Loader />
      ) : list.total === 0 ? (
        <p className="text-muted">{emptyText}</p>
      ) : (
        <>
          <div className="my-activity-list">
            {list.data.activities.map((a) => <MyActivityItem key={a._id} activity={a} onDelete={onDelete} />)}
          </div>
          <Pagination list={list} label={`Paginación de ${title.toLowerCase()}`} targetRef={titleRef} />
        </>
      )}
    </section>
  );
};

const UPCOMING = { status: 'upcoming' };
const FINISHED = { status: 'finished' };

const MyActivities = () => {
  const location = useLocation();
  const { reload: reloadFavorites } = useFavorites();
  const upcoming = usePaginatedList(getMyActivities, { pageSize: 9, filters: UPCOMING });
  const finished = usePaginatedList(getMyActivities, { pageSize: 9, filters: FINISHED });
  const [actionError, setActionError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const flash = location.state?.message;

  const loadError = upcoming.error || finished.error;
  const firstLoad = [upcoming, finished].some((list) => list.loading && !list.data);

  const confirmDelete = async () => {
    setDeleting(true);
    setActionError('');
    try {
      await deleteActivity(toDelete._id);
      upcoming.reload();
      finished.reload();
      reloadFavorites(); // por si estaba en favoritos
    } catch (err) {
      setActionError(err.response?.data?.message || 'No se pudo eliminar la actividad.');
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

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
        <ErrorMessage message={actionError || (loadError && 'No se pudieron cargar tus actividades.')} />

        {firstLoad ? (
          <Loader />
        ) : upcoming.total + finished.total === 0 ? (
          !loadError && (
            <div className="empty-state">
              <div className="empty-state-icon" aria-hidden="true"><CalendarDays size="1em" strokeWidth={1.5} aria-hidden="true" /></div>
              <h2 className="empty-state-title">Todavía no publicaste actividades</h2>
              <p className="empty-state-text">Organizá un taller, una clase o una salida y recibí reservas.</p>
              <Link to="/my-activities/new" className="btn btn-primary">Publicar mi primera actividad</Link>
            </div>
          )
        ) : (
          <>
            {!upcoming.error && (
              <ActivitySection id="upcoming-title" title="Próximas" list={upcoming}
                emptyText="No tenés actividades próximas." onDelete={setToDelete} />
            )}
            {finished.total > 0 && (
              <ActivitySection id="finished-title" title="Finalizadas" list={finished} onDelete={setToDelete} />
            )}
          </>
        )}
      </div>

      <DeleteActivityDialog activity={toDelete} loading={deleting} onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />
    </div>
  );
};

export default MyActivities;
