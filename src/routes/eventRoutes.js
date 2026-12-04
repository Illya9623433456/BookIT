import express, { Router } from 'express';
import { IMAGE_TYPES, MAX_IMAGE_SIZE } from '../services/EventService.js';

export function createEventRouter(eventController, { requireAuth, requireAdmin }) {
  const router = Router();
  const imageBody = express.raw({ type: IMAGE_TYPES, limit: MAX_IMAGE_SIZE });

  router.get('/', eventController.list);
  router.get('/:id', eventController.getById);
  router.post('/', requireAuth, requireAdmin, eventController.create);
  router.patch('/:id', requireAuth, requireAdmin, eventController.update);
  router.delete('/:id', requireAuth, requireAdmin, eventController.remove);

  router.get('/:id/image', eventController.getImage);
  router.put('/:id/image', requireAuth, requireAdmin, imageBody, eventController.setImage);
  router.delete('/:id/image', requireAuth, requireAdmin, eventController.removeImage);

  return router;
}