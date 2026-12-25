import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    resource: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD in the app timezone
    hour: { type: Number, required: true }, // 9 means 09:00 to 10:00
    purpose: { type: String, default: '', trim: true, maxlength: 120 },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// The double-booking guard. MongoDB treats null as a value in unique indexes,
// so only one active booking (cancelledAt: null) can exist per slot. A cancelled
// booking holds a timestamp instead, which frees the slot and keeps the history.
bookingSchema.index({ resource: 1, date: 1, hour: 1, cancelledAt: 1 }, { unique: true });
bookingSchema.index({ user: 1, date: 1 });

export const Booking = mongoose.model('Booking', bookingSchema);
