import { Booking } from '../models/Booking.js';
import { Resource } from '../models/Resource.js';
import { AppError } from '../utils/AppError.js';
import { isDuplicateKey } from '../utils/mongo.js';
import { isPast, isTooFarAhead, MAX_DAYS_AHEAD } from '../utils/slots.js';

const RESOURCE_FIELDS = 'name type location';

const withStatus = (booking) => {
  const ended = isPast(booking.date, booking.hour);
  const status = booking.cancelledAt ? 'cancelled' : ended ? 'past' : 'upcoming';
  return { ...booking, status };
};

export async function createBooking(req, res) {
  const { resourceId, date, hour, purpose } = req.valid.body;
  if (isPast(date, hour)) throw new AppError(400, 'This slot has already started');
  if (isTooFarAhead(date)) {
    throw new AppError(400, `You can book up to ${MAX_DAYS_AHEAD} days ahead`);
  }
  if (!(await Resource.exists({ _id: resourceId, isActive: true }))) {
    throw new AppError(404, 'Resource not found');
  }

  // No "is it free?" query here: two requests could both see a free slot before
  // either one saves. We insert and let the unique index refuse the second.
  try {
    const booking = await Booking.create({
      resource: resourceId,
      user: req.user.id,
      date,
      hour,
      purpose,
    });
    res.status(201).json({ booking });
  } catch (error) {
    if (isDuplicateKey(error)) {
      throw new AppError(409, 'Someone just booked this slot. Please pick another.');
    }
    throw error;
  }
}

export async function listMyBookings(req, res) {
  const bookings = await Booking.find({ user: req.user.id })
    .sort({ date: -1, hour: -1 })
    .limit(100)
    .populate('resource', RESOURCE_FIELDS)
    .lean();
  res.json({ bookings: bookings.map(withStatus) });
}

export async function listAllBookings(req, res) {
  const bookings = await Booking.find({ date: req.valid.query.date, cancelledAt: null })
    .sort({ hour: 1 })
    .populate('resource', RESOURCE_FIELDS)
    .populate('user', 'name email')
    .lean();
  res.json({ bookings: bookings.map(withStatus) });
}

export async function cancelBooking(req, res) {
  // Including the user means nobody can cancel, or detect, another person's booking.
  const mine = { _id: req.valid.params.id, user: req.user.id, cancelledAt: null };
  const booking = await Booking.findOne(mine);
  if (!booking) throw new AppError(404, 'Active booking not found');
  if (isPast(booking.date, booking.hour)) {
    throw new AppError(400, 'This slot has already started, so it cannot be cancelled');
  }
  await Booking.updateOne(mine, { cancelledAt: new Date() });
  res.status(204).end();
}
