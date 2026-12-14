import User from '../models/User.js';
import Activity from '../models/Activity.js';
import { addAvailability } from './activity.service.js';
import { createError } from '../utils/httpError.js';
import { paginate } from '../utils/pagination.js';

// Ids de todos los favoritos, sin paginar: el frontend los usa para marcar los corazones
// en cualquier pantalla, aunque la actividad esté en otra página de "Mis favoritos".
export const getFavoriteIds = async (userId) => {
  const user = await User.findById(userId).select('favorites');
  if (!user) throw createError(404, 'User not found');
  return user.favorites;
};

export const getFavorites = async (userId, query) => {
  const ids = await getFavoriteIds(userId);
  const { items, ...pagination } = await paginate(
    Activity.find({ _id: { $in: ids } }).populate('createdBy', 'name').sort({ date: 1, _id: 1 }),
    query
  );
  return { favorites: await addAvailability(items), ...pagination };
};

export const addFavorite = async (userId, activityId) => {
  const exists = await Activity.exists({ _id: activityId });
  if (!exists) throw createError(404, 'Activity not found');

  // $addToSet evita duplicados aunque se llame dos veces.
  await User.updateOne({ _id: userId }, { $addToSet: { favorites: activityId } });
  return { activityId, isFavorite: true };
};

export const removeFavorite = async (userId, activityId) => {
  await User.updateOne({ _id: userId }, { $pull: { favorites: activityId } });
  return { activityId, isFavorite: false };
};
