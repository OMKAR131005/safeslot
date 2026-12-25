import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// Resolve from this file so it works whichever folder the server starts in.
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && (!process.env.JWT_SECRET || !process.env.MONGODB_URI)) {
  throw new Error('JWT_SECRET and MONGODB_URI must be set in production');
}

export const env = {
  isProduction,
  port: Number(process.env.PORT) || 5050,
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'development-only-secret',
  timezone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
};
