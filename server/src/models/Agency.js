import mongoose from 'mongoose';

const agencySchema = new mongoose.Schema(
  {
    agencyId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    shortName: { type: String, trim: true },
    cityId: { type: String, required: true, lowercase: true, index: true },
    website: { type: String, trim: true },
  },
  { timestamps: true }
);

export const Agency = mongoose.models.Agency || mongoose.model('Agency', agencySchema);
