import express from 'express';
import {
  create,
  getMyReservations,
  getAll,
  getById,
  cancel,
  remove,
} from '../controllers/reservation.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { adminOnly } from '../middlewares/admin.middleware.js';
import {
  createReservationValidation,
  reservationIdValidation,
} from '../validations/reservation.validation.js';

const router = express.Router();

router.use(protect);

router.post('/', createReservationValidation, create);
router.get('/my-reservations', getMyReservations);
router.get('/', adminOnly, getAll);
router.get('/:id', reservationIdValidation, getById);
router.patch('/:id/cancel', reservationIdValidation, cancel);
router.delete('/:id', reservationIdValidation, remove);

export default router;
