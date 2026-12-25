import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { env } from './env.js';
import { Booking } from '../models/Booking.js';
import { Resource } from '../models/Resource.js';
import { User } from '../models/User.js';

let devServer = null;

// Runs a real mongod for people who have no MongoDB installed.
// Data is kept in server/.data so it survives restarts.
async function startDevServer() {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const dbPath = fileURLToPath(new URL('../../.data', import.meta.url));
  await mkdir(dbPath, { recursive: true });
  console.log('MONGODB_URI is empty: starting the bundled development MongoDB.');
  console.log('The first run downloads it, which can take a few minutes.');
  devServer = await MongoMemoryServer.create({
    instance: { dbPath, dbName: 'slotsafe', storageEngine: 'wiredTiger' },
  });
  return devServer.getUri('slotsafe');
}

export async function connectDb(uri = env.mongoUri) {
  const target = uri || (await startDevServer());
  await mongoose.connect(target, { serverSelectionTimeoutMS: 8000 });
  // Wait for the unique indexes: without them double bookings are possible.
  await Promise.all([User.init(), Resource.init(), Booking.init()]);
}

export async function disconnectDb() {
  await mongoose.disconnect();
  if (devServer) await devServer.stop({ doCleanup: false });
  devServer = null;
}
