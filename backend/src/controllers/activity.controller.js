import * as activityService from '../services/activity.service.js';

const getAll = async (req, res, next) => {
  try {
    const result = await activityService.getAllActivities(req.query);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const getMine = async (req, res, next) => {
  try {
    const result = await activityService.getMyActivities(req.user._id, req.query);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const activity = await activityService.getActivityById(req.params.id);
    res.status(200).json({ activity });
  } catch (error) {
    next(error);
  }
};

const getParticipants = async (req, res, next) => {
  try {
    const result = await activityService.getParticipants(req.params.id, req.user, req.query);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

const create = async (req, res, next) => {
  try {
    // El organizador es siempre el usuario autenticado (req.user).
    const activity = await activityService.createActivity(req.body, req.user._id);
    res.status(201).json({ activity });
  } catch (error) {
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const activity = await activityService.updateActivity(req.params.id, req.body, req.user);
    res.status(200).json({ activity });
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    await activityService.deleteActivity(req.params.id, req.user);
    res.status(200).json({ message: 'Activity deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export { getAll, getMine, getById, getParticipants, create, update, remove };
