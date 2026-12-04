import { CategoryModel } from '../models/categoryModel.js';

export class CategoryService {
    static crearErrorHttp(mensaje, statusCode) {
        /*
            Método utilizaddo para crear el error HTTP o mensaje HTTP con su respectivo
            código en la capa de servicio del modulo de categoría
        */
        const error = new Error(mensaje); // Aqui creamos el mensaje
        error.statusCode = statusCode; // asignamos el código de estado del error
        return error; // retornamos el error
    }

    static generarSlug(texto) {
        /*
            Método utilizado para generar el slug en la capa de servicio del módulo de categoría
        */
        // Aqui lo que hacemos es formatear el slug proveniente del cliente según las reglas del modelo de datos y de negocio
        return texto
        .toString()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Elimina tildes
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
    }

    static async listarCategorias() {
        /*
            Método utilizado para listar todas las categorías en la capa de servicio.
        */
        return await CategoryModel.obtenerTodas(); // Aqui hacemos la petición de todas las categorías
    }

    static async crearCategoria({ nombre, descripcion }) {
        /*
            Método utilizado para crear una categoría en la capa de servicio
        */
        
        if (!nombre || typeof nombre !== 'string' || nombre.trim().length < 3) {
            // Comprobamos que si se haya enviado un nombre, que el nombre sea un string y tenga una longitud mayor o igual a 3 caracteres
            throw this.crearErrorHttp('El nombre de la categoría es obligatorio (mínimo 3 caracteres).', 400); // Lanzamos el error para crear el error con el método de la clase
        }

        const nombreLimpio = nombre.trim(); // obtenemos el nombre limpio
        const slug = this.generarSlug(nombreLimpio); // generamos el slug

        const existente = await CategoryModel.buscarPorSlug(slug); // buscamos si el slug ya existe
        if (existente) {
            // comprobamos si existe el slug, y en tal caso lanzamos un error
            throw this.crearErrorHttp('Ya existe una categoría con un nombre o slug similar.', 409);
        }

        return await CategoryModel.crear({
            // Aqui creamos la categoría según los datos obtenidos y formateados anteriormente
            nombre: nombreLimpio,
            slug,
            descripcion: typeof descripcion === 'string' ? descripcion.trim() : null,
        });
    }

    static async actualizarCategoria(id, { nombre, descripcion }) {
        /*
            Método utilizado para actualizar una categoría en la capa de servicio
        */
        const categoriaId = Number(id); // Convertimos el id a un tipo de dato numerico
        if (!Number.isInteger(categoriaId) || categoriaId <= 0) {
            // comprobamos que el id de la categoría sea un entero y que no sea menor o igual a 0
            throw this.crearErrorHttp('ID de categoría inválido.', 400); // si lo es, entonces se lanza un nuevo error
        }

        const actual = await CategoryModel.buscarPorId(categoriaId); // buscamos la categoría en el modelo de datos
        if (!actual) {
            // Comprobamos que la categoría si exista o haya sido creada y si no es así, lanzamos un código 404 con un mensaje de error
            throw this.crearErrorHttp('Categoría no encontrada.', 404);
        }

        if (!nombre || typeof nombre !== 'string' || nombre.trim().length < 3) {
            // comprobamos que el nombre de la categoría y el tipo de datos de la categoría al igual que el tamaño sea correcto y si no es así, lanzamos un errro 400
            throw this.crearErrorHttp('El nombre de la categoría es obligatorio (mínimo 3 caracteres).', 400);
        }

        const nombreLimpio = nombre.trim(); // limpiamos el nombre de la categoría
        const slug = this.generarSlug(nombreLimpio); // generamos el slug

        const duplicada = await CategoryModel.buscarPorSlug(slug, categoriaId); // buscamos el slug según el id de la categoría
        if (duplicada) {
            // si ya existe una categoría con ese slug, entonces lanza un error 409 con su respecitvo mensaje de error
            throw this.crearErrorHttp('Ya existe otra categoría con ese nombre.', 409);
        }

        return await CategoryModel.actualizar(categoriaId, {
            // actualizmamos la categoría utilizando el método actualizar del modelo de datos
            nombre: nombreLimpio,
            slug,
            descripcion: typeof descripcion === 'string' ? descripcion.trim() : null,
        });
    }

    static async eliminarCategoria(id) {
        /*
            Método utilizado para eliminar una categoría en la capa de servicio del módulo de categoría
        */
        const categoriaId = Number(id); // convertimos explicitamente el id a un tipo de dato numerico
        if (!Number.isInteger(categoriaId) || categoriaId <= 0) {
            // comprobamos que el id sea un entero y que no tenga un valor menor o iguual a 0
            throw this.crearErrorHttp('ID de categoría inválido.', 400); // si es así lanzo un error con código 400 con su respectivo mensjae
        }

        const actual = await CategoryModel.buscarPorId(categoriaId); // buscamos la categoría por su id
        if (!actual) {
            // si la categoría ya ha sido eliminada o no se ha creado lanzamos un error 404 con su respectivo mensaje
            throw this.crearErrorHttp('Categoría no encontrada.', 404);
        }

        // solicitamos la cantidad de productos que hay en esa categoría
        const productosAsociados = await CategoryModel.contarProductosAsociados(categoriaId);
        if (productosAsociados > 0) {
            // si hay productos, así sea uno, entonces creamos un error, teneindo en cuenta la cantidad de productos y un código 409
            throw this.crearErrorHttp(
                `No se puede eliminar la categoría porque tiene ${productosAsociados} producto(s) asociado(s).`,
                409
            );
        }

        await CategoryModel.eliminar(categoriaId); // luego, simplemente utilizamos el método elimnar de la capa de modelo del modulod de categoría
    }
}