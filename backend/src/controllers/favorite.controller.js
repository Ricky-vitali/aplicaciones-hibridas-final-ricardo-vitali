import * as favoriteService from '../services/favorite.service.js';

const getMine = async (req, res, next) => {
  try {
    const result = await favoriteService.getFavorites(req.user._id, req.query);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const getMyIds = async (req, res, next) => {
  try {
    const favoriteIds = await favoriteService.getFavoriteIds(req.user._id);
    res.status(200).json({ favoriteIds });
  } catch (error) {
    next(error);
  }
};

const add = async (req, res, next) => {
  try {
    const result = await favoriteService.addFavorite(req.user._id, req.params.activityId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    const result = await favoriteService.removeFavorite(req.user._id, req.params.activityId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export { getMine, getMyIds, add, remove };
