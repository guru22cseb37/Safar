import { describe, it, expect } from 'vitest';
import { normalizeNominatimResult } from './nominatimService';

describe('nominatimService', () => {
  it('normalizes OpenStreetMap Nominatim place payloads into Safar destinations', () => {
    const normalized = normalizeNominatimResult({
      place_id: 12345,
      osm_type: 'node',
      osm_id: 98765,
      lat: '9.5084',
      lon: '78.0956',
      class: 'place',
      type: 'town',
      name: 'Aruppukottai',
      display_name: 'Aruppukottai, Virudhunagar, Tamil Nadu, India',
      address: {
        town: 'Aruppukottai',
        state_district: 'Virudhunagar',
        state: 'Tamil Nadu',
      },
    });

    expect(normalized).toMatchObject({
      id: 'osm-node-98765',
      name: 'Aruppukottai',
      city: 'Aruppukottai',
      state: 'Tamil Nadu',
      category: 'city',
      dataSource: 'OpenStreetMap Nominatim',
      dataQuality: 'osm-live',
      isDemo: false,
    });
  });

  it('rejects malformed or out-of-range Nominatim coordinates', () => {
    expect(normalizeNominatimResult({ lat: '999', lon: '80.1' })).toBeNull();
    expect(normalizeNominatimResult(null)).toBeNull();
  });
});
