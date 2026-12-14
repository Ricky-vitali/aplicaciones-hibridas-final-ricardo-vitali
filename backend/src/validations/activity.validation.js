import { body, query } from 'express-validator';
import { validate } from '../middlewares/validate.middleware.js';
import { mongoIdParam } from './common.validation.js';

const activityBodyRules = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ min: 3 }).withMessage('Title must be at least 3 characters'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('date').isISO8601().withMessage('Valid date is required'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  body('capacity').isInt({ min: 1 }).withMessage('Capacity must be a positive integer'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be 0 or greater'),
  body('imageUrl')
    .optional({ values: 'falsy' })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Image URL must be a valid http(s) URL'),
];

// GET /api/activities?search=&category=&page=&limit=
export const listActivitiesValidation = [
  query('search').optional().isString().withMessage('Search must be text').trim()
    .isLength({ max: 100 }).withMessage('Search must be at most 100 characters'),
  query('category').optional().isString().withMessage('Category must be text').trim()
    .isLength({ max: 50 }).withMessage('Category must be at most 50 characters'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer').toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100').toInt(),
  validate,
];

export const activityIdValidation = [mongoIdParam('id'), validate];

// Una actividad nueva debe ser futura. Al editar, la regla se aplica en el servicio
// solo si la fecha cambia (así se pueden editar otros campos de actividades pasadas).
const futureDateRule = body('date')
  .if(body('date').isISO8601())
  .custom((value) => new Date(value) > new Date())
  .withMessage('Date and time must be in the future');

export const createActivityValidation = [...activityBodyRules, futureDateRule, validate];

export const updateActivityValidation = [mongoIdParam('id'), ...activityBodyRules, validate];
