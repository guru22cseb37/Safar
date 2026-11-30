import mongoose from 'mongoose';
import { env } from './env.js';

let dbConnected = false;

export function isDatabaseConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}

export async function connectDatabase() {
  if (!env.mongodbUri) {
    console.warn(
      '[Safar DB] MONGODB_URI is not set. Running in local JSON fallback mode (read-only transit dataset).'
    );
    dbConnected = false;
    return false;
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 8000,
    });
    dbConnected = true;
    console.log('[Safar DB] Connected to MongoDB.');
    return true;
  } catch (err) {
    console.error('[Safar DB] MongoDB connection failed:', err.message);
    dbConnected = false;
    return false;
  }
}
