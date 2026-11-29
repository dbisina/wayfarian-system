// app/v2/rideController.ts
//
// The commands the UI uses to run a ride. Keeps screens free of tracking details: start, pause,
// resume and end each do the recorder step and the matching GPS step in the right order.

import { Platform } from 'react-native';
import { getRuntime, ensureRestored } from './runtime';
import { getTrackingPermission, requestTrackingPermission, startTracking, stopTracking } from './locationEngine';
import { isRichNotificationEnabled, showRideNotification } from './rideNotification';

let lastVehicleType: string | undefined;

/**
 * Starts the GPS. With the rich ride notification beta on (Android), that notification is shown
 * first and is the foreground service; if it cannot be shown the plain notification is used, so a
 * ride is never left without a foreground service.
 */
async function beginTracking(requested?: string): Promise<void> {
  // Android restarts the GPS more often (see V2Provider); a restart keeps the ride's sampling rate.
  const vehicleType = requested ?? (Platform.OS === 'android' ? lastVehicleType : undefined);
  lastVehicleType = vehicleType;
  const live = getRuntime().recorder.live();
  let plain = true;
  // Without its own foreground service expo-location demands "Allow all the time", so a rider who
  // only allowed location while using the app keeps the plain notification.
  if (live && (await isRichNotificationEnabled()) && (await getTrackingPermission()).background) {
    plain = !(await showRideNotification(live));
  }
  await startTracking({ vehicleType, plainNotification: plain });
}

export type StartResult = { ok: true; rideId: string } | { ok: false; reason: 'permission' | 'in_progress' };

export async function startRide(opts: { vehicleId?: string; vehicleType?: string; title?: string; groupRideId?: string } = {}): Promise<StartResult> {
  const rt = getRuntime();
  await ensureRestored();
  if (rt.recorder.live() && rt.recorder.live()!.status !== 'ENDED') return { ok: false, reason: 'in_progress' };

  let perm = await getTrackingPermission();
  if (!perm.foreground) perm = await requestTrackingPermission();
  if (!perm.foreground) return { ok: false, reason: 'permission' };

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const rideId = await rt.recorder.start({ vehicleId: opts.vehicleId, title: opts.title, timezone, groupRideId: opts.groupRideId });
  lastVehicleType = opts.vehicleType; // not the previous ride's
  await beginTracking(opts.vehicleType);
  rt.emitLive(rt.recorder.live());
  return { ok: true, rideId };
}

export async function pauseRide(): Promise<void> {
  const rt = getRuntime();
  await stopTracking(); // nothing is recorded, and the battery is not used, while paused
  rt.emitLive(await rt.recorder.pause());
}

export async function resumeRide(vehicleType?: string): Promise<void> {
  const rt = getRuntime();
  rt.emitLive(await rt.recorder.resume());
  await beginTracking(vehicleType);
}

export async function endRide(): Promise<string | null> {
  const rt = getRuntime();
  await stopTracking();
  const rideId = rt.recorder.currentRideId();
  const final = await rt.recorder.end();
  rt.emitLive(final);
  return final ? rideId : null;
}

/** Call at app start: if the app died mid-ride, pick the ride back up and resume GPS. */
export async function recoverRide(): Promise<boolean> {
  const rt = getRuntime();
  await ensureRestored();
  const live = rt.recorder.live();
  if (!live || live.status === 'ENDED') return false;
  rt.emitLive(live);
  if (live.status === 'RECORDING') await beginTracking();
  return true;
}

// ---------------------------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------------------------

import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Crypto from 'expo-crypto';

export const PHOTO_DIR = `${FileSystem.documentDirectory ?? ''}ride-photos/`;

export type PhotoResult = { ok: true; photoId: string } | { ok: false; reason: 'permission' | 'cancelled' | 'no_ride' };

/**
 * Opens the camera, keeps the picture in app storage (the camera's own cache can be cleared by the
 * OS before the upload happens) and queues it for the current ride. Works with no connection.
 */
export async function takeRidePhoto(): Promise<PhotoResult> {
  const rt = getRuntime();
  const rideId = rt.recorder.currentRideId();
  if (!rideId) return { ok: false, reason: 'no_ride' };

  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) return { ok: false, reason: 'permission' };
  const shot = await ImagePicker.launchCameraAsync({ quality: 0.7, exif: false });
  if (shot.canceled || !shot.assets?.[0]?.uri) return { ok: false, reason: 'cancelled' };

  const photoId = Crypto.randomUUID();
  await FileSystem.makeDirectoryAsync(PHOTO_DIR, { intermediates: true }).catch(() => {});
  const dest = `${PHOTO_DIR}${photoId}.jpg`;
  await FileSystem.copyAsync({ from: shot.assets[0].uri, to: dest });
  const queued = await rt.recorder.addPhoto(photoId, dest);
  return queued ? { ok: true, photoId } : { ok: false, reason: 'no_ride' };
}

/** Delete photo files already uploaded or no longer needed. Used when the account changes. */
export async function clearRidePhotos(): Promise<void> {
  await FileSystem.deleteAsync(PHOTO_DIR, { idempotent: true }).catch(() => {});
}
