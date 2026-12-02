import { ForbiddenError, UnauthorizedError } from '../errors/AppError.js';

export function requireAuth(authService) {
  return (req, res, next) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    const user = scheme === 'Bearer' ? authService.verify(token) : null;
    if (!user) {
      return next(new UnauthorizedError('Please log in to continue'));
    }
    req.user = user;
    next();
  };
}

export function requireRole(role) {
  return (req, res, next) => {
    if (req.user?.role !== role) {
      return next(new ForbiddenError());
    }
    next();
  };
}