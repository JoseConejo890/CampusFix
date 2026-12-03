import { Router } from 'express';
import { requireAuth } from '../auth/authenticate.js';
import { signJwt } from '../auth/jwt.js';
import { hashPassword, verifyPassword } from '../auth/password.js';

const MIN_PASSWORD_LENGTH = 6;

function sanitizeUser(user) {
  return {
    id: String(user.id),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

/**
 * Builds the Express router for /api/auth endpoints (login, me, password).
 */
export function createAuthRouter(repository) {
  const router = Router();

  router.post('/login', async (req, res, next) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    try {
      const user = await repository.findUserByEmail(email);
      if (!user || !verifyPassword(password, user.password_hash)) {
        return res.status(401).json({ error: 'Credenciales inválidas' });
      }

      const publicUser = sanitizeUser(user);
      const token = signJwt({
        sub: publicUser.id,
        name: publicUser.name,
        email: publicUser.email,
        role: publicUser.role,
      });

      return res.json({ token, user: publicUser });
    } catch (error) {
      return next(error);
    }
  });

  router.get('/me', requireAuth, async (req, res, next) => {
    try {
      const user = await repository.findUserById(req.user.id);
      if (!user) {
        return res.status(401).json({ error: 'Authentication required' });
      }
      return res.json({ user: sanitizeUser(user) });
    } catch (error) {
      return next(error);
    }
  });

  router.patch('/password', requireAuth, async (req, res, next) => {
    const currentPassword = typeof req.body?.currentPassword === 'string'
      ? req.body.currentPassword
      : '';
    const newPassword = typeof req.body?.newPassword === 'string'
      ? req.body.newPassword
      : '';

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'currentPassword and newPassword are required' });
    }
    if (newPassword.trim().length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        error: `newPassword must be at least ${MIN_PASSWORD_LENGTH} characters long`,
      });
    }

    try {
      const user = await repository.findUserAuthById(req.user.id);
      if (!user) {
        return res.status(401).json({ error: 'Authentication required' });
      }
      if (!verifyPassword(currentPassword, user.password_hash)) {
        return res.status(401).json({ error: 'La contraseña actual es incorrecta' });
      }

      const newHash = hashPassword(newPassword);
      await repository.updatePasswordHash(user.id, newHash);
      return res.json({ message: 'Contraseña actualizada' });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
