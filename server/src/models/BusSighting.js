import mongoose from 'mongoose';

const busSightingSchema = new mongoose.Schema(
  {
    routeNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 30,
      index: true,
    },
    stopId: { type: String, trim: true, default: '' },
    stopName: { type: String, trim: true, maxlength: 140, default: '' },
    heading: { type: String, trim: true, maxlength: 140, default: '' },
    city: { type: String, trim: true, maxlength: 80, default: 'India' },
    crowdLevel: {
      type: String,
      enum: ['seats_free', 'standing', 'packed'],
      default: 'seats_free',
    },
    busType: {
      type: String,
      enum: ['ordinary', 'express', 'deluxe', 'ac'],
      default: 'ordinary',
    },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: true,
      },
    },
    createdAt: {
      type: Date,
      default: Date.now,
      expires: 900, // Automatic 15-minute TTL expiry in MongoDB
    },
  },
  { timestamps: false }
);

busSightingSchema.index({ location: '2dsphere' });

export const BusSighting = mongoose.model('BusSighting', busSightingSchema);
