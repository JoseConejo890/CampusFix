import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { hashPassword, verifyPassword } from '../src/auth/password.js';
import { signJwt, verifyJwt } from '../src/auth/jwt.js';

let server;
let baseUrl;
let storedUser;
let updatedHashes;

before(async () => {
  updatedHashes = [];
  storedUser = {
    id: '2',
    name: 'Admin CampusFix',
    email: 'admin@campusfix.local',
    password_hash: hashPassword('Admin123!'),
    role: 'admin',
  };

  const app = createApp({
    authRepository: {
      findUserByEmail: async (email) => (
        email.toLowerCase() === storedUser.email ? storedUser : null
      ),
      findUserById: async (id) => (
        id === storedUser.id
          ? { id: storedUser.id, name: storedUser.name, email: storedUser.email, role: storedUser.role }
          : null
      ),
      findUserAuthById: async (id) => (id === storedUser.id ? storedUser : null),
      updatePasswordHash: async (id, newHash) => {
        updatedHashes.push({ id, newHash });
        storedUser.password_hash = newHash;
        return true;
      },
    },
  });

  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve, reject) => {
  server.close((error) => (error ? reject(error) : resolve()));
}));

test('hashPassword and verifyPassword validate matching passwords', () => {
  const hash = hashPassword('Secret123');
  assert.ok(hash.startsWith('scrypt$'));
  assert.equal(verifyPassword('Secret123', hash), true);
  assert.equal(verifyPassword('WrongPass', hash), false);
});

test('signJwt and verifyJwt reject tampered or expired tokens', () => {
  const token = signJwt({ sub: '1', role: 'student' });
  const payload = verifyJwt(token);
  assert.equal(payload?.sub, '1');
  assert.equal(verifyJwt(`${token}tampered`), null);

  const expired = signJwt({ sub: '1' }, { expiresInSeconds: -5 });
  assert.equal(verifyJwt(expired), null);
});

test('POST /api/auth/login returns JWT and user without password_hash', async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@campusfix.local', password: 'Admin123!' }),
  });

  assert.equal(response.status, 200);
  const body = await response.json();
  assert.ok(typeof body.token === 'string' && body.token.length > 20);
  assert.deepEqual(body.user, {
    id: '2',
    name: 'Admin CampusFix',
    email: 'admin@campusfix.local',
    role: 'admin',
  });
  assert.equal(body.user.password_hash, undefined);
});

test('POST /api/auth/login rejects invalid credentials with 401', async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@campusfix.local', password: 'wrong' }),
  });

  assert.equal(response.status, 401);
});

test('GET /api/auth/me requires valid JWT and returns current user', async () => {
  const unauth = await fetch(`${baseUrl}/api/auth/me`);
  assert.equal(unauth.status, 401);

  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@campusfix.local', password: 'Admin123!' }),
  });
  const { token } = await loginRes.json();

  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(meRes.status, 200);
  const meBody = await meRes.json();
  assert.equal(meBody.user.role, 'admin');
});

test('PATCH /api/auth/password updates password only when currentPassword matches', async () => {
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@campusfix.local', password: 'Admin123!' }),
  });
  const { token } = await loginRes.json();

  const wrongCurrent = await fetch(`${baseUrl}/api/auth/password`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ currentPassword: 'bad', newPassword: 'NewPassword123' }),
  });
  assert.equal(wrongCurrent.status, 401);

  const okRes = await fetch(`${baseUrl}/api/auth/password`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ currentPassword: 'Admin123!', newPassword: 'NewPassword123' }),
  });
  assert.equal(okRes.status, 200);
  assert.equal(updatedHashes.length, 1);
  assert.equal(verifyPassword('NewPassword123', storedUser.password_hash), true);

  // Old password must no longer work after password change
  const oldPassLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@campusfix.local', password: 'Admin123!' }),
  });
  assert.equal(oldPassLogin.status, 401);

  // New password works
  const newPassLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@campusfix.local', password: 'NewPassword123' }),
  });
  assert.equal(newPassLogin.status, 200);
});

test('security: login rejects SQL injection and prevents user enumeration', async () => {
  const sqli = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: "' OR '1'='1' --", password: "' OR '1'='1" }),
  });
  assert.equal(sqli.status, 401);
  const sqliBody = await sqli.json();

  const unknownUser = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'noexiste@campusfix.local', password: 'WrongPassword1' }),
  });
  assert.equal(unknownUser.status, 401);
  const unknownBody = await unknownUser.json();

  assert.deepEqual(sqliBody, { error: 'Credenciales inválidas' });
  assert.deepEqual(unknownBody, { error: 'Credenciales inválidas' });
});

test('security: password endpoint rejects whitespace-only/short passwords, tampered JWTs, and ignores name/role', async () => {
  const tamperedRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: 'Bearer invalid.jwt.token' },
  });
  assert.equal(tamperedRes.status, 401);

  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@campusfix.local', password: 'NewPassword123' }),
  });
  const { token } = await loginRes.json();

  const blankPass = await fetch(`${baseUrl}/api/auth/password`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ currentPassword: 'NewPassword123', newPassword: '      ' }),
  });
  assert.equal(blankPass.status, 400);

  const attemptRename = await fetch(`${baseUrl}/api/auth/password`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      currentPassword: 'NewPassword123',
      newPassword: 'FinalPassword123',
      name: 'Hacker Name',
      role: 'student',
    }),
  });
  assert.equal(attemptRename.status, 200);
  assert.equal(storedUser.name, 'Admin CampusFix');
  assert.equal(storedUser.role, 'admin');
});
