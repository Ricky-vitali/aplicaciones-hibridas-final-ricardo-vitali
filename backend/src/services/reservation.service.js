import Reservation from '../models/Reservation.js';
import Activity from '../models/Activity.js';
import { createError } from '../utils/httpError.js';
import { isOrganizer } from './activity.service.js';

const getReservedCount = async (activityId) => {
  const result = await Reservation.aggregate([
    { $match: { activity: activityId, status: 'active' } },
    { $group: { _id: null, total: { $sum: '$quantity' } } },
  ]);
  return result[0]?.total || 0;
};

const isOwnerOrAdmin = (reservation, userId, userRole) => {
  const ownerId = reservation.user?._id ?? reservation.user;
  return userRole === 'admin' || ownerId?.toString() === userId.toString();
};

export const createReservation = async ({ activityId, quantity = 1, userId }) => {
  const activity = await Activity.findById(activityId);
  if (!activity) throw createError(404, 'Activity not found');

  // Regla de negocio: el organizador no puede reservar su propia actividad.
  if (isOrganizer(activity, userId)) {
    throw createError(403, 'You cannot reserve an activity you organize');
  }

  if (activity.date < new Date()) {
    throw createError(400, 'This activity has already taken place');
  }

  const existingActive = await Reservation.findOne({
    user: userId,
    activity: activityId,
    status: 'active',
  });
  if (existingActive) {
    throw createError(409, 'You already have an active reservation for this activity');
  }

  // Regla de negocio: la cantidad pedida no puede superar los cupos libres.
  const reservedCount = await getReservedCount(activity._id);
  const available = activity.capacity - reservedCount;
  if (quantity > available) {
    throw createError(400, `Not enough capacity. Only ${available} spot(s) available`);
  }

  const reservation = await Reservation.create({
    user: userId,
    activity: activityId,
    quantity,
  });

  return reservation.populate([
    { path: 'activity', select: 'title date location category price' },
    { path: 'user', select: 'name email' },
  ]);
};

export const getMyReservations = async (userId) => {
  return Reservation.find({ user: userId })
    .populate('activity', 'title date location category price imageUrl')
    .sort({ createdAt: -1 });
};

export const getAllReservations = async () => {
  return Reservation.find()
    .populate('user', 'name email')
    .populate('activity', 'title date location category')
    .sort({ createdAt: -1 });
};

export const getReservationById = async (id, userId, userRole) => {
  const reservation = await Reservation.findById(id)
    .populate('activity', 'title date location category price imageUrl')
    .populate('user', 'name email');

  if (!reservation) throw createError(404, 'Reservation not found');
  if (!isOwnerOrAdmin(reservation, userId, userRole)) {
    throw createError(403, 'Not authorized to view this reservation');
  }
  return reservation;
};

// Cancelar = Update del estado. Conserva el registro y libera los cupos
// (la disponibilidad solo cuenta reservas con status "active").
export const cancelReservation = async (id, userId, userRole) => {
  const reservation = await Reservation.findById(id);

  if (!reservation) throw createError(404, 'Reservation not found');
  if (!isOwnerOrAdmin(reservation, userId, userRole)) {
    throw createError(403, 'Not authorized to cancel this reservation');
  }
  if (reservation.status === 'cancelled') {
    throw createError(400, 'Reservation is already cancelled');
  }

  reservation.status = 'cancelled';
  await reservation.save();

  return reservation.populate([
    { path: 'activity', select: 'title date location category price' },
    { path: 'user', select: 'name email' },
  ]);
};

// Eliminar = Delete. Borra el registro definitivamente.
export const deleteReservation = async (id, userId, userRole) => {
  const reservation = await Reservation.findById(id);

  if (!reservation) throw createError(404, 'Reservation not found');
  if (!isOwnerOrAdmin(reservation, userId, userRole)) {
    throw createError(403, 'Not authorized to delete this reservation');
  }

  await reservation.deleteOne();
  return reservation;
};
