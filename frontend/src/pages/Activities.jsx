import { useState, useRef } from 'react';
import { Search } from 'lucide-react';
import { getActivities } from '../services/activityService';
import ActivityCard from '../components/ActivityCard';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import Pagination from '../components/Pagination';
import usePaginatedList from '../hooks/usePaginatedList';

const CATEGORIES = [
  'Aventura', 'Arte y Cultura', 'Gastronomía', 'Danza',
  'Ciencia', 'Deportes', 'Turismo', 'Educación', 'Música', 'Bienestar',
];

const Activities = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const titleRef = useRef(null);

  // Los filtros vacíos quedan en undefined y no se envían.
  const list = usePaginatedList(getActivities, {
    pageSize: 9,
    filters: { sort: 'upcoming', search: search.trim() || undefined, category: category || undefined },
    debounce: 300,
  });
  const { loading, total } = list;
  const activities = list.data?.activities ?? [];
  const error = list.error && (list.error.response?.status === 400
    ? 'La búsqueda no es válida (máximo 100 caracteres).'
    : 'Error al cargar las actividades');

  const hasFilters = search.trim() || category;

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title" ref={titleRef} tabIndex={-1}>Actividades disponibles</h1>
          <p className="page-subtitle" aria-live="polite">
            {!loading && !error && `${total} actividad${total !== 1 ? 'es' : ''} encontrada${total !== 1 ? 's' : ''}`}
          </p>
        </div>

        <div className="filters-bar" role="search">
          <div className="filter-field filter-field-grow">
            <label htmlFor="activities-search" className="sr-only">Buscar actividades</label>
            <input
              id="activities-search"
              type="search"
              placeholder="Buscar por título, descripción o lugar..."
              value={search}
              maxLength={100}
              onChange={(e) => setSearch(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="filter-field">
            <label htmlFor="activities-category" className="sr-only">Filtrar por categoría</label>
            <select
              id="activities-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="form-input"
            >
              <option value="">Todas las categorías</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          {hasFilters && (
            <button type="button" className="btn btn-ghost" onClick={() => { setSearch(''); setCategory(''); }}>
              Limpiar filtros
            </button>
          )}
        </div>

        <ErrorMessage message={error} />

        {loading ? (
          <Loader text="Cargando actividades..." />
        ) : !error && activities.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon" aria-hidden="true"><Search size="1em" strokeWidth={1.5} aria-hidden="true" /></div>
            <h2 className="empty-state-title">Sin resultados</h2>
            <p className="empty-state-text">
              {hasFilters ? 'No encontramos actividades con esos filtros.' : 'Todavía no hay actividades publicadas.'}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-3">
              {activities.map((activity) => (
                <ActivityCard key={activity._id} activity={activity} />
              ))}
            </div>
            <Pagination list={list} label="Paginación de actividades" targetRef={titleRef} />
          </>
        )}
      </div>
    </div>
  );
};

export default Activities;
