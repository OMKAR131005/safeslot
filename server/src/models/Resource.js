import mongoose from 'mongoose';

export const RESOURCE_TYPES = ['room', 'equipment'];

const resourceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 80 },
    type: { type: String, enum: RESOURCE_TYPES, required: true },
    location: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: '', trim: true, maxlength: 300 },
    // Resources are switched off, not deleted, so old bookings keep their details.
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Resource = mongoose.model('Resource', resourceSchema);
