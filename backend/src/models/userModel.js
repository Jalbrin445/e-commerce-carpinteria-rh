import { query } from '../config/db.js';

export class UserModel {
    static async buscarParaLogin(email) {
        /*
            Método utilizado para buscar un usuario por el email para hacer el login
        */
        const sql = `
            SELECT u.id, u.nombre, u.email, u.password_hash, u.activo, r.nombre AS rol
            FROM usuarios u
            INNER JOIN roles r ON u.rol_id = r.id
            WHERE LOWER(u.email) = LOWER($1);
        `;
        const result = await query(sql, [email]);
        return result.rows[0] || null;
    }

    static async buscarPorId(id) {
        /*
            Método utilizado para buscar un usuario por su id.
        */
        const sql = `
            SELECT u.id, u.nombre, u.email, u.activo, u.creado_en, r.nombre AS rol
            FROM usuarios u
            INNER JOIN roles r ON u.rol_id = r.id
            WHERE u.id = $1;
        `;
        const result = await query(sql, [id]);
        return result.rows[0] || null;
    }
    static async obtenerTodos() {
        /*
            Metodo en la capa de modelo del modulo de usuarios para obtener todos los usuarios del sistema
        */
        //consulta
        const sql = `
            SELECT u.id, u.nombre, u.email, u.activo, u.creado_en, r.nombre AS rol
            FROM usuarios u
            INNER JOIN roles r ON u.rol_id = r.id
            ORDER BY u.id ASC;
        `;
        // petición
        const result = await query(sql);
        return result.rows;
    }

    static async buscarPorEmail(email) {
        /*
            Método de la capa de modelo del modulo de usuarios para buscar un usuario por su email
        */
        const sql = 'SELECT id FROM usuarios WHERE LOWER(email) = LOWER($1);';
        const result = await query(sql, [email]);
        return result.rows[0] || null;
    }

    static async obtenerRolPorNombre(nombreRol) {
        /*
            Método de la capa de modelo del modulo de usuario para obtener un rol por el nombre
        */
        const sql = 'SELECT id, nombre FROM roles WHERE nombre = $1;';
        const result = await query(sql, [nombreRol]);
        return result.rows[0] || null;
    }

    static async crear({ nombre, email, passwordHash, rolId }) {
        /*
            Metodo de la capa de modelo del modulo de usuario para crear un nuevo usuario
        */
        const sql = `
            INSERT INTO usuarios (nombre, email, password_hash, rol_id, activo)
            VALUES ($1, $2, $3, $4, TRUE)
            RETURNING id, nombre, email, activo, creado_en;
        `;
        const result = await query(sql, [nombre, email, passwordHash, rolId]);
        return result.rows[0];
    }

    static async actualizarRolYEstado(id, { rolId, activo }) {
        /*
            Método de la capa de modelo del modulo de usuarios para actualizar un rol y el estado del usuario
        */
        const sql = `
            UPDATE usuarios
            SET rol_id = $1, activo = $2
            WHERE id = $3
            RETURNING id, nombre, email, activo, creado_en;
        `;
        const result = await query(sql, [rolId, activo, id]);
        return result.rows[0];
    }

    static async contarAdminsActivos() {
        /*
            Método de la capa de modelo del modulo de usuario para contar a los usuarios administrativos activos
        */
        const sql = `
            SELECT COUNT(*)::int AS total
            FROM usuarios u
            INNER JOIN roles r ON u.rol_id = r.id
            WHERE r.nombre = 'admin' AND u.activo = TRUE;
        `;
        const result = await query(sql);
        return result.rows[0].total;
    }
}