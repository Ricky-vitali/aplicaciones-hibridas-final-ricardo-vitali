import { body } from 'express-validator';
import { validate } from '../middlewares/validate.middleware.js';
import { mongoIdParam } from './common.validation.js';

export const createReservationValidation = [
  body('activityId').notEmpty().withMessage('Activity ID is required').isMongoId().withMessage('Invalid activity ID'),
  body('quantity').optional().isInt({ min: 1 }).withMessage('Quantity must be at least 1').toInt(),
  validate,
];

export const reservationIdValidation = [mongoIdParam('id'), validate];
