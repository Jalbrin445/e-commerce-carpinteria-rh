import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import configRoutes from './routes/configRoutes.js';
import userRoutes from './routes/userRoutes.js';

dotenv.config();

const app = express();

// 1. Confianza en proxy inverso (necesario en producción: Render, Railway, Nginx)
app.set('trust proxy', 1);

// 2. Cabeceras de seguridad HTTP (OWASP A05)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.disable('x-powered-by');

// 3. Configuración estricta de CORS con soporte para Cookies HttpOnly
const allowedOrigins = [process.env.FRONTEND_URL || 'http://localhost:5173'];

app.use(
  cors({
    origin: (origin, callback) => {
      // Permitir peticiones sin origin (como Postman/curl en desarrollo) o desde orígenes autorizados
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Bloqueado por política CORS'));
    },
    credentials: true, // Obligatorio para transmitir cookies HttpOnly
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  })
);

// 4. Rate Limiting Global (150 peticiones cada 15 min por IP)
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 150,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    mensaje: 'Demasiadas peticiones desde esta IP. Intenta nuevamente en unos minutos.',
  },
});
app.use('/api', globalLimiter);

// 5. Parseo seguro de JSON (límite 100kb para evitar DoS) y Cookies
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(cookieParser());

app.use('/api/v1/auth',authRoutes);
app.use('/api/v1/categorias', categoryRoutes);
app.use('/api/v1/configuracion',configRoutes);
app.use('/api/v1/usuarios', userRoutes);

// 6. Ruta de verificación de salud del servidor (Health Check)
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    ok: true,
    mensaje: 'API Carpintería RH y Ferretería operativa',
    entorno: process.env.NODE_ENV || 'development',
  });
});


// 7. Manejador de rutas no encontradas (404)
app.use((req, res) => {
  res.status(404).json({
    ok: false,
    mensaje: 'El recurso solicitado no existe en la API.',
  });
});

// 8. Manejador global de errores (Sin fuga de información interna en producción)
app.use((err, req, res, next) => {
  if (process.env.NODE_ENV !== 'production') {
    console.error('Error capturado:', err);
  }

  // Errores específicos de Multer (tamaño o cantidad de archivos)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      ok: false,
      mensaje: 'Uno de los archivos supera el límite máximo permitido de 5 MB.',
    });
  }

  if (err.code === 'LIMIT_FILE_COUNT') {
    return res.status(400).json({
      ok: false,
      mensaje: 'Se permite un máximo de 6 imágenes por producto.',
    });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    ok: false,
    mensaje:
      statusCode === 500 && process.env.NODE_ENV === 'production'
        ? 'Error interno del servidor.'
        : err.message || 'Error procesando la solicitud.',
  });
});

export default app;