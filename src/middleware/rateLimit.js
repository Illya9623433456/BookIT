import { TooManyRequestsError } from '../errors/AppError.js';

export function rateLimit({ windowMs, max, message, skipSuccessfulRequests = false, key = (req) => req.ip }) {
  const hits = new Map();

  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [id, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(id);
    }
  }, windowMs);
  sweep.unref();

  return (req, res, next) => {
    const now = Date.now();
    const id = key(req);
    let entry = hits.get(id);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(id, entry);
    }

    const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.set('RateLimit-Limit', String(max));

    if (entry.count >= max) {
      res.set('RateLimit-Remaining', '0');
      res.set('Retry-After', String(retryAfter));
      return next(new TooManyRequestsError(message(retryAfter)));
    }

    entry.count += 1;
    res.set('RateLimit-Remaining', String(max - entry.count));

    if (skipSuccessfulRequests) {
      res.on('finish', () => {
        if (res.statusCode < 400) entry.count = Math.max(0, entry.count - 1);
      });
    }
    next();
  };
}