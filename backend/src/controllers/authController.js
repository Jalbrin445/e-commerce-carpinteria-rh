import { AuthService } from '../services/authService.js';

export class AuthController {
    static obtenerOpcionesCookie() {
        /*
            Método utilizar para crear o eliminar cookies en el navegador
        */
        const esProduccion = process.env.NODE_ENV === 'production';
        return {
            httpOnly: true,
            secure: esProduccion,
            sameSite: esProduccion ? 'none' : 'strict',
            maxAge: 2 * 60 * 60 * 1000,
            path: '/',
        };
    }

    static async login(req, res, next) {
        /*
            Método utilizado para loguearse en el sistema
        */
        try {
        const { email, password } = req.body;
        const { token, usuario } = await AuthService.autenticarUsuario(email, password);

        res.cookie('access_token', token, AuthController.obtenerOpcionesCookie());

        return res.status(200).json({
            ok: true,
            mensaje: 'Inicio de sesión exitoso.',
            usuario,
        });
        } catch (error) {
        next(error);
        }
    }

    static logout(req, res) {
        /*
            Método utilizado para cerrar sesión en el sitema
        */
        const opciones = AuthController.obtenerOpcionesCookie();
        delete opciones.maxAge;

        res.clearCookie('access_token', opciones);

        return res.status(200).json({
            ok: true,
            mensaje: 'Sesión cerrada correctamente.',
        });
    }

    static async obtenerPerfil(req, res, next) {
        /*
            Método utilizado para obtener el perfil del usuario
        */
        try {
        const perfil = await AuthService.consultarPerfil(req.usuario.id);

        return res.status(200).json({
            ok: true,
            usuario: perfil,
        });
        } catch (error) {
            next(error);
        }
    }
}