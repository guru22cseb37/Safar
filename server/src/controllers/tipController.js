import { isDatabaseConnected } from '../config/db.js';
import { StopTip } from '../models/StopTip.js';

// In-memory fallback when running tests or offline without MongoDB
const memoryTips = [];

function sanitizeTipText(text) {
  return String(text || '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function getStopTipsHandler(req, res, next) {
  try {
    const stopId = String(req.query.stopId || '').trim();
    if (!stopId) {
      return res.status(400).json({ error: 'Query parameter `stopId` is required.' });
    }

    if (isDatabaseConnected()) {
      const tips = await StopTip.find({ stopId })
        .sort({ helpfulCount: -1, createdAt: -1 })
        .limit(20)
        .lean();
      return res.json({ count: tips.length, tips });
    }

    const tips = memoryTips
      .filter((t) => t.stopId === stopId)
      .sort((a, b) => b.helpfulCount - a.helpfulCount)
      .slice(0, 20);
    return res.json({ count: tips.length, tips });
  } catch (err) {
    return next(err);
  }
}

export async function createStopTipHandler(req, res, next) {
  try {
    const { stopId, stopName, city, tipText } = req.body || {};
    const cleanId = String(stopId || '').trim();
    const cleanName = String(stopName || '').trim().slice(0, 120);
    const cleanCity = String(city || 'India').trim().slice(0, 80);
    const cleanTip = sanitizeTipText(tipText);

    if (!cleanId || !cleanName) {
      return res.status(400).json({ error: '`stopId` and `stopName` are required.' });
    }
    if (cleanTip.length < 6 || cleanTip.length > 220) {
      return res.status(400).json({
        error: 'Exit tip must be between 6 and 220 characters.',
      });
    }

    if (isDatabaseConnected()) {
      const created = await StopTip.create({
        stopId: cleanId,
        stopName: cleanName,
        city: cleanCity,
        tipText: cleanTip,
      });
      return res.status(201).json({ tip: created });
    }

    const doc = {
      _id: `tip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      stopId: cleanId,
      stopName: cleanName,
      city: cleanCity,
      tipText: cleanTip,
      helpfulCount: 0,
      createdAt: new Date().toISOString(),
    };
    memoryTips.unshift(doc);
    return res.status(201).json({ tip: doc });
  } catch (err) {
    return next(err);
  }
}

export async function markTipHelpfulHandler(req, res, next) {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: 'Tip id is required.' });
    }

    if (isDatabaseConnected()) {
      const updated = await StopTip.findByIdAndUpdate(
        id,
        { $inc: { helpfulCount: 1 } },
        { new: true }
      ).lean();
      if (!updated) {
        return res.status(404).json({ error: 'Tip not found.' });
      }
      return res.json({ tip: updated });
    }

    const found = memoryTips.find((t) => t._id === id);
    if (!found) {
      return res.status(404).json({ error: 'Tip not found.' });
    }
    found.helpfulCount += 1;
    return res.json({ tip: found });
  } catch (err) {
    return next(err);
  }
}
