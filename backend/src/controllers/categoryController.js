import { CategoryService } from '../services/categoryService.js';

export class CategoryController {
    static async listar(req, res, next) {
        /*
            Método utilizado para listar las categorías en la capa de controlador
        */
        try {
            // Primero intentamos hacer la consulta a través del método listarCategoria de la clase en la capa de servicio del modulod e categoria
            const categorias = await CategoryService.listarCategorias();
            // si es exitoso, entonces lanzamos el codigo 200 con el json correspodiente
            return res.status(200).json({ ok: true, categorias });
        } catch (error) {
            // si la consula no tiene exito entonces se la pasamos al siguiente método
            next(error);
        }
    }

    static async crear(req, res, next) {
        /*
            Metodo utilizado para crear una nueva categoría en la capa de controlador del modulo de categoría
        */
        try {
            // Primero intentamos hacer la consulta a través del método crearCategoria de la clase en la capa de servicio del modulod e categoria
            const categoria = await CategoryService.crearCategoria(req.body);
            // si es exitoso, entonces lanzamos el codigo 201 con el json correspodiente
            return res.status(201).json({
                ok: true,
                mensaje: 'Categoría creada correctamente.',
                categoria,
            });
        } catch (error) {
            // si la consula no tiene exito entonces se la pasamos al siguiente método
            next(error);
        }
    }

    static async actualizar(req, res, next) {
        /*
            Metodo utilizado para actualizar una categoría en la capa de controlador del modulo de categorías
        */
        try {
            // Primero intentamos hacer la consulta a través del método actualizarCategoria de la clase en la capa de servicio del modulod e categoria
            const categoria = await CategoryService.actualizarCategoria(req.params.id, req.body);
            // si es exitoso, entonces lanzamos el codigo 200 con el json correspodiente
            return res.status(200).json({
                ok: true,
                mensaje: 'Categoría actualizada correctamente.',
                categoria,
            });
        } catch (error) {
            // si la consula no tiene exito entonces se la pasamos al siguiente método
            next(error);
        }
    }

    static async eliminar(req, res, next) {
        /*
            Metodo para eliminar una categoría en la capa de controlador del modulo de categoría
        */
        try {
            // Primero intentamos hacer la consulta a través del método eliminarCategoria de la clase en la capa de servicio del modulod e categoria
            await CategoryService.eliminarCategoria(req.params.id);
            // si es exitoso, entonces lanzamos el codigo 200 con el json correspodiente
            return res.status(200).json({
                ok: true,
                mensaje: 'Categoría eliminada correctamente.',
            });
        } catch (error) {
            // si la consula no tiene exito entonces se la pasamos al siguiente método
            next(error);
        }
    }
}