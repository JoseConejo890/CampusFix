import { getPool } from '../db.js';

/**
 * Finds a user by email (case-insensitive) including password_hash for login verification.
 */
export async function findUserByEmail(email) {
  const { rows } = await getPool().query(
    `
      SELECT id, name, email, password_hash, role
      FROM users
      WHERE lower(btrim(email)) = lower(btrim($1))
      LIMIT 1
    `,
    [email],
  );
  return rows[0] ?? null;
}

/**
 * Finds a user by ID without exposing password_hash.
 */
export async function findUserById(id) {
  const { rows } = await getPool().query(
    `
      SELECT id, name, email, role
      FROM users
      WHERE id = $1
      LIMIT 1
    `,
    [id],
  );
  return rows[0] ?? null;
}

/**
 * Finds a user by ID including password_hash for password change verification.
 */
export async function findUserAuthById(id) {
  const { rows } = await getPool().query(
    `
      SELECT id, name, email, password_hash, role
      FROM users
      WHERE id = $1
      LIMIT 1
    `,
    [id],
  );
  return rows[0] ?? null;
}

/**
 * Updates only password_hash and updated_at for the given user.
 */
export async function updatePasswordHash(id, newPasswordHash) {
  const { rowCount } = await getPool().query(
    `
      UPDATE users
      SET password_hash = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `,
    [id, newPasswordHash],
  );
  return rowCount > 0;
}

export const defaultAuthRepository = {
  findUserByEmail,
  findUserById,
  findUserAuthById,
  updatePasswordHash,
};
