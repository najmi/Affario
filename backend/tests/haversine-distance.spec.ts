import {
  GeographicCoordinates,
  haversineDistanceKm,
} from '../src/common/utils/haversine-distance';

const tripoli: GeographicCoordinates = {
  latitude: 32.8872,
  longitude: 13.1913,
};

describe('haversineDistanceKm', () => {
  it('returns zero for identical coordinates', () => {
    expect(haversineDistanceKm(tripoli, tripoli)).toBe(0);
  });

  it('calculates a realistic straight-line distance for a known pair', () => {
    const london = { latitude: 51.5074, longitude: -0.1278 };
    const paris = { latitude: 48.8566, longitude: 2.3522 };

    expect(haversineDistanceKm(london, paris)).toBeCloseTo(343.56, 1);
  });

  it('is symmetric for either direction', () => {
    const misrata = { latitude: 32.3754, longitude: 15.0925 };

    expect(haversineDistanceKm(tripoli, misrata)).toBeCloseTo(
      haversineDistanceKm(misrata, tripoli),
      10,
    );
  });

  it('calculates a short local distance suitable for nearby ranking', () => {
    const nearbyTripoli = { latitude: 32.892, longitude: 13.1913 };

    expect(haversineDistanceKm(tripoli, nearbyTripoli)).toBeCloseTo(0.53, 1);
  });
});
