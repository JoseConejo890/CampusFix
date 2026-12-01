import { verifyJwt } from './jwt.js';

/**
 * Attaches req.user when a valid Authorization: Bearer <token> header is present.
 */
export function attachAuthUser(req, _res, next) {
  const header = req.get('Authorization');
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    const payload = verifyJwt(token);
    if (payload?.sub) {
      req.user = {
        id: String(payload.sub),
        name: payload.name,
        email: payload.email,
        role: payload.role,
      };
    }
  }
  return next();
}

/**
 * Rejects unauthenticated requests with 401.
 */
export function requireAuth(req, res, next) {
  if (!req.user?.id) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  return next();
}
