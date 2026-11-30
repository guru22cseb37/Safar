import dotenv from 'dotenv';

dotenv.config();

const configuredOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
]
  .filter(Boolean)
  .map((host) => (host.startsWith('http') ? host : `https://${host}`));

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isVercel: Boolean(process.env.VERCEL || process.env.VERCEL_ENV),
  corsOrigins: Array.from(new Set([...configuredOrigins, ...vercelOrigins])),
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  adminApiKey: (process.env.ADMIN_API_KEY || '').trim(),
  n8nWebhookUrl: (process.env.N8N_FEEDBACK_WEBHOOK_URL || '').trim(),
};
