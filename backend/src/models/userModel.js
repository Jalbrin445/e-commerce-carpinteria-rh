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
}