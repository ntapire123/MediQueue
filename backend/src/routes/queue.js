import { Router } from 'express';
import * as queueController from '../controllers/queueController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post(
  '/analyze',
  authenticate,
  requireRole('patient'),
  asyncHandler(queueController.analyze)
);

router.post(
  '/join',
  authenticate,
  requireRole('patient'),
  asyncHandler(queueController.joinQueue)
);

router.get(
  '/my-status',
  authenticate,
  requireRole('patient'),
  asyncHandler(queueController.getMyStatus)
);

router.get(
  '/history',
  authenticate,
  requireRole('patient'),
  asyncHandler(queueController.getHistory)
);

router.get(
  '/',
  authenticate,
  requireRole('provider'),
  asyncHandler(queueController.getProviderQueue)
);

router.patch(
  '/:id/status',
  authenticate,
  requireRole('provider'),
  asyncHandler(queueController.updateStatus)
);

export default router;
