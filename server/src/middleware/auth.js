import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

export const COOKIE_NAME = 'slotsafe_token';

export async function requireAuth(req, res, next) {
  let payload;
  try {
    payload = jwt.verify(req.cookies[COOKIE_NAME], env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new AppError(401, 'Please log in');
  }
  // Load the user every time so a changed role takes effect immediately.
  const user = await User.findById(payload.sub);
  if (!user) throw new AppError(401, 'Please log in');
  req.user = user;
  next();
}

export function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') throw new AppError(403, 'Admins only');
  next();
}
