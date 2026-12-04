import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp } from './helpers.js';

describe('API docs', () => {
  let app;
  before(async () => (app = await startTestApp()));
  after(() => app.close());

  test('GET /openapi.json describes every endpoint', async () => {
    const { status, body } = await app.request('GET', '/openapi.json');
    assert.equal(status, 200);
    assert.equal(body.openapi, '3.0.3');

    const documented = Object.entries(body.paths).flatMap(([path, methods]) =>
      Object.keys(methods)
        .filter((m) => m !== 'parameters')
        .map((m) => `${m.toUpperCase()} ${path}`)
    );
    for (const route of [
      'POST /auth/register', 'POST /auth/login', 'GET /auth/me',
      'GET /events', 'POST /events', 'GET /events/{id}/bookings', 'GET /events/{id}', 'PATCH /events/{id}', 'DELETE /events/{id}',
      'POST /events/{id}/waitlist', 'DELETE /events/{id}/waitlist', 'GET /waitlist/me', 'GET /bookings/{id}/ticket', 'GET /tickets/{code}', 'POST /tickets/{code}/check-in',
      'POST /bookings', 'GET /bookings/me', 'POST /bookings/{id}/confirm', 'POST /bookings/{id}/cancel',
      'GET /events/{id}/image', 'PUT /events/{id}/image', 'DELETE /events/{id}/image',
    ]) {
      assert.ok(documented.includes(route), `${route} is missing in the docs`);
    }
  });

  test('every $ref in the spec points to an existing schema', async () => {
    const { body } = await app.request('GET', '/openapi.json');
    const refs = [...JSON.stringify(body).matchAll(/"\$ref":"#\/components\/schemas\/(\w+)"/g)].map((m) => m[1]);
    assert.ok(refs.length > 0);
    for (const name of refs) assert.ok(body.components.schemas[name], `schema ${name} does not exist`);
  });

  test('GET /docs serves the Swagger UI page', async () => {
    const response = await fetch(`${app.baseUrl}/docs`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.match(await response.text(), /SwaggerUIBundle/);
  });
});