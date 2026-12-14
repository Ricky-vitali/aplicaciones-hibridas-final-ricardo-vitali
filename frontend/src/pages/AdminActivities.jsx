import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Pin } from 'lucide-react';
import { getActivities, deleteActivity } from '../services/activityService';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import AdminNav from '../components/AdminNav';
import AdminSearch from '../components/AdminSearch';
import Pagination from '../components/Pagination';
import usePaginatedList from '../hooks/usePaginatedList';
import DeleteActivityDialog from '../components/DeleteActivityDialog';
import useFavorites from '../hooks/useFavorites';
import { formatDate, formatPrice } from '../utils/format';

const AdminActivities = () => {
  const { reload: reloadFavorites } = useFavorites();
  const [search, setSearch] = useState('');
  const list = usePaginatedList(getActivities, {
    pageSize: 10,
    filters: { search: search.trim() || undefined },
    debounce: 300,
  });
  const { loading, total } = list;
  const activities = list.data?.activities ?? [];
  const titleRef = useRef(null);
  const [actionError, setActionError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const confirmDelete = async () => {
    setDeleting(true);
    setActionError('');
    try {
      await deleteActivity(toDelete._id);
      list.reload();
      reloadFavorites(); // por si el admin la tenía en favoritos
    } catch (err) {
      setActionError(err.response?.data?.message || 'Error al eliminar');
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

  return (
    <div className="page">
      <div className="container">
        <AdminNav />
        <div className="page-header page-header-row">
          <div>
            <h1 className="page-title" ref={titleRef} tabIndex={-1}>Gestión de actividades</h1>
            <p className="page-subtitle">{total} actividad{total !== 1 ? 'es' : ''} {search.trim() ? 'encontrada' : 'registrada'}{total !== 1 ? 's' : ''}</p>
          </div>
          <Link to="/admin/activities/new" className="btn btn-primary">+ Nueva actividad</Link>
        </div>

        <AdminSearch id="admin-activities-search" label="Buscar actividades" placeholder="Buscar por título, descripción o lugar..."
          value={search} onChange={setSearch} />

        <ErrorMessage message={actionError || (list.error && 'Error al cargar actividades')} />

        {loading ? (
          <Loader />
        ) : total === 0 ? (
          !list.error && (
            <div className="empty-state">
              <div className="empty-state-icon" aria-hidden="true"><Pin size="1em" strokeWidth={1.5} aria-hidden="true" /></div>
              {search.trim() ? (
                <h2 className="empty-state-title">No hay actividades para esa búsqueda</h2>
              ) : (
                <>
                  <h2 className="empty-state-title">No hay actividades</h2>
                  <p className="empty-state-text">Creá la primera actividad.</p>
                  <Link to="/admin/activities/new" className="btn btn-primary">Crear actividad</Link>
                </>
              )}
            </div>
          )
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <caption className="sr-only">Actividades registradas</caption>
                <thead>
                  <tr>
                    <th scope="col">Título</th>
                    <th scope="col">Organiza</th>
                    <th scope="col">Categoría</th>
                    <th scope="col">Fecha</th>
                    <th scope="col">Ubicación</th>
                    <th scope="col">Cupos</th>
                    <th scope="col">Precio</th>
                    <th scope="col"><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {activities.map((a) => (
                    <tr key={a._id}>
                      <td><Link to={`/activities/${a._id}`} className="table-link">{a.title}</Link></td>
                      <td>{a.createdBy?.name || '—'}</td>
                      <td><span className="badge badge-primary">{a.category}</span></td>
                      <td className="nowrap">{formatDate(a.date)}</td>
                      <td>{a.location}</td>
                      <td className="nowrap">{a.reservedCount} / {a.capacity}</td>
                      <td className="nowrap">{formatPrice(a.price)}</td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/admin/activities/${a._id}/participants`} className="btn btn-secondary btn-sm"
                            aria-label={`Participantes de ${a.title}`}>
                            Participantes
                          </Link>
                          <Link to={`/admin/activities/${a._id}/edit`} className="btn btn-secondary btn-sm"
                            aria-label={`Editar ${a.title}`}>
                            Editar
                          </Link>
                          <button type="button" className="btn btn-outline-danger btn-sm"
                            aria-label={`Eliminar ${a.title}`} onClick={() => setToDelete(a)}>
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination list={list} label="Paginación de actividades" targetRef={titleRef} />
          </>
        )}
      </div>

      <DeleteActivityDialog
        activity={toDelete}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
};

export default AdminActivities;
