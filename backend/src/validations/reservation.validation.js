import { body, query } from 'express-validator';
import { validate } from '../middlewares/validate.middleware.js';
import { mongoIdParam, paginationRules, searchRule } from './common.validation.js';

export const createReservationValidation = [
  body('activityId').notEmpty().withMessage('Activity ID is required').isMongoId().withMessage('Invalid activity ID'),
  body('quantity').optional().isInt({ min: 1 }).withMessage('Quantity must be at least 1').toInt(),
  validate,
];

const statusRule = query('status').optional().isIn(['active', 'cancelled'])
  .withMessage('Status must be active or cancelled');

// GET /api/reservations/my-reservations?status=&page=&limit=
export const myReservationsValidation = [statusRule, ...paginationRules, validate];

// GET /api/reservations?search=&status=&page=&limit=
export const listReservationsValidation = [searchRule, statusRule, ...paginationRules, validate];

export const reservationIdValidation = [mongoIdParam('id'), validate];
