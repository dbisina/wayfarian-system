// app/services/authErrors.ts

/**
 * Android: true when Firebase failed only because there was no network. That says nothing about the
 * rider's sign-in, which must be kept: treating it as a rejected session signed riders out when they
 * opened the app without a connection after their token had expired.
 */
export const isOfflineAuthError = (error: unknown, platform: string): boolean =>
  platform === 'android' && (error as { code?: string } | null)?.code === 'auth/network-request-failed';
