import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { Booking } from '../src/models/Booking.js';
import { Resource } from '../src/models/Resource.js';
import { User } from '../src/models/User.js';
import { addDays, getNow } from '../src/utils/slots.js';

let mongo;
let app;
let room;
let tomorrow;

before(async () => {
  // TEST_MONGODB_URI must point at a throwaway database: tests empty it.
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    mongo = await MongoMemoryServer.create();
    uri = mongo.getUri('slotsafe_test');
  }
  await connectDb(uri);
});

after(async () => {
  await disconnectDb();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany(), Resource.deleteMany(), Booking.deleteMany()]);
  app = createApp();
  tomorrow = addDays(getNow().date, 1);
  room = await Resource.create({ name: 'Room', type: 'room', location: 'Floor 1' });
});

// An agent keeps its login cookie between requests, like a browser.
async function signUp(name, role = 'user') {
  const agent = request.agent(app);
  const email = `${name}@example.com`;
  await agent.post('/api/auth/register').send({ name, email, password: 'password1' }).expect(201);
  if (role === 'admin') await User.updateOne({ email }, { role });
  return agent;
}

const slot = (overrides) => ({ resourceId: room.id, date: tomorrow, hour: 10, ...overrides });

test('register, read session, log out', async () => {
  const asha = await signUp('asha');
  const { body } = await asha.get('/api/auth/me').expect(200);
  assert.equal(body.user.email, 'asha@example.com');
  assert.equal(body.user.passwordHash, undefined);
  await asha.post('/api/auth/logout').expect(204);
  await asha.get('/api/auth/me').expect(401);
});

test('log in works, and rejects a wrong password', async () => {
  await signUp('asha');
  const login = (password) =>
    request(app).post('/api/auth/login').send({ email: 'ASHA@example.com', password });
  await login('password1').expect(200);
  await login('nope').expect(401);
});

test('duplicate emails are refused', async () => {
  await signUp('asha');
  await request(app)
    .post('/api/auth/register')
    .send({ name: 'Other', email: 'asha@example.com', password: 'password1' })
    .expect(409);
});

test('nobody can register as an admin', async () => {
  const { body } = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Eve', email: 'eve@example.com', password: 'password1', role: 'admin' })
    .expect(201);
  assert.equal(body.user.role, 'user');
});

test('bookings need a login', async () => {
  await request(app).post('/api/bookings').send(slot()).expect(401);
});

test('20 simultaneous requests for one slot create exactly one booking', async () => {
  const [asha, ravi] = await Promise.all([signUp('asha'), signUp('ravi')]);
  const responses = await Promise.all(
    Array.from({ length: 20 }, (_, i) =>
      (i % 2 ? asha : ravi).post('/api/bookings').send(slot()),
    ),
  );
  const count = (status) => responses.filter((r) => r.status === status).length;
  assert.equal(count(201), 1);
  assert.equal(count(409), 19);
  assert.equal(await Booking.countDocuments(), 1);
});

test('a cancelled slot can be booked again, repeatedly', async () => {
  const [asha, ravi] = await Promise.all([signUp('asha'), signUp('ravi')]);
  for (const person of [asha, ravi, asha]) {
    const { body } = await person.post('/api/bookings').send(slot()).expect(201);
    await person.delete(`/api/bookings/${body.booking._id}`).expect(204);
  }
  assert.equal(await Booking.countDocuments(), 3);
});

test("another user's booking cannot be cancelled", async () => {
  const [asha, ravi] = await Promise.all([signUp('asha'), signUp('ravi')]);
  const { body } = await asha.post('/api/bookings').send(slot()).expect(201);
  await ravi.delete(`/api/bookings/${body.booking._id}`).expect(404);
});

test('invalid slots are rejected', async () => {
  const asha = await signUp('asha');
  const today = getNow().date;
  const bad = [
    { date: addDays(today, -1) },
    { date: addDays(today, 15) },
    { date: '2026-02-31' },
    { hour: 3 },
    { hour: 10.5 },
    { hour: '10' },
    { resourceId: 'abc' },
  ];
  for (const overrides of bad) {
    await asha.post('/api/bookings').send(slot(overrides)).expect(400);
  }
  const missing = new mongoose.Types.ObjectId().toString();
  await asha.post('/api/bookings').send(slot({ resourceId: missing })).expect(404);
});

test('availability shows mine and booked without naming the owner', async () => {
  const [asha, ravi] = await Promise.all([signUp('asha'), signUp('ravi')]);
  await asha.post('/api/bookings').send(slot()).expect(201);
  const url = `/api/resources/${room.id}/availability?date=${tomorrow}`;
  const statusFor = async (agent) =>
    (await agent.get(url).expect(200)).body.slots.find((s) => s.hour === 10);
  assert.deepEqual(await statusFor(asha), { hour: 10, status: 'mine' });
  assert.deepEqual(await statusFor(ravi), { hour: 10, status: 'booked' });
});

test('only admins manage resources and see all bookings', async () => {
  const [admin, ravi] = await Promise.all([signUp('admin', 'admin'), signUp('ravi')]);
  const printer = { name: 'Printer', type: 'equipment', location: 'Lab' };
  await ravi.post('/api/resources').send(printer).expect(403);
  await ravi.get(`/api/bookings?date=${tomorrow}`).expect(403);
  await admin.post('/api/resources').send(printer).expect(201);
  await admin.post('/api/resources').send(printer).expect(409);
  await ravi.post('/api/bookings').send(slot()).expect(201);
  const { body } = await admin.get(`/api/bookings?date=${tomorrow}`).expect(200);
  assert.equal(body.bookings[0].user.name, 'ravi');
  assert.equal(body.bookings[0].resource.name, 'Room');
});

test('a switched-off resource cannot be booked', async () => {
  const [admin, ravi] = await Promise.all([signUp('admin', 'admin'), signUp('ravi')]);
  await admin.patch(`/api/resources/${room.id}`).send({ isActive: false }).expect(200);
  await ravi.post('/api/bookings').send(slot()).expect(404);
  const { body } = await ravi.get('/api/resources').expect(200);
  assert.equal(body.resources.length, 0);
});

test('broken JSON and unknown routes return clean errors', async () => {
  await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{oops')
    .expect(400);
  await request(app).get('/api/nothing').expect(404);
});
