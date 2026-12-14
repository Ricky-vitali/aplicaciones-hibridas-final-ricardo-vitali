import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Evento que avisa al AuthContext que la sesión dejó de ser válida.
export const SESSION_EXPIRED_EVENT = 'auth:session-expired';

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Token vencido o de un usuario que ya no existe: se cierra la sesión, pero NO se
    // redirige. Las páginas públicas siguen visibles y las privadas mandan al login
    // a través de ProtectedRoute. (Un login fallido no lleva token, así que no entra acá.)
    const requestHadToken = !!error.config?.headers?.Authorization;
    if (error.response?.status === 401 && requestHadToken) {
      localStorage.removeItem('token');
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  }
);

export default api;
