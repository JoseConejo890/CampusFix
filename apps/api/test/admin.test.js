import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import pg from 'pg';
import { createApp } from '../src/app.js';
import { hashPassword, verifyPassword } from '../src/auth/password.js';
import { getPool } from '../src/db.js';

const connectionString = process.env.TEST_DATABASE_URL;

test('admin catalogs, password changes and incident history work with JWT and PostgreSQL', {
  skip: !connectionString,
}, async (t) => {
  const schema = `campusfix_test_${randomUUID().replaceAll('-', '')}`;
  const setup = new pg.Pool({ connectionString });
  const isolated = new URL(connectionString);
  const options = isolated.searchParams.get('options') ?? '';
  isolated.searchParams.set('options', `${options} -c search_path=${schema}`.trim());
  const env = process.env;
  process.env = { ...env, DATABASE_URL: isolated.href,
    NODE_ENV: 'production', JWT_SECRET: randomUUID(), DEV_AUTH_ENABLED: 'false' };
  t.after(() => { process.env = env; });
  const pool = getPool();
  let server;
  try {
    await setup.query(`CREATE SCHEMA "${schema}"`);
    for (const file of ['001_schema.sql', '002_closure.sql']) {
      const migration = await readFile(new URL(`../db/migrations/${file}`, import.meta.url), 'utf8');
      await pool.query(migration);
    }
    const password = 'Initial test password';
    await pool.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES ('Admin', 'admin@example.invalid', $1, 'admin')",
      [hashPassword(password)],
    );
    server = createApp().listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}/api`;
    async function request(path, { method = 'GET', body, token, status = 200 } = {}) {
      const headers = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      const result = await fetch(base + path, { method, headers, body: JSON.stringify(body) });
      const data = await result.json();
      assert.equal(result.status, status, `${method} ${path}: ${data.error ?? ''}`);
      return data;
    }
    const login = (email, password, status = 200) => request('/auth/login', {
      method: 'POST', body: { email, password }, status,
    });

    const admin = await login('admin@example.invalid', password);
    assert.deepEqual(await request('/auth/me', { token: admin.token }), { user: admin.user });
    const adminPost = { method: 'POST', token: admin.token, status: 201 };
    const technicianData = { name: ' Technician ', email: ' TECH@example.invalid ', role: 'technician', password };
    const { user: technician } = await request('/users', { ...adminPost, body: technicianData });
    assert.deepEqual(technician, { id: technician.id, name: 'Technician', email: 'tech@example.invalid', role: 'technician' });
    const { rows: [stored] } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [technician.id]);
    assert.notEqual(stored.password_hash, password);
    assert.equal(verifyPassword(password, stored.password_hash), true);
    const technicianSession = await login(technician.email, password);

    await request('/users', { ...adminPost, status: 409, body: { ...technicianData, email: technician.email } });
    const { category } = await request('/categories', { ...adminPost, body: { name: ' Redes ' } });
    assert.deepEqual(category, { id: category.id, name: 'Redes', description: null });
    await request('/categories', { ...adminPost, status: 409, body: { name: 'redes' } });
    await request('/categories', { ...adminPost, token: technicianSession.token, status: 403, body: { name: 'Other' } });

    const passwordChange = { method: 'PATCH', token: technicianSession.token };
    const newPassword = 'Updated test password';
    await request('/auth/password', { ...passwordChange, status: 401, body: { currentPassword: 'Wrong', newPassword } });
    await request('/auth/password', { ...passwordChange,
      body: { currentPassword: password, newPassword, name: 'Ignored', role: 'admin' } });
    await login(technician.email, password, 401);
    const updatedSession = await login(technician.email, newPassword);
    assert.deepEqual(updatedSession.user, technician);

    const { rows: [incident] } = await pool.query(
      "INSERT INTO incidents (title, description, location, category_id, reported_by) VALUES ('Lamp', 'Broken', 'Library', $1, $2) RETURNING id",
      [category.id, technician.id],
    );
    const path = `/incidents/${incident.id}`;
    await request(path, { method: 'PATCH', token: updatedSession.token, status: 403, body: { assignedTo: technician.id } });
    await request(path, { method: 'PATCH', token: admin.token, body: { assignedTo: technician.id } });
    await request(path, { method: 'PATCH', token: updatedSession.token, body: { status: 'closed' } });
    const { updates } = await request(`${path}/history`, { token: updatedSession.token });
    assert.deepEqual(updates.map(entry => entry.changed_by), [admin.user.id, technician.id]);
    assert.equal(updates.at(-1).new_status, 'closed');

    await pool.query("UPDATE users SET role = 'student' WHERE id = $1", [admin.user.id]);
    await request('/categories', { ...adminPost, status: 403, body: { name: 'Stale role' } });
  } finally {
    try {
      if (server) await new Promise((resolve, reject) =>
        server.close(error => error ? reject(error) : resolve()));
      await pool.end();
      await setup.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await setup.end();
    }
  }
});
