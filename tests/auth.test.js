import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN, startTestApp } from './helpers.js';

describe('Auth API', () => {
  let app;
  before(async () => (app = await startTestApp()));
  after(() => app.close());

  test('GET /health returns ok', async () => {
    const { status, body } = await app.request('GET', '/health');
    assert.equal(status, 200);
    assert.equal(body.status, 'ok');
  });

  test('register creates a user and returns a token without the password hash', async () => {
    const { status, body } = await app.request('POST', '/auth/register', {
      body: { name: 'Alex Morgan', email: 'Alex@Example.com', password: 'secret123' },
    });
    assert.equal(status, 201);
    assert.ok(body.token);
    assert.equal(body.user.email, 'alex@example.com'); 
    assert.equal(body.user.role, 'user');
    assert.equal(body.user.passwordHash, undefined);
  });

  test('register rejects a duplicate email with 409', async () => {
    const { status } = await app.request('POST', '/auth/register', {
      body: { name: 'Someone', email: 'alex@example.com', password: 'secret123' },
    });
    assert.equal(status, 409);
  });

  test('register validates input and lists every invalid field', async () => {
    const { status, body } = await app.request('POST', '/auth/register', {
      body: { name: '', email: 'not-an-email', password: '123' },
    });
    assert.equal(status, 400);
    const fields = body.error.details.map((d) => d.field).sort();
    assert.deepEqual(fields, ['email', 'name', 'password']);
  });

  test('login gives the same message for a wrong password and an unknown email', async () => {
    const wrongPassword = await app.request('POST', '/auth/login', { body: { email: ADMIN.email, password: 'nope1234' } });
    const unknownEmail = await app.request('POST', '/auth/login', { body: { email: 'ghost@test.dev', password: 'nope1234' } });
    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.equal(wrongPassword.body.error.message, unknownEmail.body.error.message);
  });

  test('GET /auth/me needs a valid token', async () => {
    assert.equal((await app.request('GET', '/auth/me')).status, 401);
    assert.equal((await app.request('GET', '/auth/me', { token: 'fake.token.value' })).status, 401);

    const token = await app.loginAdmin();
    const { status, body } = await app.request('GET', '/auth/me', { token });
    assert.equal(status, 200);
    assert.equal(body.role, 'admin');
  });
});