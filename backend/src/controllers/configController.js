import { ConfigService } from '../services/configService.js';

export class ConfigController {
    static async obtener(req, res, next) {
        /*
            Metodo utilizado para obtener la configuración del sistema
        */
        try {
            // intentamos obtener la configuración del sistema obteniendo la configuración del sistema utilizando el metodo obtenerConfiguracion de la capa servicio del modulo configuracion
            const configuracion = await ConfigService.obtenerConfiguracion();
            // si la consulta es exitosa, entonces devolvemos un 200 Ok, con su respectivo json
            return res.status(200).json({ ok: true, configuracion });
        } catch (error) {
            // si no sale exitosa devolvemos el error
            next(error);
        }
    }

    static async actualizar(req, res, next) {
        /*
            Método utilizado para actualizar la configuración del sistema en la capa controlador del modulo de configuracion
        */
        try {
            // Intentamos hacer la petición al servicio especifico a través del método actualizar configuracion, le enviamos el body y el id del usuario administrador o autenticado
            const configuracion = await ConfigService.actualizarConfiguracion(req.body, req.usuario.id);
            return res.status(200).json({
                // si es exitoso la consulta entonces enviamos un código 200 con un mensaje de exito
                ok: true,
                mensaje: 'Configuración del sitio actualizada correctamente.',
                configuracion,
            });
        } catch (error) {
            // si no es correcta la consulta entonces enviamos un error
            next(error);
        }
    }
}