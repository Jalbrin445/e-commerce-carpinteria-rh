import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/userModel.js';

export class AuthService {
    static crearErrorHttp(mensaje, statusCode) {
        /*
            Método para la capa de servicio en el módulo de autenticación para crear errores http según sea
            el error que se haya encontrado en la lógica de negocio
        */
        const error = new Error(mensaje);
        error.statusCode = statusCode;
        return error;
    }

    static async autenticarUsuario(email, password) {
        /*
            Método utilizado para autenticar usuario en la capa de servicio según la comprobación
            del email y password enviados desde la capa de controlador
        */
        if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
            // se comprueba que el usuario si haya enviado datos validos en el email
            throw this.crearErrorHttp('Debes proporcionar correo electrónico y contraseña válidos.', 400);
        }

        const emailLimpio = email.trim().toLowerCase(); // Se limpia el email y se busca según el método buscarParaLogin en la capa del modelo de datos
        const usuario = await UserModel.buscarParaLogin(emailLimpio);

        // Mensaje genérico OWASP para evitar enumeración de usuarios
        if (!usuario || !usuario.activo) {
            // Se comprueba de que si exista el usuario o que el usuario este activo
            throw this.crearErrorHttp('Credenciales inválidas.', 401);
        }

        const passwordValida = await bcrypt.compare(password, usuario.password_hash); // se comprueba que la contraseña del usuario sea valida
        if (!passwordValida) {
            // si la contraseña no es valida entonces se envia un código con su respectivo mensaje al método crear error de esta misma clase
            throw this.crearErrorHttp('Credenciales inválidas.', 401);
        }

        const token = jwt.sign(
            // se crea el token para iniciar sesión
            { sub: usuario.id, rol: usuario.rol },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
        );

        return {
            token,
            usuario: {
                id: usuario.id,
                nombre: usuario.nombre,
                email: usuario.email,
                rol: usuario.rol,
            },
        };
    }

    static async consultarPerfil(usuarioId) {
        /*
            Método utilizado para consultar el perfil de un usuario
        */
        const perfil = await UserModel.buscarPorId(usuarioId);
        if (!perfil) {
            throw this.crearErrorHttp('Usuario no encontrado.', 404);
        }
        return perfil;
    }
}