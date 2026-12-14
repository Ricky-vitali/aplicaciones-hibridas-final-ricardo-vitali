import api from './api';

export const getActivities = async (params = {}) => {
  const response = await api.get('/activities', { params });
  return response.data;
};

export const getActivityById = async (id) => {
  const response = await api.get(`/activities/${id}`);
  return response.data;
};

export const createActivity = async (data) => {
  const response = await api.post('/activities', data);
  return response.data;
};

export const updateActivity = async (id, data) => {
  const response = await api.put(`/activities/${id}`, data);
  return response.data;
};

export const deleteActivity = async (id) => {
  const response = await api.delete(`/activities/${id}`);
  return response.data;
};

// Actividades que organiza el usuario autenticado. status: 'upcoming' | 'finished'.
export const getMyActivities = async (params = {}) => {
  const response = await api.get('/activities/mine', { params });
  return response.data;
};

// Participantes de una actividad (solo organizador o admin).
export const getActivityParticipants = async ({ id, ...params }) => {
  const response = await api.get(`/activities/${id}/participants`, { params });
  return response.data;
};
