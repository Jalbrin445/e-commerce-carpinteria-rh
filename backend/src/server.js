import dotenv from 'dotenv';
import app from './app.js';
import { pool } from './config/db.js';

dotenv.config();

const PORT = Number(process.env.PORT) || 4000;

async function iniciarServidor() {
  try {
    // Verificar conexión activa a PostgreSQL al arrancar
    const client = await pool.connect();
    console.log('Conexión exitosa a PostgreSQL (carpinteria_rh_db).');
    client.release();

    const server = app.listen(PORT, () => {
      console.log(`Servidor API escuchando en http://localhost:${PORT}/api/v1`);
    });

    // Apagado controlado (Graceful Shutdown)
    const cerrarServidor = async () => {
      console.log('\nCerrando servidor y pool de conexiones...');
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    };

    process.on('SIGINT', cerrarServidor);
    process.on('SIGTERM', cerrarServidor);
  } catch (error) {
    console.error('No se pudo conectar a PostgreSQL al iniciar el servidor:', error.message);
    process.exit(1);
  }
}

iniciarServidor();