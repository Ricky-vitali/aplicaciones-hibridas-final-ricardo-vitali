import * as reservationService from '../services/reservation.service.js';

const create = async (req, res, next) => {
  try {
    const reservation = await reservationService.createReservation({
      activityId: req.body.activityId,
      quantity: req.body.quantity,
      userId: req.user._id,
    });
    res.status(201).json({ reservation });
  } catch (error) {
    next(error);
  }
};

const getMyReservations = async (req, res, next) => {
  try {
    const reservations = await reservationService.getMyReservations(req.user._id);
    res.status(200).json({ reservations });
  } catch (error) {
    next(error);
  }
};

const getAll = async (req, res, next) => {
  try {
    const reservations = await reservationService.getAllReservations();
    res.status(200).json({ reservations });
  } catch (error) {
    next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const reservation = await reservationService.getReservationById(
      req.params.id,
      req.user._id,
      req.user.role
    );
    res.status(200).json({ reservation });
  } catch (error) {
    next(error);
  }
};

const cancel = async (req, res, next) => {
  try {
    const reservation = await reservationService.cancelReservation(
      req.params.id,
      req.user._id,
      req.user.role
    );
    res.status(200).json({ reservation });
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    await reservationService.deleteReservation(
      req.params.id,
      req.user._id,
      req.user.role
    );
    res.status(200).json({ message: 'Reservation deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export { create, getMyReservations, getAll, getById, cancel, remove };
