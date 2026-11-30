// app/v2/rideDestination.ts
// Where the running ride is heading. The ride screen gets it as a route parameter when the ride
// starts, but reopening a minimised ride passes none, which dropped the directions. Kept in memory
// only: after the app is closed the ride resumes without them.

export interface Destination { latitude: number; longitude: number; name: string }

let kept: { rideId: string; destination: Destination } | null = null;

export function destinationFor(rideId: string | undefined, fromRoute: Destination | null): Destination | null {
  if (!rideId) return fromRoute;
  if (fromRoute) {
    kept = { rideId, destination: fromRoute };
    return fromRoute;
  }
  return kept?.rideId === rideId ? kept.destination : null;
}
