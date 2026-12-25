import mongoose from 'mongoose';
import { z } from 'zod';
import { RESOURCE_TYPES } from '../models/Resource.js';
import { HOURS, isRealDate } from './slots.js';

const objectId = z.string().refine((value) => mongoose.isObjectIdOrHexString(value), 'Invalid id');
const date = z.string().refine(isRealDate, 'Use a real date in YYYY-MM-DD format');
const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email'));

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name needs at least 2 characters').max(60),
  email,
  // bcrypt ignores everything after 72 bytes, so longer passwords are refused.
  password: z
    .string()
    .min(8, 'Password needs at least 8 characters')
    .refine((value) => Buffer.byteLength(value) <= 72, 'Password is too long'),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password'),
});

export const idSchema = z.object({ id: objectId });
export const dateQuerySchema = z.object({ date });

export const bookingSchema = z.object({
  resourceId: objectId,
  date,
  hour: z.number().refine((value) => HOURS.includes(value), 'Hour is outside opening hours'),
  purpose: z.string().trim().max(120, 'Keep the purpose under 120 characters').default(''),
});

const resourceFields = {
  name: z.string().trim().min(2, 'Name needs at least 2 characters').max(80),
  type: z.enum(RESOURCE_TYPES),
  location: z.string().trim().min(2, 'Location needs at least 2 characters').max(80),
  description: z.string().trim().max(300),
};

export const createResourceSchema = z.object({
  ...resourceFields,
  description: resourceFields.description.default(''),
});

export const updateResourceSchema = z
  .object({ ...resourceFields, isActive: z.boolean() })
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'Send at least one field to change');
