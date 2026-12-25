import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFound } from './middleware/errors.js';
import { createAuthRoutes } from './routes/auth.routes.js';
import { bookingRoutes } from './routes/booking.routes.js';
import { resourceRoutes } from './routes/resource.routes.js';
import { getNow, MAX_DAYS_AHEAD, addDays } from './utils/slots.js';

const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));

// Separate from index.js so tests can use the app without opening a port.
export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  // The browser may be in another timezone, so the server decides what "today" is.
  app.get('/api/calendar', (req, res) => {
    const { date } = getNow();
    res.json({ today: date, lastDate: addDays(date, MAX_DAYS_AHEAD) });
  });
  app.use('/api/auth', createAuthRoutes());
  app.use('/api/resources', resourceRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api', notFound);

  // After "npm run build" the API also serves the React app.
  if (existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('/{*path}', (req, res) => res.sendFile('index.html', { root: clientDist }));
  }

  app.use(errorHandler);
  return app;
}
