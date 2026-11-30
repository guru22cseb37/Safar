import mongoose from 'mongoose';

const stopTipSchema = new mongoose.Schema(
  {
    stopId: { type: String, required: true, index: true, trim: true },
    stopName: { type: String, required: true, trim: true },
    city: { type: String, default: 'India', trim: true },
    tipText: { type: String, required: true, trim: true, maxlength: 220 },
    helpfulCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const StopTip =
  mongoose.models.StopTip || mongoose.model('StopTip', stopTipSchema);
