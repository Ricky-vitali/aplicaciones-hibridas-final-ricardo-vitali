import api from './api';

export const createReservation = async (data) => {
  const response = await api.post('/reservations', data);
  return response.data;
};

export const getMyReservations = async (params = {}) => {
  const response = await api.get('/reservations/my-reservations', { params });
  return response.data;
};

export const getAllReservations = async (params = {}) => {
  const response = await api.get('/reservations', { params });
  return response.data;
};

export const getReservationById = async (id) => {
  const response = await api.get(`/reservations/${id}`);
  return response.data;
};

export const cancelReservation = async (id) => {
  const response = await api.patch(`/reservations/${id}/cancel`);
  return response.data;
};

export const deleteReservation = async (id) => {
  const response = await api.delete(`/reservations/${id}`);
  return response.data;
};
