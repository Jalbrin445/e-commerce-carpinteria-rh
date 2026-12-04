import { ConfigModel } from '../models/configModel.js';

const CLAVES_PERMITIDAS = [
    // construimos un array para las claves que se van a recibir
    'whatsapp_telefono',
    'direccion_taller',
    'horario_atencion',
    'maps_embed_url',
];

export class ConfigService {
    static crearErrorHttp(mensaje, statusCode) {
        /*
            Mpetodo utilizado para crear el mensaje de error con su respectivo código
        */
        const error = new Error(mensaje); // se crear el mensaje de error
        error.statusCode = statusCode; // se inserta el código de error
        return error; // se retorna el objeto errror
    }

    static async obtenerConfiguracion() {
        /*
            Metodo utilizado para obtener la configuración de la aplicación
        */
        return await ConfigModel.obtenerTodas();  // hacemos la consulta para obtener toda la información
    }

    static async actualizarConfiguracion(datos, adminId) {
        /*
            Método utilizado para actualizar la configuración en la capa de servicio del modulo de configuración
        */
        if (!datos || typeof datos !== 'object') {
            // comprobamos que si se hayan enviado los daots y si el tipo de dato de esa información sea un objeto
            throw this.crearErrorHttp('Cuerpo de configuración inválido.', 400); // lanzamos el error si no pasa lo anterior, con código 400 y su respectivo mensaje
        }

        const entradasValidas = []; // creamos un array para las entradas validas

        for (const clave of CLAVES_PERMITIDAS) {
            // recorremos las claves permitidas
            // comprobamos que la clave si haya sido enviada
            if (datos[clave] !== undefined) {
                // si la enviaron, entonces la formateamos con .trim() y string transformamos la clave
                const valor = String(datos[clave]).trim();

                if (!valor) {
                    // comprobamos que si exista
                    throw this.crearErrorHttp(`El campo "${clave}" no puede quedar vacío.`, 400); // lanzamos error con código 400 y su respecitvo mensaje si no existe se paso valor
                }

                // Validación específica OWASP por tipo de campo
                if (clave === 'whatsapp_telefono' && !/^\d{10,15}$/.test(valor)) {
                throw this.crearErrorHttp(
                    'El número de WhatsApp debe contener solo dígitos con código de país (ej. 573001234567).',
                    400
                );
                }

                if (
                    // comprobamos que exista la clave maps_embed_url y si comienza su valor con la url de la API de Google para insertar el mapa
                    clave === 'maps_embed_url' &&
                    !valor.startsWith('https://www.google.com/maps/embed')
                ) {
                    // si aunque exista la clave, pero no comienza entonces lanzamos un error con código 400 y un mensaje
                    throw this.crearErrorHttp(
                        'La URL del mapa debe iniciar exactamente con https://www.google.com/maps/embed',
                        400
                    );
                }

                entradasValidas.push([clave, valor]); // hacemos el push al array de entradas  validas
            }
        }

        if (entradasValidas.length === 0) {
            // comprobamos que el tamaño de las entradas no sea igual a 0, ya que si lo es, lanzamos un error con código 400 con su respectivo mensaje
            throw this.crearErrorHttp('No se enviaron parámetros válidos para actualizar.', 400);
        }

        await ConfigModel.actualizarMultiples(entradasValidas, adminId); // hacemos la actualización múltiple con el id del admin
        return await ConfigModel.obtenerTodas(); // retornamos también toda la informacipon luego de la actualización
    }
}