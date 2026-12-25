import { Router } from 'express';
import {
  cancelBooking,
  createBooking,
  listAllBookings,
  listMyBookings,
} from '../controllers/booking.controller.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { bookingSchema, dateQuerySchema, idSchema } from '../utils/schemas.js';

export const bookingRoutes = Router();

bookingRoutes.use(requireAuth);
bookingRoutes.get('/', requireAdmin, validate('query', dateQuerySchema), listAllBookings);
bookingRoutes.get('/mine', listMyBookings);
bookingRoutes.post('/', validate('body', bookingSchema), createBooking);
bookingRoutes.delete('/:id', validate('params', idSchema), cancelBooking);
