import { body } from 'express-validator';
import { validate } from '../middlewares/validate.middleware.js';
import { mongoIdParam, paginationRules, searchRule } from './common.validation.js';

const nameRule = body('name').optional().trim().notEmpty().withMessage('Name cannot be empty')
  .isLength({ min: 2 }).withMessage('Name must be at least 2 characters');
const emailRule = body('email').optional().trim().isEmail().withMessage('Valid email is required').normalizeEmail();

// PATCH /api/users/me — el usuario edita su propio perfil.
export const updateProfileValidation = [
  nameRule,
  emailRule,
  body('newPassword').optional({ values: 'falsy' })
    .isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  body('currentPassword').if(body('newPassword').notEmpty())
    .notEmpty().withMessage('Current password is required to set a new password').bail()
    .isString().withMessage('Current password must be text'),
  body('role').not().exists().withMessage('You cannot change your own role'),
  validate,
];

// GET /api/users?search=&page=&limit=
export const listUsersValidation = [searchRule, ...paginationRules, validate];

export const userIdValidation = [mongoIdParam('id'), validate];

// PATCH /api/users/:id — un admin edita datos y rol de otro usuario.
export const adminUpdateUserValidation = [
  mongoIdParam('id'),
  nameRule,
  emailRule,
  body('role').optional().isIn(['user', 'admin']).withMessage('Role must be user or admin'),
  body('password').not().exists().withMessage('Passwords can only be changed by their owner'),
  validate,
];

// /api/users/me/favorites/:activityId
export const favoriteActivityValidation = [mongoIdParam('activityId'), validate];
