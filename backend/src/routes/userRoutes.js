import { Router } from 'express';
import { UserController } from '../controllers/userController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { checkRole } from '../middlewares/roleMiddleware.js';

const router = Router();

router.use(verifyToken, checkRole(['admin']));

router.get('/', UserController.listar);
router.post('/', UserController.crear);
router.patch('/:id', UserController.actualizar);

export default router;