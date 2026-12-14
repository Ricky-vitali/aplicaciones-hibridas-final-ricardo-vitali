import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import useFavorites from '../hooks/useFavorites';
import ActivityCard from '../components/ActivityCard';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';

const MyFavorites = () => {
  // Los favoritos viven en FavoritesContext: al quitar un corazón la lista se actualiza sola.
  const { favorites, loading, error, reload } = useFavorites();

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">Mis favoritos</h1>
          <p className="page-subtitle">
            {favorites.length} actividad{favorites.length !== 1 ? 'es' : ''} guardada{favorites.length !== 1 ? 's' : ''}
          </p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}. <button type="button" className="btn-link" onClick={reload}>Reintentar</button>
          </div>
        )}

        {loading && favorites.length === 0 ? (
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
          <div className="grid grid-3">
            {favorites.map((activity) => (
              <ActivityCard key={activity._id} activity={activity} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyFavorites;
