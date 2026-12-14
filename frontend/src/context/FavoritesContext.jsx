import { createContext, useState, useEffect, useCallback, useRef } from 'react';
import useAuth from '../hooks/useAuth';
import { getFavoriteIds, addFavorite, removeFavorite } from '../services/favoriteService';

export const FavoritesContext = createContext(null);

// Estado global con los ids de TODOS los favoritos: así el corazón se ve igual en tarjetas,
// detalle y "Mis favoritos", sin depender de qué página de esa lista se esté mostrando.
export const FavoritesProvider = ({ children }) => {
  const { user } = useAuth();
  const userId = user?._id;
  const [favoriteIds, setFavoriteIds] = useState(() => new Set());
  // Identifica la última carga: las respuestas de cargas anteriores (u otra sesión) se descartan.
  const lastLoad = useRef(0);
  const isLoading = useRef(false);

  const loadFavorites = useCallback(async () => {
    lastLoad.current += 1;
    const load = lastLoad.current;
    isLoading.current = true;
    try {
      const data = await getFavoriteIds();
      if (load === lastLoad.current) setFavoriteIds(new Set(data.favoriteIds));
    } catch {
      // Sin los ids los corazones quedan en contorno; "Mis favoritos" informa sus propios errores.
    } finally {
      if (load === lastLoad.current) isLoading.current = false;
    }
  }, []);

  useEffect(() => {
    lastLoad.current += 1;
    isLoading.current = false;
    setFavoriteIds(new Set());
    if (userId) loadFavorites();
  }, [userId, loadFavorites]);

  const isFavorite = useCallback((activityId) => favoriteIds.has(activityId), [favoriteIds]);

  const toggleFavorite = useCallback(async (activityId) => {
    const result = favoriteIds.has(activityId)
      ? await removeFavorite(activityId)
      : await addFavorite(activityId);
    // Solo se modifica esta actividad: dos clics seguidos en tarjetas distintas no se pisan.
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (result.isFavorite) next.add(activityId);
      else next.delete(activityId);
      return next;
    });
    // Una carga en curso pudo leer los datos de antes del cambio.
    if (isLoading.current) loadFavorites();
  }, [favoriteIds, loadFavorites]);

  return (
    <FavoritesContext.Provider value={{ isFavorite, toggleFavorite, reload: loadFavorites }}>
      {children}
    </FavoritesContext.Provider>
  );
};
