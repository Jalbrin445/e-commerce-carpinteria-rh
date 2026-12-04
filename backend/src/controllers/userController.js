import { UserService } from '../services/userService.js';

export class UserController {
    static async listar(req, res, next) {
        /*
            Metodo utilizado para listar los usuarios del sistema en la capa de controlador del modulo de usuarios
        */
        try {
            // se intenta hacer la petición al metodo listarUsuarios de la capa de servicio
            const usuarios = await UserService.listarUsuarios();
            // se retorna el codigo de exito con su json
            return res.status(200).json({ ok: true, usuarios });
        } catch (error) {
            // se retorna un mensaje de error
            next(error);
        }
    }

    static async crear(req, res, next) {
        /*
            Método crear un nuevo usuario en la capa de controlador del modulo de usuario
        */
        try {
            const usuario = await UserService.crearUsuario(req.body);
            return res.status(201).json({
                ok: true,
                mensaje: 'Usuario creado correctamente.',
                usuario,
            });
        } catch (error) {
            next(error);
        }
    }

    static async actualizar(req, res, next) {
        /*
            Metodo utilizado para actualizar un usuario en la capa de controlador
        */
        try {
            const usuario = await UserService.actualizarUsuario(
                req.params.id,
                req.body,
                req.usuario.id
            );
            return res.status(200).json({
                ok: true,
                mensaje: 'Usuario actualizado correctamente.',
                usuario,
            });
        } catch (error) {
            next(error);
        }
    }
}