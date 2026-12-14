import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { getFavorites } from '../services/favoriteService';
import usePaginatedList from '../hooks/usePaginatedList';
import ActivityCard from '../components/ActivityCard';
import Loader from '../components/Loader';
import Pagination from '../components/Pagination';

const MyFavorites = () => {
  const list = usePaginatedList(getFavorites, { pageSize: 9 });
  const { loading, error, total, reload } = list;
  const favorites = list.data?.favorites ?? [];
  const titleRef = useRef(null);

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title" ref={titleRef} tabIndex={-1}>Mis favoritos</h1>
          <p className="page-subtitle">
            {total} actividad{total !== 1 ? 'es' : ''} guardada{total !== 1 ? 's' : ''}
          </p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            No se pudieron cargar tus favoritos. <button type="button" className="btn-link" onClick={reload}>Reintentar</button>
          </div>
        )}

        {loading ? (
          <Loader text="Cargando favoritos..." />
        ) : favorites.length === 0 ? (
          !error && (
            <div className="empty-state">
              <div className="empty-state-icon" aria-hidden="true"><Heart size="1em" strokeWidth={1.5} aria-hidden="true" /></div>
              <h2 className="empty-state-title">Todavía no guardaste actividades</h2>
              <p className="empty-state-text">Tocá el corazón de una actividad para guardarla acá.</p>
              <Link to="/activities" className="btn btn-primary">Explorar actividades</Link>
            </div>
          )
        ) : (
          <>
            <div className="grid grid-3">
              {/* Al quitar un corazón se vuelve a pedir la página: su lugar lo ocupa la siguiente. */}
              {favorites.map((activity) => (
                <ActivityCard key={activity._id} activity={activity} onFavoriteChange={reload} />
              ))}
            </div>
            <Pagination list={list} label="Paginación de favoritos" targetRef={titleRef} />
          </>
        )}
      </div>
    </div>
  );
};

export default MyFavorites;
