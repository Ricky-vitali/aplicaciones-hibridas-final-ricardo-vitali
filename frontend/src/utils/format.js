// Funciones de formato compartidas por las vistas.
// Las fechas de actividades se muestran siempre en hora de Buenos Aires,
// sin importar la zona horaria configurada en el navegador.
import { ACTIVITY_TIME_ZONE } from './timezone.js';

export const formatDate = (value, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(value).toLocaleDateString('es-AR', { ...options, timeZone: ACTIVITY_TIME_ZONE });

export const formatDateTime = (value) =>
  new Date(value).toLocaleString('es-AR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: ACTIVITY_TIME_ZONE,
  });

export const formatTime = (value) =>
  new Date(value).toLocaleTimeString('es-AR', {
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: ACTIVITY_TIME_ZONE,
  });

export const formatPrice = (price) =>
  price === 0 ? 'Gratis' : `$${Number(price).toLocaleString('es-AR')}`;

// Comparar instantes no depende de la zona horaria.
export const isPastDate = (value) => new Date(value) < new Date();
