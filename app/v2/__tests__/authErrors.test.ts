import { describe, expect, it } from 'vitest';
import { isOfflineAuthError } from '../../services/authErrors';

const offline = { code: 'auth/network-request-failed', message: 'Firebase: Error (auth/network-request-failed).' };

describe('isOfflineAuthError', () => {
  it('recognises Firebase failing for lack of network on Android', () => {
    expect(isOfflineAuthError(offline, 'android')).toBe(true);
  });

  it('still treats a rejected session as signed out', () => {
    expect(isOfflineAuthError({ code: 'auth/user-token-expired' }, 'android')).toBe(false);
    expect(isOfflineAuthError({ code: 'auth/user-disabled' }, 'android')).toBe(false);
    expect(isOfflineAuthError(null, 'android')).toBe(false);
  });

  it('leaves iOS as it was', () => {
    expect(isOfflineAuthError(offline, 'ios')).toBe(false);
  });
});
