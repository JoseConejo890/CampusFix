import { createHmac, timingSafeEqual } from 'node:crypto';

const DEV_FALLBACK_SECRET = 'campusfix-dev-secret-change-in-production';
const DEFAULT_TTL_SECONDS = 8 * 60 * 60;

/**
 * Returns the HMAC signing secret from JWT_SECRET, or a dev-only fallback.
 */
export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim().length > 0) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production');
  }
  return DEV_FALLBACK_SECRET;
}

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecodeJson(segment) {
  return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'));
}

/**
 * Signs a compact HS256 JWT token with iat and exp claims.
 */
export function signJwt(payload, { expiresInSeconds = DEFAULT_TTL_SECONDS } = {}) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(
    JSON.stringify({
      ...payload,
      iat: now,
      exp: now + expiresInSeconds,
    }),
  );
  const signingInput = `${header}.${body}`;
  const signature = createHmac('sha256', getJwtSecret())
    .update(signingInput)
    .digest('base64url');

  return `${signingInput}.${signature}`;
}

/**
 * Verifies an HS256 JWT token and returns its payload, or null if invalid/expired.
 */
export function verifyJwt(token) {
  if (typeof token !== 'string') {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  const [headerSegment, payloadSegment, signatureSegment] = parts;
  if (!headerSegment || !payloadSegment || !signatureSegment) {
    return null;
  }

  try {
    const header = base64UrlDecodeJson(headerSegment);
    if (header?.alg !== 'HS256' || header?.typ !== 'JWT') {
      return null;
    }

    const expectedSig = createHmac('sha256', getJwtSecret())
      .update(`${headerSegment}.${payloadSegment}`)
      .digest();
    const actualSig = Buffer.from(signatureSegment, 'base64url');

    if (actualSig.length !== expectedSig.length || !timingSafeEqual(actualSig, expectedSig)) {
      return null;
    }

    const payload = base64UrlDecodeJson(payloadSegment);
    const now = Math.floor(Date.now() / 1000);
    if (typeof payload?.exp !== 'number' || payload.exp <= now) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}
