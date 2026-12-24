import express from 'express';
import { getServices, updateService, createService, deleteService } from '../controllers/serviceController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getServices);
router.post('/', protect, authorize('model', 'admin', 'host'), createService);
router.put('/:id', protect, authorize('model', 'admin', 'host'), updateService);
router.delete('/:id', protect, authorize('model', 'admin', 'host'), deleteService);

export default router;
