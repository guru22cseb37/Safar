import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { ensureDatabaseConnected, isDatabaseConnected } from './config/db.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import v1Routes from './routes/v1/index.js';

function isAllowedOrigin(origin, requestHost) {
  if (!origin) return true;
  if (env.corsOrigins.includes(origin)) return true;

  if (requestHost) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === requestHost) return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function createApp() {
  const app = express();

  // Required behind Vercel reverse proxy so rate limiters read client IP cleanly
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors((req, callback) => {
      const origin = req.header('Origin');
      const host = req.header('x-forwarded-host') || req.header('host');
      if (isAllowedOrigin(origin, host)) {
        callback(null, { origin: true });
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', async (req, res, next) => {
    if (env.mongodbUri && env.nodeEnv !== 'test' && !isDatabaseConnected()) {
      await ensureDatabaseConnected();
    }
    next();
  });

  app.use('/api', apiRateLimiter);

  app.use('/api/v1', v1Routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
