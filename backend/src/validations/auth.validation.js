import { body } from 'express-validator';
import { validate } from '../middlewares/validate.middleware.js';

export const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  validate,
];

export const loginValidation = [
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  // Debe ser texto: bcrypt.compare lanza un error si recibe otro tipo.
  body('password').notEmpty().withMessage('Password is required').bail()
    .isString().withMessage('Password must be text'),
  validate,
];
