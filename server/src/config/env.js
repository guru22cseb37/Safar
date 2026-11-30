import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  adminApiKey: (process.env.ADMIN_API_KEY || '').trim(),
  n8nWebhookUrl: (process.env.N8N_FEEDBACK_WEBHOOK_URL || '').trim(),
};
