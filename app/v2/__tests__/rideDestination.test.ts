import { describe, expect, it } from 'vitest';
import { destinationFor } from '../rideDestination';

const lekki = { latitude: 6.44, longitude: 3.47, name: 'Lekki' };

describe('destinationFor', () => {
  it('keeps a ride its destination when the screen is reopened without one', () => {
    expect(destinationFor('ride-1', lekki)).toEqual(lekki);
    expect(destinationFor('ride-1', null)).toEqual(lekki);
  });

  it('never hands it to another ride', () => {
    destinationFor('ride-1', lekki);
    expect(destinationFor('ride-2', null)).toBeNull();
  });

  it('passes the route value through before the ride exists', () => {
    expect(destinationFor(undefined, lekki)).toEqual(lekki);
  });
});
