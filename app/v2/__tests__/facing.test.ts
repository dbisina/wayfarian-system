import { describe, expect, it } from 'vitest';
import { compassDegrees, facingDegrees, turnTowards } from '../facing';

describe('facing', () => {
  it('uses the direction of travel while moving and the compass while still', () => {
    expect(facingDegrees(90, 11, 200)).toBe(90);
    expect(facingDegrees(90, 0.4, 200)).toBe(200);
    expect(facingDegrees(90, null, 200)).toBe(200);
    expect(facingDegrees(90, 0, null)).toBe(90);
  });

  it('prefers true north and falls back to magnetic', () => {
    expect(compassDegrees({ trueHeading: 12, magHeading: 20, accuracy: 3 })).toBe(12);
    expect(compassDegrees({ trueHeading: -1, magHeading: 20, accuracy: 3 })).toBe(20);
  });

  it('turns the short way across north', () => {
    expect(turnTowards(350, 10, 0.5)).toBe(0);
    expect(turnTowards(10, 350, 0.5)).toBe(0);
    expect(turnTowards(90, 100, 0.5)).toBe(95);
  });
});
