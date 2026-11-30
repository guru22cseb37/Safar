/**
 * Stage-based Indian public bus fare estimator (clearly marked as estimated guidance).
 * Helps passengers prepare loose change / UPI before boarding and highlights
 * state concessions such as Tamil Nadu's Vidiyal Payanam zero-ticket women scheme.
 */

const SLAB_CONFIG = {
  ordinary: { base: 5, perStage: 2, stageKm: 2, label: 'Ordinary City Bus' },
  express: { base: 7, perStage: 3, stageKm: 2, label: 'Express / LSS Bus' },
  deluxe: { base: 11, perStage: 4, stageKm: 2, label: 'Deluxe Bus' },
  ac: { base: 15, perStage: 6, stageKm: 2, label: 'AC / Volvo Bus' },
};

export function estimateBusFare({ distanceKm, busType = 'ordinary', city = '', state = '' } = {}) {
  const safeKm = typeof distanceKm === 'number' && Number.isFinite(distanceKm) && distanceKm >= 0
    ? distanceKm
    : 4;
  const slab = SLAB_CONFIG[busType] || SLAB_CONFIG.ordinary;
  const stages = Math.max(1, Math.ceil(safeKm / slab.stageKm));
  const rawEstimate = slab.base + (stages - 1) * slab.perStage;
  const minFare = Math.max(slab.base, Math.floor(rawEstimate * 0.85));
  const maxFare = Math.ceil(rawEstimate * 1.15);

  const cityLower = (city || '').toLowerCase();
  const stateLower = (state || '').toLowerCase();
  const isTamilNadu =
    stateLower.includes('tamil') ||
    ['chennai', 'madurai', 'coimbatore', 'trichy', 'salem', 'tirunelveli', 'erode', 'vellore'].some(
      (c) => cityLower.includes(c)
    );

  return {
    busType,
    label: slab.label,
    stages,
    estimatedFare: rawEstimate,
    rangeLabel: minFare === maxFare ? `Rs ${rawEstimate}` : `Rs ${minFare}–${maxFare}`,
    vidiyalEligible: isTamilNadu && busType === 'ordinary',
    isEstimate: true,
  };
}

export function getOfficialTicketShortcuts({ city = '' } = {}) {
  const cityLower = (city || '').toLowerCase();
  if (cityLower.includes('chennai') || !cityLower) {
    return [
      {
        id: 'chennai-one-play',
        label: 'Chennai One (MTC & Metro Ticket)',
        url: 'https://play.google.com/store/apps/details?id=in.gov.cumta.chennaione',
        note: 'Official CUMTA ticketing app for Chennai MTC & Metro QR tickets',
      },
      {
        id: 'cmrl-official',
        label: 'Chennai Metro (CMRL)',
        url: 'https://chennaimetrorail.org/',
        note: 'Official CMRL Metro fares, timings & QR portals',
      },
    ];
  }

  return [
    {
      id: 'abhibus-state',
      label: 'State & Intercity Bus Tickets (Paytm / RedBus)',
      url: 'https://www.redbus.in/',
      note: 'Book verified intercity/state RTC tickets externally before boarding',
    },
  ];
}
