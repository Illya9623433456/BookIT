import { Router } from 'express';

export function createAuthRouter(authController, { requireAuth, loginLimiter }) {
  const router = Router();
  router.post('/register', authController.register);
  router.post('/login', loginLimiter, authController.login);
  router.get('/me', requireAuth, authController.me);
  return router;
}