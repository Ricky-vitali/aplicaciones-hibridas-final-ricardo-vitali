import express from 'express';
import { getAll, getById, updateMe, update, remove } from '../controllers/user.controller.js';
import * as favorites from '../controllers/favorite.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { adminOnly } from '../middlewares/admin.middleware.js';
import {
  updateProfileValidation,
  userIdValidation,
  adminUpdateUserValidation,
  favoriteActivityValidation,
} from '../validations/user.validation.js';

const router = express.Router();

router.use(protect);

// Recursos del usuario autenticado (van antes de /:id)
router.patch('/me', updateProfileValidation, updateMe);
router.get('/me/favorites', favorites.getMine);
router.post('/me/favorites/:activityId', favoriteActivityValidation, favorites.add);
router.delete('/me/favorites/:activityId', favoriteActivityValidation, favorites.remove);

// Administración de usuarios
router.get('/', adminOnly, getAll);
router.get('/:id', adminOnly, userIdValidation, getById);
router.patch('/:id', adminOnly, adminUpdateUserValidation, update);
router.delete('/:id', adminOnly, userIdValidation, remove);

export default router;
