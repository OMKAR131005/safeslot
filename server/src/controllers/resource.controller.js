import { Booking } from '../models/Booking.js';
import { Resource } from '../models/Resource.js';
import { AppError } from '../utils/AppError.js';
import { isDuplicateKey } from '../utils/mongo.js';
import { HOURS, isPast, isTooFarAhead } from '../utils/slots.js';

export async function listResources(req, res) {
  // Admins also see resources that are switched off.
  const filter = req.user.role === 'admin' ? {} : { isActive: true };
  const resources = await Resource.find(filter).sort({ name: 1 }).lean();
  res.json({ resources });
}

export async function createResource(req, res) {
  try {
    const resource = await Resource.create(req.valid.body);
    res.status(201).json({ resource });
  } catch (error) {
    if (isDuplicateKey(error)) throw new AppError(409, 'A resource with this name exists');
    throw error;
  }
}

export async function updateResource(req, res) {
  try {
    const resource = await Resource.findByIdAndUpdate(req.valid.params.id, req.valid.body, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!resource) throw new AppError(404, 'Resource not found');
    res.json({ resource });
  } catch (error) {
    if (isDuplicateKey(error)) throw new AppError(409, 'A resource with this name exists');
    throw error;
  }
}

export async function getAvailability(req, res) {
  const { id } = req.valid.params;
  const { date } = req.valid.query;
  const resource = await Resource.findOne({ _id: id, isActive: true }).lean();
  if (!resource) throw new AppError(404, 'Resource not found');

  const bookings = await Booking.find({ resource: id, date, cancelledAt: null }).lean();
  const ownerByHour = new Map(bookings.map((b) => [b.hour, String(b.user)]));

  // Users learn that a slot is taken, but not who took it.
  const slots = HOURS.map((hour) => {
    const owner = ownerByHour.get(hour);
    if (owner) return { hour, status: owner === req.user.id ? 'mine' : 'booked' };
    if (isPast(date, hour) || isTooFarAhead(date)) return { hour, status: 'unavailable' };
    return { hour, status: 'free' };
  });
  res.json({ resource, date, slots });
}
