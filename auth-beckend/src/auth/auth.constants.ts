// Values shared by the code that signs tokens and the code that verifies them.
// Change these per project when you reuse this module.
export const JWT_ISSUER = 'auth-foundation';
export const JWT_AUDIENCE = 'auth-foundation-api';

// Refresh tokens look like "rt_" followed by 43 base64url characters.
export const REFRESH_TOKEN_PATTERN = /^rt_[A-Za-z0-9_-]{43}$/;
