import mongoose from 'mongoose';

const routeSchema = new mongoose.Schema(
  {
    routeId: { type: String, required: true, unique: true, trim: true },
    routeNumber: { type: String, required: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    direction: { type: String, required: true, trim: true },
    cityId: { type: String, required: true, lowercase: true, index: true },
    city: { type: String, required: true, trim: true },
    agencyId: { type: String, required: true, trim: true },
    agency: { type: String, required: true, trim: true },
    stopIds: [{ type: String, index: true }],
    stops: [
      {
        stopId: { type: String, required: true },
        sequence: { type: Number, required: true },
      },
    ],
    geometry: {
      type: {
        type: String,
        enum: ['LineString'],
      },
      coordinates: {
        type: [[Number]], // [[lng, lat], ...]
      },
    },
    sampleTripStart: { type: String, default: null },
    sampleTripEnd: { type: String, default: null },
    timetableAvailable: { type: Boolean, default: false },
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

export const Route = mongoose.models.Route || mongoose.model('Route', routeSchema);
