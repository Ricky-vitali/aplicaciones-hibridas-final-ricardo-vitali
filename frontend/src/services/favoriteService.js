import api from './api';

export const getFavorites = async () => {
  const response = await api.get('/users/me/favorites');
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
