import express from 'express';
import {
  getAll,
  getMine,
  getById,
  getParticipants,
  create,
  update,
  remove,
} from '../controllers/activity.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import {
  listActivitiesValidation,
  myActivitiesValidation,
  participantsValidation,
  activityIdValidation,
  createActivityValidation,
  updateActivityValidation,
} from '../validations/activity.validation.js';

const router = express.Router();

// Públicas
router.get('/', listActivitiesValidation, getAll);
// /mine va antes de /:id para que "mine" no se interprete como un id.
router.get('/mine', protect, myActivitiesValidation, getMine);
router.get('/:id', activityIdValidation, getById);

// Cualquier usuario autenticado publica; editar, eliminar y ver participantes
// queda limitado al organizador o a un admin (se verifica en el servicio).
router.post('/', protect, createActivityValidation, create);
router.put('/:id', protect, updateActivityValidation, update);
router.delete('/:id', protect, activityIdValidation, remove);
router.get('/:id/participants', protect, participantsValidation, getParticipants);

export default router;
