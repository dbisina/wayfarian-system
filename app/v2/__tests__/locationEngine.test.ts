import { beforeEach, describe, expect, it, vi } from 'vitest';

const { platform, location } = vi.hoisted(() => ({
  platform: { OS: 'android' },
  location: {
    hasStartedLocationUpdatesAsync: vi.fn(async () => true),
    startLocationUpdatesAsync: vi.fn(async () => {}),
    stopLocationUpdatesAsync: vi.fn(async () => {}),
    Accuracy: { BestForNavigation: 6 },
    ActivityType: { AutomotiveNavigation: 2 },
  },
}));

vi.mock('react-native', () => ({ Platform: platform }));
vi.mock('expo-location', () => location);
vi.mock('expo-task-manager', () => ({ defineTask: vi.fn() }));
vi.mock('../runtime', () => ({ ensureRestored: vi.fn(), getRuntime: vi.fn() }));

import { startTracking } from '../locationEngine';

describe('startTracking with the ride task already registered', () => {
  beforeEach(() => vi.clearAllMocks());

  it('registers it again on Android, which brings back a missing foreground service', async () => {
    platform.OS = 'android';
    await startTracking();
    expect(location.startLocationUpdatesAsync).toHaveBeenCalledTimes(1);
    expect(location.startLocationUpdatesAsync).toHaveBeenCalledWith(
      'wayfarian-v2-location',
      expect.objectContaining({ foregroundService: expect.any(Object) }),
    );
  });

  it('leaves iOS alone', async () => {
    platform.OS = 'ios';
    await startTracking();
    expect(location.startLocationUpdatesAsync).not.toHaveBeenCalled();
  });
});
