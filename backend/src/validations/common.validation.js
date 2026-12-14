import { param } from 'express-validator';
import { validate } from '../middlewares/validate.middleware.js';

// Valida que un parámetro de la URL sea un ObjectId de MongoDB.
export const mongoIdParam = (name = 'id') =>
  param(name).isMongoId().withMessage('Invalid ID format');

export const idParamValidation = [mongoIdParam('id'), validate];
