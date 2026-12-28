// Runs once at startup. A wrong setting stops the app immediately.
export function validateEnv(config: Record<string, unknown>) {
  
  // Reusable function for validation
  const required = (key: string): string => {
    const value = config[key];
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error(`${key} is required.`);
    }
    return value;
  };



  required('DATABASE_URL');

  try {
    new URL(required('FRONTEND_URL'));
  } catch {
    throw new Error('FRONTEND_URL must be a valid URL.');
  }

  if (Buffer.byteLength(required('JWT_ACCESS_SECRET'), 'utf8') < 32) {
    throw new Error('JWT_ACCESS_SECRET must contain at least 32 bytes.');
  }

  for (const key of [
    'ACCESS_TOKEN_TTL_SECONDS',
    'REFRESH_TOKEN_TTL_SECONDS',
    'SESSION_TTL_SECONDS',
  ]) {
    const seconds = Number(required(key));
    if (!Number.isSafeInteger(seconds) || seconds <= 0) {
      throw new Error(`${key} must be a positive whole number.`);
    }
  }

  // Number of reverse proxies in front of the API. 0 on your computer, 1 on Vercel.
  const hops = Number(config.TRUST_PROXY_HOPS ?? 0);
  if (!Number.isInteger(hops) || hops < 0) {
    throw new Error('TRUST_PROXY_HOPS must be 0 or a positive whole number.');
  }

  // Optional cookie path override (e.g. "/api/auth" when proxied by Next.js on Vercel).
  if (
    typeof config.COOKIE_PATH === 'string' &&
    config.COOKIE_PATH.trim() &&
    !config.COOKIE_PATH.trim().startsWith('/')
  ) {
    throw new Error('COOKIE_PATH must start with "/".');
  }

  return config;
}
