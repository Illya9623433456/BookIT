import { Router } from 'express';

export function createEventRouter(eventController, { requireAuth, requireAdmin }) {
  const router = Router();
  router.get('/', eventController.list);                                      
  router.get('/:id', eventController.getById);                                
  router.post('/', requireAuth, requireAdmin, eventController.create);        
  router.patch('/:id', requireAuth, requireAdmin, eventController.update);    
  router.delete('/:id', requireAuth, requireAdmin, eventController.remove);   
  return router;
}