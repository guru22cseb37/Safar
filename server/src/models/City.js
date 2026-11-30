import mongoose from 'mongoose';

const citySchema = new mongoose.Schema(
  {
    cityId: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    localNames: { type: Map, of: String, default: {} },
    stateCode: { type: String, required: true, uppercase: true, trim: true },
    state: { type: String, required: true, trim: true },
    center: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    defaultZoom: { type: Number, default: 12 },
    isActive: { type: Boolean, default: false },
    dataSource: { type: String, default: 'Pending' },
    dataQuality: { type: String, default: 'planned' },
    lastUpdated: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const City = mongoose.models.City || mongoose.model('City', citySchema);
