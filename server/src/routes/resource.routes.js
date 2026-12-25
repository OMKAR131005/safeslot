import { Router } from 'express';
import {
  createResource,
  getAvailability,
  listResources,
  updateResource,
} from '../controllers/resource.controller.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createResourceSchema,
  dateQuerySchema,
  idSchema,
  updateResourceSchema,
} from '../utils/schemas.js';

export const resourceRoutes = Router();

resourceRoutes.use(requireAuth);
resourceRoutes.get('/', listResources);
resourceRoutes.get(
  '/:id/availability',
  validate('params', idSchema),
  validate('query', dateQuerySchema),
  getAvailability,
);
resourceRoutes.post('/', requireAdmin, validate('body', createResourceSchema), createResource);
resourceRoutes.patch(
  '/:id',
  requireAdmin,
  validate('params', idSchema),
  validate('body', updateResourceSchema),
  updateResource,
);
