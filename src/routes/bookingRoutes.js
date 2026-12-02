import { Router } from 'express';
export function createBookingRouter(bookingController, { requireAuth }) {
  const router = Router();
  router.use(requireAuth);
  router.post('/', bookingController.create);             
  router.get('/me', bookingController.listMine);          
  router.post('/:id/confirm', bookingController.confirm); 
  router.post('/:id/cancel', bookingController.cancel);   
  return router;
}