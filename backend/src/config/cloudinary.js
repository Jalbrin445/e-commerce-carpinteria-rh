import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export const subirImagenCloudinary = (buffer, carpeta = 'carpinteria-rh/productos') => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: carpeta,
        resource_type: 'image',
        transformation: [
          { width: 1400, crop: 'limit' }, // Evita imágenes gigantes innecesarias
          { quality: 'auto', fetch_format: 'auto' }, // Optimiza peso y entrega WebP
        ],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url_imagen: result.secure_url,
          public_id: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
};

export const eliminarImagenCloudinary = async (publicId) => {
  if (!publicId) return;
  await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
};

export default cloudinary;