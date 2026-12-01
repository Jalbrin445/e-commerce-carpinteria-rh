import multer from 'multer';
import { fileTypeFromBuffer } from 'file-type';

const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];
const TAMANO_MAX_BYTES = 5 * 1024 * 1024; // 5 MB por archivo
const MAX_ARCHIVOS = 6;

// Almacenamiento en memoria para inspeccionar bytes antes de subir a Cloudinary
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    if (!TIPOS_PERMITIDOS.includes(file.mimetype)) {
        const error = new Error('Formato no permitido. Solo se aceptan imágenes JPG, PNG o WEBP.');
        error.statusCode = 400;
        return cb(error, false);
    }
    cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: TAMANO_MAX_BYTES,
    files: MAX_ARCHIVOS,
  },
});

// Middleware compuesto: Multer + Inspección real de firma binaria (Magic Bytes)
export const uploadImagenesProducto = (req, res, next) => {
  const procesarSubida = upload.array('imagenes', MAX_ARCHIVOS);

  procesarSubida(req, res, async (err) => {
    if (err) return next(err);

    // Si no vienen archivos (ej. en una edición donde solo se cambia texto), continuar
    if (!req.files || req.files.length === 0) {
      return next();
    }

    try {
      for (const archivo of req.files) {
        const tipoReal = await fileTypeFromBuffer(archivo.buffer);

        if (!tipoReal || !TIPOS_PERMITIDOS.includes(tipoReal.mime)) {
          return res.status(400).json({
            ok: false,
            mensaje: `El archivo "${archivo.originalname}" no corresponde a una imagen válida (firma binaria rechazada).`,
          });
        }
      }
      next();
    } catch (error) {
      next(error);
    }
  });
};