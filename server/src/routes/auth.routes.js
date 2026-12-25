import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { login, logout, me, register } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../utils/schemas.js';

export function createAuthRoutes() {
  const router = Router();
  // Slows down password guessing.
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many attempts. Try again in 15 minutes.' },
  });

  router.post('/register', limiter, validate('body', registerSchema), register);
  router.post('/login', limiter, validate('body', loginSchema), login);
  router.post('/logout', logout);
  router.get('/me', requireAuth, me);
  return router;
}
