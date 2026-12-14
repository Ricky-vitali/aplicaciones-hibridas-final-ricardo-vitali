import { param, query } from 'express-validator';
import { validate } from '../middlewares/validate.middleware.js';

// Valida que un parámetro de la URL sea un ObjectId de MongoDB.
export const mongoIdParam = (name = 'id') =>
  param(name).isMongoId().withMessage('Invalid ID format');

// ?page=&limit= de todos los listados. Se reutilizan junto a los filtros de cada uno.
const positiveInt = (name, max, message) =>
  query(name).optional()
    .not().isArray().withMessage(message).bail()
    .isInt({ min: 1, max }).withMessage(message)
    .toInt();

export const paginationRules = [
  positiveInt('page', 1000000, 'Page must be a positive integer'),
  positiveInt('limit', 100, 'Limit must be between 1 and 100'),
];

export const searchRule = query('search').optional().isString().withMessage('Search must be text').trim()
  .isLength({ max: 100 }).withMessage('Search must be at most 100 characters');

export const paginationValidation = [...paginationRules, validate];

export const idParamValidation = [mongoIdParam('id'), validate];
