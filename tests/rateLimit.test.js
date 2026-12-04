import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN, startTestApp } from './helpers.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Login rate limiting', () => {
  let app;
  before(async () => (app = await startTestApp({ appOptions: { loginRateLimit: { windowMs: 2000, max: 3 } } })));
  after(() => app.close());

  const login = (password) => app.request('POST', '/auth/login', { body: { email: ADMIN.email, password } });

  test('successful logins do not count towards the limit', async () => {
    for (let i = 0; i < 5; i += 1) {
      assert.equal((await login(ADMIN.password)).status, 200);
    }
  });

  test('blocks further attempts after too many failed logins, then lets you in again', async () => {
    for (let i = 0; i < 3; i += 1) {
      const { status, headers } = await login('wrong-password');
      assert.equal(status, 401);
      assert.equal(headers.get('ratelimit-remaining'), String(2 - i));
    }

    const blocked = await login('wrong-password');
    assert.equal(blocked.status, 429);
    assert.match(blocked.body.error.message, /Too many failed login attempts/);
    assert.ok(Number(blocked.headers.get('retry-after')) >= 1);

    assert.equal((await login(ADMIN.password)).status, 429);

    await sleep(2100);
    assert.equal((await login(ADMIN.password)).status, 200);
  });
});