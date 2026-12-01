import rateLimit from 'express-rate-limit';

// Control de Acceso Basado en Roles (OWASP A01)
export const checkRole = (rolesPermitidos = []) => {
    return (req, res, next) => {
        if (!req.usuario || !req.usuario.rol) {
            return res.status(401).json({
                ok: false,
                mensaje: 'No autenticado.',
            });
        }

        if (!rolesPermitidos.includes(req.usuario.rol)) {
            return res.status(403).json({
                ok: false,
                mensaje: 'No tienes permisos suficientes para realizar esta acción.',
            });
        }

        next();
    };
};

// Limitador estricto para el endpoint de Login (OWASP A07 - Fuerza bruta)
export const loginRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // Ventana de 15 minutos
    max: 5, // Máximo 5 intentos fallidos por IP
    skipSuccessfulRequests: true, // No penaliza inicios de sesión exitosos
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        ok: false,
        mensaje: 'Demasiados intentos fallidos de inicio de sesión. Bloqueado temporalmente por 15 minutos.',
    },
});