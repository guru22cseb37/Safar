import mongoose from 'mongoose';

const stateSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    languages: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

export const State = mongoose.models.State || mongoose.model('State', stateSchema);
