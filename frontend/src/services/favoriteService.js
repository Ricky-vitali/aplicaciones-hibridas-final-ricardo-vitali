import api from './api';

export const getFavorites = async (params = {}) => {
  const response = await api.get('/users/me/favorites', { params });
  return response.data;
};

// Ids de todos los favoritos, para marcar los corazones en cualquier pantalla.
export const getFavoriteIds = async () => {
  const response = await api.get('/users/me/favorites/ids');
  return response.data;
};

export const addFavorite = async (activityId) => {
  const response = await api.post(`/users/me/favorites/${activityId}`);
  return response.data;
};

export const removeFavorite = async (activityId) => {
  const response = await api.delete(`/users/me/favorites/${activityId}`);
  return response.data;
};
