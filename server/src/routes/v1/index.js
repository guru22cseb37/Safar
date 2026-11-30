import { Router } from 'express';
import {
  getHealth,
  getCities,
  getStops,
  getNearbyStopsHandler,
  getRoutes,
} from '../../controllers/transitController.js';
import {
  importStopsHandler,
  getN8nStatusHandler,
  submitFeedbackHandler,
} from '../../controllers/adminController.js';
import {
  getStopTipsHandler,
  createStopTipHandler,
  markTipHelpfulHandler,
} from '../../controllers/tipController.js';
import {
  getSightingsHandler,
  createSightingHandler,
  getNearbySafetyHandler,
  getNearbyLandmarksHandler,
  getNearbyPlacesHandler,
} from '../../controllers/sightingController.js';
import { requireAdminApiKey } from '../../middleware/adminAuth.js';
import { adminRateLimiter } from '../../middleware/rateLimiter.js';

const router = Router();

router.get('/health', getHealth);
router.get('/cities', getCities);
router.get('/stops', getStops);
router.get('/stops/nearby', getNearbyStopsHandler);
router.get('/routes', getRoutes);
router.get('/tips', getStopTipsHandler);
router.post('/tips', adminRateLimiter, createStopTipHandler);
router.post('/tips/:id/helpful', adminRateLimiter, markTipHelpfulHandler);

// Crowd-sourced live bus sightings, safety helpers & visual landmarks
router.get('/sightings', getSightingsHandler);
router.post('/sightings', adminRateLimiter, createSightingHandler);
router.get('/safety/nearby', getNearbySafetyHandler);
router.get('/landmarks/nearby', getNearbyLandmarksHandler);
router.get('/places/nearby', getNearbyPlacesHandler);

// Admin & optional n8n automation endpoints
router.post('/admin/stops/import', adminRateLimiter, requireAdminApiKey, importStopsHandler);
router.get('/n8n/status', getN8nStatusHandler);
router.post('/n8n/import-stops', adminRateLimiter, requireAdminApiKey, importStopsHandler);
router.post('/n8n/feedback', adminRateLimiter, submitFeedbackHandler);

export default router;
