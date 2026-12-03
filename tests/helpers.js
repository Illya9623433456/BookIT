import { openDatabase } from '../src/db/database.js';
import { createApp, createServices } from '../src/app.js';
import { hashPassword } from '../src/utils/password.js';
process.env.NODE_ENV = 'test'; 
export const ADMIN = { email: 'admin@test.dev', password: 'Admin123!' };
export const inDays = (days) => new Date(Date.now() + days * 86_400_000).toISOString();

export async function startTestApp({ holdMinutes = 10, appOptions } = {}) {
  const db = openDatabase(':memory:');
  const services = createServices(db, {
    jwtSecret: 'test-secret',
    jwtExpiresInSeconds: 3600,
    bookingHoldMinutes: holdMinutes,
  });
  await services.userRepository.create({
    name: 'Admin',
    email: ADMIN.email,
    passwordHash: await hashPassword(ADMIN.password),
    role: 'admin',
  });

  const server = createApp(services, appOptions).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  async function request(method, path, { token, body } = {}) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(baseUrl + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
        return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : null };
  }

  let userCounter = 0;
  const api = {
    request,
    services,
    baseUrl,
    async loginAdmin() {
      const { body } = await request('POST', '/auth/login', { body: ADMIN });
      return body.token;
    },
    async registerUser(name = 'Test User') {
      userCounter += 1;
      const { body } = await request('POST', '/auth/register', {
        body: { name, email: `user${userCounter}@test.dev`, password: 'secret123' },
      });
      return body.token;
    },
    async createEvent(overrides = {}) {
      const token = await api.loginAdmin();
      const { status, body } = await request('POST', '/events', {
        token,
        body: {
          title: 'Test event',
          description: 'Created in a test',
          category: 'tech',
          location: 'Warsaw',
          startsAt: inDays(7),
          totalSeats: 10,
          ...overrides,
        },
      });
      if (status !== 201) throw new Error(`createEvent failed: ${status} ${JSON.stringify(body)}`);
      return body;
    },
    async close() {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
      db.close();
    },
  };
  return api;
}