import mongoose from 'mongoose';

const stopSchema = new mongoose.Schema(
  {
    stopId: { type: String, required: true, unique: true, trim: true },
    externalStopId: { type: String, trim: true },
    name: { type: String, required: true, trim: true, index: true },
    localName: { type: String, trim: true },
    area: { type: String, default: 'Metro', trim: true },
    cityId: { type: String, required: true, lowercase: true, index: true },
    city: { type: String, required: true, trim: true },
    stateCode: { type: String, required: true, uppercase: true, trim: true },
    state: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['bus_stop', 'railway', 'airport', 'hospital', 'college', 'landmark', 'area', 'city'],
      default: 'bus_stop',
    },
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
        required: true,
      },
    },
    routeIds: [{ type: String }],
    stopSequence: { type: Map, of: Number, default: {} },
    dataSource: { type: String, required: true },
    dataQuality: {
      type: String,
      enum: ['gtfs-verified', 'community-verified', 'admin-imported', 'demo'],
      default: 'gtfs-verified',
    },
    isDemo: { type: Boolean, default: false },
    lastUpdated: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

stopSchema.index({ location: '2dsphere' });
stopSchema.index({ name: 'text', area: 'text', city: 'text' });

export const Stop = mongoose.models.Stop || mongoose.model('Stop', stopSchema);
