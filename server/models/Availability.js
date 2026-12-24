import mongoose from 'mongoose';

const availabilitySchema = new mongoose.Schema(
  {
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    dayOfWeek: {
      type: Number, // 0 for Sunday, 1 for Monday, etc.
      required: true,
      min: 0,
      max: 6,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    timeSlots: [
      {
        slotId: { type: String, required: true },
        startTime: { type: String, required: true }, // "10:00"
        endTime: { type: String, required: true },   // "10:30"
        isBooked: { type: Boolean, default: false },
        bookedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Compound index for host and dayOfWeek
availabilitySchema.index({ host: 1, dayOfWeek: 1 }, { unique: true });

const Availability = mongoose.model('Availability', availabilitySchema);
export default Availability;
