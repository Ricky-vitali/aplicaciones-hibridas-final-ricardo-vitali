import { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import useAuth from '../hooks/useAuth';
import { getFavorites, addFavorite, removeFavorite } from '../services/favoriteService';

export const FavoritesContext = createContext(null);

// Estado global de favoritos: así el corazón se ve igual en tarjetas, detalle y "Mis favoritos".
export const FavoritesProvider = ({ children }) => {
  const { user } = useAuth();
  const userId = user?._id;
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getFavorites();
      setFavorites(data.favorites);
    } catch {
      setError('No se pudieron cargar tus favoritos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (userId) {
      loadFavorites();
    } else {
      setFavorites([]);
      setError('');
    }
  }, [userId, loadFavorites]);

  const favoriteIds = useMemo(() => new Set(favorites.map((a) => a._id)), [favorites]);

  const isFavorite = useCallback((activityId) => favoriteIds.has(activityId), [favoriteIds]);

  // El backend responde con la lista actualizada, que reemplaza al estado local.
  const toggleFavorite = useCallback(async (activityId) => {
    const data = favoriteIds.has(activityId)
      ? await removeFavorite(activityId)
      : await addFavorite(activityId);
    setFavorites(data.favorites);
  }, [favoriteIds]);

  return (
    <FavoritesContext.Provider value={{ favorites, loading, error, isFavorite, toggleFavorite, reload: loadFavorites }}>
      {children}
    </FavoritesContext.Provider>
  );
};
