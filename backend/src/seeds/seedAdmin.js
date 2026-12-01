import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

const validarPasswordFuerte = (password) => {
  // Mínimo 10 caracteres, 1 mayúscula, 1 minúscula, 1 número y 1 símbolo
  const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{10,}$/;
  return regex.test(password);
};

async function ejecutarSeed() {
  const client = await pool.connect();

  try {
    console.log('Iniciando ejecución de esquema y seed administrativo...');
    await client.query('BEGIN');

    // 1. Ejecutar archivo schema.sql
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    await client.query(schemaSQL);
    console.log('Tablas, índices, roles y categorías base verificados.');

    // 2. Validar credenciales iniciales desde .env
    const nombre = process.env.ADMIN_INIT_NOMBRE;
    const email = process.env.ADMIN_INIT_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_INIT_PASSWORD;

    if (!nombre || !email || !password) {
      throw new Error('Faltan variables ADMIN_INIT_* en el archivo .env');
    }

    if (!validarPasswordFuerte(password)) {
      throw new Error(
        'La contraseña ADMIN_INIT_PASSWORD no cumple la política OWASP (mínimo 10 caracteres, mayúscula, minúscula, número y símbolo).'
      );
    }

    // 3. Obtener ID del rol 'admin'
    const rolRes = await client.query("SELECT id FROM roles WHERE nombre = 'admin'");
    if (rolRes.rowCount === 0) {
      throw new Error("No se encontró el rol 'admin' en la base de datos.");
    }
    const adminRolId = rolRes.rows[0].id;

    // 4. Cifrar contraseña (OWASP recomienda salt rounds >= 12)
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 5. Insertar usuario administrador si no existe previamente
    const insertAdminQuery = `
      INSERT INTO usuarios (nombre, email, password_hash, rol_id, activo)
      VALUES ($1, $2, $3, $4, TRUE)
      ON CONFLICT (email) DO NOTHING
      RETURNING id, nombre, email;
    `;

    const adminRes = await client.query(insertAdminQuery, [
      nombre,
      email,
      passwordHash,
      adminRolId,
    ]);

    await client.query('COMMIT');

    if (adminRes.rowCount > 0) {
      console.log(`Usuario Administrador creado con éxito: ${adminRes.rows[0].email}`);
    } else {
      console.log(`El usuario administrador (${email}) ya existía. No se realizaron duplicados.`);
    }
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error durante el proceso de seed:', error.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

ejecutarSeed();