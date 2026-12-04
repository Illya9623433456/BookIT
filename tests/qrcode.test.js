import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createQrMatrix, qrSvg } from '../src/utils/qrcode.js';

const finderAt = (m, x, y) =>
  [0, 1, 2, 3, 4, 5, 6].every((i) => m[y][x + i] && m[y + 6][x + i] && m[y + i][x] && m[y + i][x + 6]) &&
  !m[y + 1][x + 1] && m[y + 3][x + 3];

describe('QR code generator', () => {
  test('picks the smallest version that fits the text', () => {
    assert.equal(createQrMatrix('BK-1001').length, 21);
    assert.equal(createQrMatrix('x'.repeat(60)).length, 33);
    assert.equal(createQrMatrix('x'.repeat(200)).length, 57);
  });

  test('draws the three finder patterns in the corners', () => {
    const m = createQrMatrix('https://bookit.example/admin.html?ticket=BK-1001-abcdefghijkl');
    const end = m.length - 7;
    assert.ok(finderAt(m, 0, 0));
    assert.ok(finderAt(m, end, 0));
    assert.ok(finderAt(m, 0, end));
  });

  test('returns an SVG and rejects text that is too long', () => {
    assert.match(qrSvg('hello'), /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 29 29"/);
    assert.throws(() => qrSvg('x'.repeat(300)), /too long/);
  });
});