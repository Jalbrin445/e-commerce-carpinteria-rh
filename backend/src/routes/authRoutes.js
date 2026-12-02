import { Router } from 'express';
import { AuthController } from '../controllers/authController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';
import { loginRateLimiter } from '../middlewares/roleMiddleware.js';

const router = Router();

router.post('/login', loginRateLimiter, AuthController.login);
router.post('/logout', verifyToken, AuthController.logout);
router.get('/perfil', verifyToken, AuthController.obtenerPerfil);

export default router;