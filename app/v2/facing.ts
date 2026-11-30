// app/v2/facing.ts
// Which way the rider is facing, for the arrow on the live-ride map. Pure, so it is tested without a
// phone. While moving, the direction of travel is the truth: a phone in a pocket or bag points
// anywhere. Standing or crawling, there is no direction of travel, so the phone's compass answers.

/** Above this the direction of travel is used (about 7 km/h). */
export const MOVING_MPS = 2;
/** Android reports compass accuracy 0 to 3; below this the reading needs calibrating. */
export const GOOD_ACCURACY = 2;

export interface CompassReading {
  /** Degrees clockwise from true north, or -1 when the phone cannot work it out. */
  trueHeading: number;
  /** Degrees clockwise from magnetic north. */
  magHeading: number;
  accuracy: number;
}

const wrap = (deg: number) => ((deg % 360) + 360) % 360;

export const compassDegrees = (r: CompassReading): number => wrap(r.trueHeading >= 0 ? r.trueHeading : r.magHeading);

/** Moves `from` part of the way to `to` along the shorter side of the circle. */
export function turnTowards(from: number, to: number, share: number): number {
  const diff = ((to - from + 540) % 360) - 180;
  return wrap(from + diff * share);
}

export function facingDegrees(course: number, speedMps: number | null | undefined, compass: number | null): number {
  if (compass == null || (speedMps ?? 0) >= MOVING_MPS) return course;
  return compass;
}
