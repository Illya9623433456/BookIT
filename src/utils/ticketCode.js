import { createHmac, timingSafeEqual } from 'node:crypto';

const REF_OFFSET = 1000;
const CODE_PATTERN = /^BK-(\d{4,})-([A-Za-z0-9_-]{12})$/;

const sign = (bookingId, secret) =>
  createHmac('sha256', secret).update(`ticket:${bookingId}`).digest('base64url').slice(0, 12);

export const createTicketCode = (bookingId, secret) => `BK-${REF_OFFSET + bookingId}-${sign(bookingId, secret)}`;

export function parseTicketCode(code, secret) {
  const match = CODE_PATTERN.exec(String(code ?? '').trim());
  if (!match) return null;
  const bookingId = Number(match[1]) - REF_OFFSET;
  if (!Number.isSafeInteger(bookingId) || bookingId < 1) return null;
  const expected = Buffer.from(sign(bookingId, secret));
  const actual = Buffer.from(match[2]);
  return timingSafeEqual(expected, actual) ? bookingId : null;
}