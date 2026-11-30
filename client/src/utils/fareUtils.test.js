import { describe, it, expect } from 'vitest';
import { estimateBusFare, getOfficialTicketShortcuts } from './fareUtils';

describe('fareUtils', () => {
  it('computes realistic stage fare ranges and highlights Vidiyal Payanam for TN ordinary buses', () => {
    const ordinaryTn = estimateBusFare({
      distanceKm: 7.5,
      busType: 'ordinary',
      city: 'Chennai',
      state: 'Tamil Nadu',
    });
    expect(ordinaryTn.stages).toBe(4);
    expect(ordinaryTn.estimatedFare).toBeGreaterThanOrEqual(5);
    expect(ordinaryTn.vidiyalEligible).toBe(true);
    expect(ordinaryTn.isEstimate).toBe(true);

    const acBengaluru = estimateBusFare({
      distanceKm: 7.5,
      busType: 'ac',
      city: 'Bengaluru',
      state: 'Karnataka',
    });
    expect(acBengaluru.estimatedFare).toBeGreaterThan(ordinaryTn.estimatedFare);
    expect(acBengaluru.vidiyalEligible).toBe(false);
  });

  it('returns official ticketing shortcuts without pretending to sell tickets in-app', () => {
    const chennaiLinks = getOfficialTicketShortcuts({ city: 'Chennai' });
    expect(chennaiLinks.length).toBeGreaterThan(0);
    expect(chennaiLinks[0].url).toContain('https://');
  });
});
