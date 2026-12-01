import { Router } from 'express';
import { requireAuth } from '../auth/authenticate.js';
import { hashPassword } from '../auth/password.js';

const ROLES = new Set(['student', 'technician', 'admin']);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function trimmed(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Builds the Express router for /api/categories and /api/users catalog endpoints.
 */
export function createCatalogRouter(repository, authRepository) {
  const router = Router();

  async function requireAdmin(req, res, next) {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Solo un administrador puede realizar esta acción' });
    }
    const user = await authRepository.findUserById(req.user.id);
    if (!user) return res.status(401).json({ error: 'Authentication required' });
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Solo un administrador puede realizar esta acción' });
    }
    return next();
  }

  router.get('/categories', async (_req, res, next) => {
    try {
      const categories = await repository.listCategories();
      return res.json({ categories });
    } catch (error) {
      return next(error);
    }
  });

  router.get('/users', async (_req, res, next) => {
    try {
      const users = await repository.listUsers();
      return res.json({ users });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/users', requireAuth, requireAdmin, async (req, res) => {
    const name = trimmed(req.body?.name);
    const email = trimmed(req.body?.email).toLowerCase();
    const { password, role } = req.body ?? {};
    if (!name || !EMAIL.test(email) || typeof password !== 'string'
      || password.length < 6 || !password.trim() || !ROLES.has(role)) {
      return res.status(400).json({ error: 'Se requieren nombre, correo válido, contraseña de al menos 6 caracteres y rol válido' });
    }

    try {
      const user = await repository.createUser({ name, email, role, passwordHash: hashPassword(password) });
      return res.status(201).json({
        user: { id: String(user.id), name: user.name, email: user.email, role: user.role },
      });
    } catch (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'El correo ya existe' });
      throw error;
    }
  });

  router.post('/categories', requireAuth, requireAdmin, async (req, res) => {
    const name = trimmed(req.body?.name);
    const description = req.body?.description;
    if (!name || (description !== undefined && typeof description !== 'string')) {
      return res.status(400).json({ error: 'Se requiere un nombre y la descripción debe ser texto' });
    }

    try {
      const category = await repository.createCategory({ name, description: trimmed(description) || null });
      return res.status(201).json({ category });
    } catch (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'La categoría ya existe' });
      throw error;
    }
  });

  return router;
}
