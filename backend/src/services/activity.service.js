import Activity from '../models/Activity.js';
import Reservation from '../models/Reservation.js';
import User from '../models/User.js';
import { createError } from '../utils/httpError.js';

// Del organizador solo se expone lo necesario: su id y su nombre.
const ORGANIZER_FIELDS = 'name';

// Campos que el cliente puede enviar. createdBy, _id, fechas de auditoría, etc. se ignoran.
const EDITABLE_FIELDS = ['title', 'description', 'category', 'date', 'location', 'capacity', 'price', 'imageUrl'];

const pickEditable = (data) =>
  Object.fromEntries(EDITABLE_FIELDS.filter((key) => data[key] !== undefined).map((key) => [key, data[key]]));

// La búsqueda se trata como texto literal: se escapan los caracteres especiales de regex.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Lugares ocupados por reservas activas (las canceladas no cuentan).
const getReservedSeats = async (activityId) => {
  const result = await Reservation.aggregate([
    { $match: { activity: activityId, status: 'active' } },
    { $group: { _id: null, total: { $sum: '$quantity' } } },
  ]);
  return result[0]?.total || 0;
};

// Agrega availableCapacity y reservedCount (lugares, no reservas) a una lista de actividades.
export const addAvailability = async (activities) => {
  if (activities.length === 0) return [];

  const reserved = await Reservation.aggregate([
    { $match: { activity: { $in: activities.map((a) => a._id) }, status: 'active' } },
    { $group: { _id: '$activity', total: { $sum: '$quantity' } } },
  ]);
  const reservedById = new Map(reserved.map((r) => [r._id.toString(), r.total]));

  return activities.map((activity) => {
    const data = typeof activity.toObject === 'function' ? activity.toObject() : activity;
    const reservedCount = reservedById.get(data._id.toString()) || 0;
    return { ...data, reservedCount, availableCapacity: data.capacity - reservedCount };
  });
};

// El organizador (createdBy) o un admin pueden gestionar la actividad.
export const isOrganizer = (activity, userId) => {
  const ownerId = activity.createdBy?._id ?? activity.createdBy;
  return ownerId?.toString() === userId.toString();
};

const findManageableActivity = async (id, user) => {
  const activity = await Activity.findById(id);
  if (!activity) throw createError(404, 'Activity not found');
  if (user.role !== 'admin' && !isOrganizer(activity, user._id)) {
    throw createError(403, 'Only the organizer or an admin can manage this activity');
  }
  return activity;
};

export const getAllActivities = async (query = {}) => {
  const { category, search, page = 1, limit = 20 } = query;
  const filter = {};

  if (category) filter.category = { $regex: `^${escapeRegex(category)}$`, $options: 'i' };
  if (search) {
    const pattern = escapeRegex(search);
    filter.$or = [
      { title: { $regex: pattern, $options: 'i' } },
      { description: { $regex: pattern, $options: 'i' } },
      { location: { $regex: pattern, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;
  const [activities, total] = await Promise.all([
    Activity.find(filter)
      .populate('createdBy', ORGANIZER_FIELDS)
      .sort({ date: 1 })
      .skip(skip)
      .limit(limit),
    Activity.countDocuments(filter),
  ]);

  return { activities: await addAvailability(activities), total, page, limit };
};

// Actividades que organiza el usuario autenticado ("Mis actividades").
export const getMyActivities = async (userId) => {
  const activities = await Activity.find({ createdBy: userId })
    .populate('createdBy', ORGANIZER_FIELDS)
    .sort({ date: 1 });
  return addAvailability(activities);
};

export const getActivityById = async (id) => {
  const activity = await Activity.findById(id).populate('createdBy', ORGANIZER_FIELDS);
  if (!activity) throw createError(404, 'Activity not found');

  const [withAvailability] = await addAvailability([activity]);
  return withAvailability;
};

// El propietario sale SIEMPRE del usuario autenticado, nunca del body.
export const createActivity = async (data, userId) => {
  const activity = await Activity.create({ ...pickEditable(data), createdBy: userId });
  return getActivityById(activity._id);
};

export const updateActivity = async (id, data, user) => {
  const activity = await findManageableActivity(id, user);
  // createdBy no se puede cambiar desde el request (ni el organizador ni el admin).
  const changes = pickEditable(data);
  const reservedSeats = await getReservedSeats(activity._id);

  if (changes.capacity !== undefined && Number(changes.capacity) < reservedSeats) {
    throw createError(400, `Capacity cannot be lower than the ${reservedSeats} seat(s) already reserved`);
  }

  if (changes.date !== undefined) {
    const newDate = new Date(changes.date);
    const dateChanged = newDate.getTime() !== activity.date.getTime();

    if (dateChanged && reservedSeats > 0) {
      throw createError(400, 'Date and time cannot be changed while the activity has active reservations');
    }
    if (dateChanged && newDate <= new Date()) {
      throw createError(400, 'The new date and time must be in the future');
    }
    // Sin cambios se conserva exactamente el mismo instante (y se pueden editar actividades pasadas).
    if (!dateChanged) delete changes.date;
  }

  Object.assign(activity, changes);
  await activity.save();
  return getActivityById(activity._id);
};

export const deleteActivity = async (id, user) => {
  const activity = await findManageableActivity(id, user);
  await activity.deleteOne();

  // Se eliminan las referencias para no dejar reservas ni favoritos huérfanos.
  await Promise.all([
    Reservation.deleteMany({ activity: activity._id }),
    User.updateMany({ favorites: activity._id }, { $pull: { favorites: activity._id } }),
  ]);
  return activity;
};

// Participantes: solo el organizador o un admin. Del participante solo se expone el nombre.
export const getParticipants = async (id, user) => {
  const activity = await findManageableActivity(id, user);

  const reservations = await Reservation.find({ activity: activity._id })
    .populate('user', 'name')
    .select('user quantity status createdAt')
    .sort({ createdAt: -1 });

  const active = reservations.filter((r) => r.status === 'active');
  const reservedSeats = active.reduce((sum, r) => sum + r.quantity, 0);

  return {
    activity: { _id: activity._id, title: activity.title, date: activity.date, capacity: activity.capacity },
    participants: reservations,
    totals: {
      capacity: activity.capacity,
      reservedSeats,
      availableSeats: activity.capacity - reservedSeats,
      activeReservations: active.length,
      cancelledReservations: reservations.length - active.length,
    },
  };
};
