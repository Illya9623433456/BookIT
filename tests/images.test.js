import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestApp } from './helpers.js';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);

describe('Event images', () => {
  let app;
  let admin;
  before(async () => {
    app = await startTestApp();
    admin = await app.loginAdmin();
  });
  after(() => app.close());

  async function upload(eventId, body, { type = 'image/png', token = admin } = {}) {
    const response = await fetch(`${app.baseUrl}/events/${eventId}/image`, {
      method: 'PUT',
      headers: { 'Content-Type': type, ...(token && { Authorization: `Bearer ${token}` }) },
      body,
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }

  const download = (url) => fetch(`${app.baseUrl.replace(/\/api$/, '')}${url}`);

  test('a new event has no image', async () => {
    const event = await app.createEvent();
    assert.equal(event.imageUrl, null);
    assert.equal((await download(`/api/events/${event.id}/image`)).status, 404);
  });

  test('only the organizer can upload an image', async () => {
    const event = await app.createEvent();
    assert.equal((await upload(event.id, PNG, { token: null })).status, 401);
    assert.equal((await upload(event.id, PNG, { token: await app.registerUser() })).status, 403);
    assert.equal((await upload(99999, PNG)).status, 404);
  });

  test('the uploaded image is served with long caching and shows up in the event', async () => {
    const event = await app.createEvent();
    const { status, body } = await upload(event.id, PNG);
    assert.equal(status, 200);
    assert.match(body.imageUrl, new RegExp(`^/api/events/${event.id}/image\\?v=\\w+$`));

    const image = await download(body.imageUrl);
    assert.equal(image.status, 200);
    assert.equal(image.headers.get('content-type'), 'image/png');
    assert.match(image.headers.get('cache-control'), /immutable/);
    assert.ok(Buffer.from(await image.arrayBuffer()).equals(PNG));

    const { body: list } = await app.request('GET', '/events?limit=50');
    assert.equal(list.data.find((e) => e.id === event.id).imageUrl, body.imageUrl);
  });

  test('replacing the image changes its URL, so browsers do not show the old one', async () => {
    const event = await app.createEvent();
    const first = await upload(event.id, PNG);
    await new Promise((resolve) => setTimeout(resolve, 5));
    const second = await upload(event.id, JPEG, { type: 'image/jpeg' });
    assert.notEqual(first.body.imageUrl, second.body.imageUrl);
    assert.equal((await download(second.body.imageUrl)).headers.get('content-type'), 'image/jpeg');
  });

  test('only real JPEG, PNG or WebP files under 2 MB are accepted', async () => {
    const event = await app.createEvent();
    assert.equal((await upload(event.id, 'hello', { type: 'text/plain' })).status, 415);
    assert.equal((await upload(event.id, Buffer.from('not really a png'))).status, 415);

    const big = Buffer.concat([JPEG, Buffer.alloc(2.5 * 1024 * 1024)]);
    const { status, body } = await upload(event.id, big, { type: 'image/jpeg' });
    assert.equal(status, 413);
    assert.equal(body.error.message, 'Image is too large (max 2 MB)');
  });

  test('the image can be removed and disappears together with the event', async () => {
    const event = await app.createEvent();
    const { body: uploaded } = await upload(event.id, PNG);

    const { status, body } = await app.request('DELETE', `/events/${event.id}/image`, { token: admin });
    assert.equal(status, 200);
    assert.equal(body.imageUrl, null);
    assert.equal((await download(uploaded.imageUrl)).status, 404);

    const other = await app.createEvent();
    const { body: otherUploaded } = await upload(other.id, PNG);
    await app.request('DELETE', `/events/${other.id}`, { token: admin });
    assert.equal((await download(otherUploaded.imageUrl)).status, 404);
  });
});