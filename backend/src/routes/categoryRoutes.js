import { Router } from 'express';
import { CategoryController } from '../controllers/categoryController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { checkRole } from '../middlewares/roleMiddleware.js';

const router = Router();

// Pública
router.get('/', CategoryController.listar);

// Protegidas (Editor y Admin)
router.post('/', verifyToken, checkRole(['admin', 'editor']), CategoryController.crear);
router.put('/:id', verifyToken, checkRole(['admin', 'editor']), CategoryController.actualizar);

// Exclusiva Admin
router.delete('/:id', verifyToken, checkRole(['admin']), CategoryController.eliminar);

export default router;