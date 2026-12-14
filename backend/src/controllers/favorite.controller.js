import * as favoriteService from '../services/favorite.service.js';

const getMine = async (req, res, next) => {
  try {
    const favorites = await favoriteService.getFavorites(req.user._id);
    res.status(200).json({ favorites });
  } catch (error) {
    next(error);
  }
};

const add = async (req, res, next) => {
  try {
    const favorites = await favoriteService.addFavorite(req.user._id, req.params.activityId);
    res.status(200).json({ favorites });
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    const favorites = await favoriteService.removeFavorite(req.user._id, req.params.activityId);
    res.status(200).json({ favorites });
  } catch (error) {
    next(error);
  }
};

export { getMine, add, remove };
