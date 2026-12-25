import bcrypt from 'bcryptjs';
import { Resource } from './models/Resource.js';
import { User } from './models/User.js';

const demoUsers = [
  { name: 'Asha Admin', email: 'admin@slotsafe.test', password: 'Admin@123', role: 'admin' },
  { name: 'Ravi Kumar', email: 'ravi@slotsafe.test', password: 'User@1234', role: 'user' },
  { name: 'Meera Shah', email: 'meera@slotsafe.test', password: 'User@1234', role: 'user' },
];

const demoResources = [
  {
    name: 'Meeting Room A',
    type: 'room',
    location: 'Floor 1',
    description: 'Seats 8, with a TV and whiteboard.',
  },
  {
    name: 'Focus Pod',
    type: 'room',
    location: 'Floor 2',
    description: 'Quiet pod for one or two people.',
  },
  {
    name: '3D Printer',
    type: 'equipment',
    location: 'Maker Lab',
    description: 'PLA only. Bring your own filament.',
  },
  {
    name: 'DSLR Camera Kit',
    type: 'equipment',
    location: 'Media Desk',
    description: 'Body, two lenses and a tripod.',
  },
];

// Adds demo data to an empty database only, so real data is never touched.
export async function seedIfEmpty() {
  if ((await User.countDocuments()) > 0) return false;
  const users = await Promise.all(
    demoUsers.map(async ({ password, ...user }) => ({
      ...user,
      passwordHash: await bcrypt.hash(password, 10),
    })),
  );
  await User.create(users);
  if ((await Resource.countDocuments()) === 0) await Resource.create(demoResources);
  return true;
}
