import User from '../models/User.js';
import Activity from '../models/Activity.js';
import { addAvailability } from './activity.service.js';
import { createError } from '../utils/httpError.js';

export const getFavorites = async (userId) => {
  const user = await User.findById(userId).populate({
    path: 'favorites',
    options: { sort: { date: 1 } },
    populate: { path: 'createdBy', select: 'name' },
  });
  if (!user) throw createError(404, 'User not found');

  // populate omite actividades inexistentes; filter(Boolean) es una protección extra.
  return addAvailability(user.favorites.filter(Boolean));
};

export const addFavorite = async (userId, activityId) => {
  const exists = await Activity.exists({ _id: activityId });
  if (!exists) throw createError(404, 'Activity not found');

  // $addToSet evita duplicados aunque se llame dos veces.
  await User.updateOne({ _id: userId }, { $addToSet: { favorites: activityId } });
  return getFavorites(userId);
};

export const removeFavorite = async (userId, activityId) => {
  await User.updateOne({ _id: userId }, { $pull: { favorites: activityId } });
  return getFavorites(userId);
};
