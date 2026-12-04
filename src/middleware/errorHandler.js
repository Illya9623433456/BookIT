import { AppError, NotFoundError } from '../errors/AppError.js';

export function apiNotFound(req, res, next) {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Invalid JSON in request body' } });
  }

  if (err.type === 'entity.too.large') {
    const message = req.is('image/*') ? 'Image is too large (max 2 MB)' : 'Request body is too large';
    return res.status(413).json({ error: { message } });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { message: err.message, ...(err.details && { details: err.details }) },
    });
  }

  console.error(err);
  res.status(500).json({ error: { message: 'Internal server error' } });
}