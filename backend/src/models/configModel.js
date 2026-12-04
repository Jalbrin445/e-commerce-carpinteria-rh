import { pool, query } from '../config/db.js';

export class ConfigModel {
    static async obtenerTodas() {
        /*
            Método utilizado para obtener toda la configuración del sitio
        */
        // hacemos la consulta
        const sql = 'SELECT clave, valor, actualizado_en FROM configuracion_sitio;';
        const result = await query(sql);

        // Transformar filas [{clave, valor}] en un objeto plano { clave: valor }
        return result.rows.reduce((acc, fila) => {
            acc[fila.clave] = fila.valor;
            return acc;
        }, {});
    }

    static async actualizarMultiples(entradas, adminId) {
        /*
            Método para actualización multiple del sitio
        */
        const client = await pool.connect(); // creamos un nuevo cliente del pool para hacer una transición
        try {
            // hacemos el intento comenzando la transicción
            await client.query('BEGIN');

            const sql = `
                INSERT INTO configuracion_sitio (clave, valor, actualizado_por, actualizado_en)
                VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
                ON CONFLICT (clave) DO UPDATE
                SET valor = EXCLUDED.valor,
                    actualizado_por = EXCLUDED.actualizado_por,
                    actualizado_en = CURRENT_TIMESTAMP;
            `;

            for (const [clave, valor] of entradas) {
                // recorremos el objeto enviado por el usuario que son las características que se van a cambiar
                await client.query(sql, [clave, valor, adminId]); // vamos haciendo la inserción en la base de datos
            }

            await client.query('COMMIT'); // acabamos la transcision
        } catch (error) {
            // si la transicion sale mala entonces se manda un rollback con el fin de que todo lo que se había echo hasta ese momento del error se devuelva y no se efectuen los cambios
            await client.query('ROLLBACK');
            throw error;
        } finally {
            // se cierra si o si la transicion
            client.release();
        }
    }
}