const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const isLocalhostUrl = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(
  configuredApiBaseUrl || '',
);

export const API_BASE_URL =
  (import.meta.env.PROD && isLocalhostUrl ? '' : configuredApiBaseUrl) ||
  (import.meta.env.DEV ? 'http://localhost:3000' : window.location.origin);
