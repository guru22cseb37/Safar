import { env } from '../config/env.js';
import { importStopsBatch } from '../services/transitRepository.js';

export async function importStopsHandler(req, res, next) {
  try {
    const { stops } = req.body || {};
    if (!Array.isArray(stops) || stops.length === 0) {
      return res.status(400).json({
        error: 'Request body must include a non-empty `stops` array.',
      });
    }
    if (stops.length > 2000) {
      return res.status(400).json({
        error: 'Maximum 2000 stops per import batch.',
      });
    }

    const result = await importStopsBatch(stops);
    return res.status(201).json({
      message: 'Stops imported successfully.',
      ...result,
    });
  } catch (err) {
    return next(err);
  }
}

export function getN8nStatusHandler(req, res) {
  res.json({
    n8nConfigured: Boolean(env.n8nWebhookUrl),
    supportedWorkflows: [
      'scheduled-gtfs-osm-import',
      'data-validation',
      'passenger-stop-feedback',
      'error-logging',
    ],
    restrictions: {
      phoneCallsAllowed: false,
      liveGpsTrackingRequired: false,
    },
  });
}

/**
 * Optional passenger stop-data feedback forwarder for n8n.
 * Strictly prohibits phone-call triggers or continuous passenger GPS tracking.
 */
export async function submitFeedbackHandler(req, res) {
  const { stopName, city, message } = req.body || {};
  if (!message || typeof message !== 'string' || message.trim().length < 5) {
    return res.status(400).json({
      error: 'Please provide a feedback message (at least 5 characters).',
    });
  }

  const sanitizedPayload = {
    type: 'passenger-stop-feedback',
    stopName: typeof stopName === 'string' ? stopName.slice(0, 120) : '',
    city: typeof city === 'string' ? city.slice(0, 80) : '',
    message: message.trim().slice(0, 500),
    receivedAt: new Date().toISOString(),
  };

  if (env.n8nWebhookUrl) {
    try {
      await fetch(env.n8nWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sanitizedPayload),
      });
    } catch (err) {
      console.warn('[n8n] Feedback webhook delivery failed:', err.message);
    }
  }

  return res.status(202).json({
    status: 'accepted',
    forwardedToN8n: Boolean(env.n8nWebhookUrl),
    feedback: sanitizedPayload,
  });
}
