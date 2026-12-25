import { createApp } from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import { env } from './config/env.js';
import { seedIfEmpty } from './seed.js';

async function start() {
  await connectDb();
  if (!env.isProduction && (await seedIfEmpty())) console.log('Added demo users and resources.');

  const server = createApp().listen(env.port, (error) => {
    if (error) {
      console.error(`Could not start on port ${env.port}: ${error.message}`);
      process.exit(1);
    }
    console.log(`API ready on http://localhost:${env.port}`);
  });

  const shutdown = () => {
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
    server.closeIdleConnections();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((error) => {
  console.error('Startup failed:', error.message);
  console.error('Check MONGODB_URI in server/.env and that MongoDB is running.');
  process.exit(1);
});
