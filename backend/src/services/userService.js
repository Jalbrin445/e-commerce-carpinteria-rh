import bcrypt from 'bcrypt';
import { UserModel } from '../models/userModel.js';

export class UserService {
    static crearErrorHttp(mensaje, statusCode) {
        /* 
            Método para crear un mensaje de error con su mensaje y su código HTTP
        
        */
        const error = new Error(mensaje);
        error.statusCode = statusCode;
        return error;
    }

    static validarPasswordFuerte(password) {
        /*
            Método para validar la contraseña ingresada por el usuario teniendo en cuenta el OWASP
        */
        const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{10,}$/;
        return regex.test(password);
    }

    static async listarUsuarios() {
        /*
            Método de la capa de servicio del modulo de usuarios para obtener todos los usuarios del sistema
        */
        return await UserModel.obtenerTodos();
    }

    static async crearUsuario({ nombre, email, password, rol }) {
        /*
            Método de la capa de servicio del modulo de usuario para crear un usuario en el sistema
        */
        if (!nombre || typeof nombre !== 'string' || nombre.trim().length < 3) {
            // Validación de que el nombre de usuario si este correcto, que sí se haya enviado, sea un string y tenga un tamaño superior o igual a 3 caracteres
            throw this.crearErrorHttp('El nombre es obligatorio (mínimo 3 caracteres).', 400);
        }

        if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            // Validación del email del usuario, primero que si se haya enviado, sí sea un string y cumpla con los requisitos del sistema
            throw this.crearErrorHttp('El correo electrónico no tiene un formato válido.', 400);
        }

        if (!password || typeof password !== 'string' || !this.validarPasswordFuerte(password)) {
            // validación de la contraseña, primero que si se haya enviado, que sea un string y que pasa el OWASP
            throw this.crearErrorHttp(
                'La contraseña debe tener mínimo 10 caracteres, incluir mayúscula, minúscula, número y símbolo.',
                400
            );
        }

        const rolNombre = (rol || 'editor').trim().toLowerCase(); // se toma el rol enviado por el usuario y se formatea
        const rolEncontrado = await UserModel.obtenerRolPorNombre(rolNombre); // se consulta el rol en la base de datos para ver si es correcto
        if (!rolEncontrado) {
            throw this.crearErrorHttp('El rol especificado no es válido (usa "admin" o "editor").', 400);
        }

        const emailLimpio = email.trim().toLowerCase(); // se limpia o formatea el email
        const duplicado = await UserModel.buscarPorEmail(emailLimpio); // se consulta si el email ingresado no lo tiene otra persona
        if (duplicado) {
            throw this.crearErrorHttp('Ya existe un usuario registrado con ese correo electrónico.', 409);
        }

        const passwordHash = await bcrypt.hash(password, 12); // se hashea con bcrypt

        const nuevoUsuario = await UserModel.crear({
            // se crea el nuevo usuario teniendo en cuenta el objeto que recibe el modelo por medio del método crear
            nombre: nombre.trim(),
            email: emailLimpio,
            passwordHash,
            rolId: rolEncontrado.id,
        });

        return {
            // se retorna el neuvo usuario con el nombre del rol encontrado
            ...nuevoUsuario,
            rol: rolEncontrado.nombre,
        };
    }

    static async actualizarUsuario(idObjetivo, { rol, activo }, adminSolicitanteId) {
        /*
            Método en la capa de servicio del modulo de usuario para actualizar un usuario ya existente
        */
        const usuarioId = Number(idObjetivo); // se formatea el id enviado u objetivo a un tipo de dato numerico
        if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
            // se comprueba que el id sea un entero y que no sea igual o menor a 0
            throw this.crearErrorHttp('ID de usuario inválido.', 400);
        }

        const actual = await UserModel.buscarPorId(usuarioId); // se busca o solicita el usuario al modelo de datos
        if (!actual) {
            // se comprueba que el usuario exista en la base de datos
            throw this.crearErrorHttp('Usuario no encontrado.', 404);
        }

        const nuevoRolNombre = rol ? String(rol).trim().toLowerCase() : actual.rol; // se asigna un nuevo rol o si no se envia entonces queda con el rol actual
        const rolEncontrado = await UserModel.obtenerRolPorNombre(nuevoRolNombre); // se busca el nuevo rol para comprobar que sea valido
        if (!rolEncontrado) {
            throw this.crearErrorHttp('Rol inválido (usa "admin" o "editor").', 400);
        }

        const nuevoEstado = typeof activo === 'boolean' ? activo : actual.activo; // se comprueba que el tipo de dato enviado en el campo de activar sea boleano y si es así se asgina el nuevo estado, pero si no es así entonces se asigna el estado actual que tiene el usuario

        // Protección: un admin no puede bloquearse a sí mismo ni degradar su propio rol
        if (usuarioId === adminSolicitanteId && (!nuevoEstado || nuevoRolNombre !== 'admin')) {
            throw this.crearErrorHttp(
                'No puedes desactivar tu propia cuenta ni quitarte el rol de administrador.',
                409
            );
        }

        // Protección: garantizar que siempre exista al menos 1 admin activo
        if (actual.rol === 'admin' && actual.activo && (!nuevoEstado || nuevoRolNombre !== 'admin')) {
            const totalAdmins = await UserModel.contarAdminsActivos();
            if (totalAdmins <= 1) {
                throw this.crearErrorHttp('Debe existir al menos un administrador activo en el sistema.', 409);
            }
        }

        // aqui se hace la petición para actualizar el rol y estado
        const actualizado = await UserModel.actualizarRolYEstado(usuarioId, {
            rolId: rolEncontrado.id,
            activo: nuevoEstado,
        });

        return {
            // se devuelve lo actualizado
            ...actualizado,
            rol: rolEncontrado.nombre,
        };
    }
}