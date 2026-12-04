import { query } from '../config/db.js';

export class CategoryModel {
    static async obtenerTodas() {
        /*
            Método utilizado para obtener todas las categorías disponibles en el sistema
        */
        const sql = `
            SELECT 
                c.id, 
                c.nombre, 
                c.slug, 
                c.descripcion,
                COUNT(p.id) FILTER (WHERE p.activo = TRUE)::int AS total_productos
            FROM categorias c
            LEFT JOIN productos p ON p.categoria_id = c.id
            GROUP BY c.id
            ORDER BY c.id ASC;
        `;
        const result = await query(sql);
        return result.rows;
    }

    static async buscarPorId(id) {
        /*
            Método utilizado para seleccionar una categoría por su id
        */
        const sql = 'SELECT id, nombre, slug, descripcion FROM categorias WHERE id = $1;';
        const result = await query(sql, [id]);
        return result.rows[0] || null;
    }

    static async buscarPorSlug(slug, excluirId = null) {
        /*
        Método utilizado para buscar una categoría por su slug.
        */
        const sql = excluirId
        ? 'SELECT id FROM categorias WHERE slug = $1 AND id <> $2;'
        : 'SELECT id FROM categorias WHERE slug = $1;';
        const params = excluirId ? [slug, excluirId] : [slug];
        const result = await query(sql, params);
        return result.rows[0] || null;
    }

    static async crear({ nombre, slug, descripcion }) {
        /*
            Método utilizado para crear una categoría nueva en la capa de modelo de datos
        */
        const sql = `
            INSERT INTO categorias (nombre, slug, descripcion)
            VALUES ($1, $2, $3)
            RETURNING id, nombre, slug, descripcion;
        `;
        const result = await query(sql, [nombre, slug, descripcion || null]);
        return result.rows[0];
    }

    static async actualizar(id, { nombre, slug, descripcion }) {
        /*
            Método utilizado para actualizar algún campo de la categoría en la capa de modelo de datos
        */
        const sql = `
            UPDATE categorias
            SET nombre = $1, slug = $2, descripcion = $3
            WHERE id = $4
            RETURNING id, nombre, slug, descripcion;
        `;
        const result = await query(sql, [nombre, slug, descripcion || null, id]);
        return result.rows[0];
    }

    static async contarProductosAsociados(id) {
        /*
            Método utilizado para contar la cantidad de productos asociados a una categoría
        */
        const sql = 'SELECT COUNT(*)::int AS total FROM productos WHERE categoria_id = $1;';
        const result = await query(sql, [id]);
        return result.rows[0].total;
    }

    static async eliminar(id) {
        /*
            Método utilizado para eliminar una categoría en la capa de modelos de datos
        */
        const sql = 'DELETE FROM categorias WHERE id = $1 RETURNING id;';
        const result = await query(sql, [id]);
        return result.rows[0];
    }
}