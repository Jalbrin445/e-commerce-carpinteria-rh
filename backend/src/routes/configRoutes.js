import { Router } from 'express';
import { ConfigController } from '../controllers/configController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { checkRole } from '../middlewares/roleMiddleware.js';

const router = Router();

// Pública
router.get('/', ConfigController.obtener);

// Exclusiva Admin
router.put('/', verifyToken, checkRole(['admin']), ConfigController.actualizar);

export default router;