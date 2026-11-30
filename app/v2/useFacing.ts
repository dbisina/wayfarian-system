// app/v2/useFacing.ts
// Android: follows the phone's compass while the ride map is open. On iOS nothing is read and the
// direction of travel is returned unchanged.

import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { compassDegrees, facingDegrees, GOOD_ACCURACY, MOVING_MPS, turnTowards } from './facing';

/** At most about five redraws a second, however fast the sensor reports. */
const MIN_UPDATE_MS = 200;

/**
 * `located` is true once the ride has a position. The compass needs location permission, which on a
 * rider's first ride is granted only after the screen has opened, so it is subscribed then.
 */
export function useFacing(course: number, speedMps: number | null | undefined, located: boolean) {
  const [compass, setCompass] = useState<{ degrees: number; accuracy: number } | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'android' || !located) return;
    let subscription: Location.LocationSubscription | null = null;
    let cancelled = false;
    let smoothed: number | null = null;
    let shownAt = 0;
    Location.watchHeadingAsync((reading) => {
      const next = compassDegrees(reading);
      smoothed = smoothed == null ? next : turnTowards(smoothed, next, 0.25);
      const now = Date.now();
      if (now - shownAt < MIN_UPDATE_MS) return;
      shownAt = now;
      setCompass({ degrees: smoothed, accuracy: reading.accuracy });
    })
      .then((s) => { if (cancelled) s.remove(); else subscription = s; })
      .catch(() => { /* no compass or no permission: the direction of travel is used */ });
    return () => { cancelled = true; subscription?.remove(); };
  }, [located]);

  return {
    heading: facingDegrees(course, speedMps, compass?.degrees ?? null),
    /** True while the arrow depends on a compass that is reading poorly. */
    needsCalibration: !!compass && compass.accuracy < GOOD_ACCURACY && (speedMps ?? 0) < MOVING_MPS,
  };
}
