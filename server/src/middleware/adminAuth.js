import { env } from '../config/env.js';

export function requireAdminApiKey(req, res, next) {
  if (!env.adminApiKey) {
    if (env.nodeEnv === 'production') {
      return res.status(503).json({
        error: 'Admin API key is not configured on this server.',
      });
    }
    return next();
  }

  const provided = req.get('x-api-key') || '';
  if (provided !== env.adminApiKey) {
    return res.status(401).json({
      error: 'Unauthorized: invalid or missing x-api-key header.',
    });
  }
  return next();
}
