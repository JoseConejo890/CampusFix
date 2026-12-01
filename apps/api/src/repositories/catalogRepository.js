import { getPool } from '../db.js';

/**
 * Lists all incident categories ordered alphabetically.
 */
export async function listCategories() {
  const { rows } = await getPool().query(
    `
      SELECT id, name, description
      FROM categories
      ORDER BY name ASC, id ASC
    `,
  );
  return rows;
}

/**
 * Lists users without exposing password hashes, ordered by role and name.
 */
export async function listUsers() {
  const { rows } = await getPool().query(
    `
      SELECT id, name, email, role
      FROM users
      ORDER BY role ASC, name ASC, id ASC
    `,
  );
  return rows;
}

export const defaultCatalogRepository = {
  listCategories,
  listUsers,
  async createUser({ name, email, passwordHash, role }) {
    const { rows } = await getPool().query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4) RETURNING id, name, email, role`,
      [name, email, passwordHash, role],
    );
    return rows[0];
  },
  async createCategory({ name, description }) {
    const { rows } = await getPool().query(
      `INSERT INTO categories (name, description)
       VALUES ($1, $2) RETURNING id, name, description`,
      [name, description],
    );
    return rows[0];
  },
};
