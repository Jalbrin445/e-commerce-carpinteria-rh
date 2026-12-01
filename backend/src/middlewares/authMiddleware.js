import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';

export const verifyToken = async (req, res, next) => {
    try {
        const token = req.cookies?.access_token;

        if (!token) {
            return res.status(401).json({
                ok: false,
                mensaje: 'Acceso denegado. Sesión no iniciada o expirada.',
            });
        }

        // 1. Verificar firma criptográfica y expiración del JWT
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // 2. Verificación activa en BD (OWASP: revocación inmediata si se desactiva al usuario)
        const sql = `
        SELECT u.id, u.nombre, u.email, u.activo, r.nombre AS rol
        FROM usuarios u
        INNER JOIN roles r ON u.rol_id = r.id
        WHERE u.id = $1;
        `;
        const result = await query(sql, [decoded.sub]);

        if (result.rowCount === 0 || !result.rows[0].activo) {
            res.clearCookie('access_token');
            return res.status(401).json({
                ok: false,
                mensaje: 'Usuario inactivo o no autorizado.',
            });
        }

        // Inyectar datos actualizados del usuario en la petición
        req.usuario = result.rows[0];
        next();
    } catch (error) {
        res.clearCookie('access_token');
        return res.status(401).json({
            ok: false,
            mensaje: 'Token inválido o expirado. Inicia sesión nuevamente.',
        });
    }
};