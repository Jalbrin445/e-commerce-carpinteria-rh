# Especificación de Casos de Uso (Fase 2 – Análisis y Diseño)
**Proyecto:** Catálogo Web / E-commerce sin Pasarela de Pagos – Carpintería RH y Ferretería  
**Versión:** 1.0  
**Fecha:** Noviembre 2026  

---

## 1. Actores del Sistema
* **Visitante (Cliente):** Actor primario anónimo (sin registro ni autenticación) que consulta el catálogo público.
* **Editor:** Actor primario autenticado encargado de alimentar y actualizar productos y fotografías.
* **Administrador:** Actor primario autenticado que hereda todos los permisos del **Editor** (generalización UML) y posee privilegios exclusivos sobre eliminación de registros, usuarios y configuración global.
* **API de WhatsApp (Sistema Externo):** Actor secundario que recibe las solicitudes de cotización prellenadas desde el cliente web.

---

## 2. Subsistema Público (Acceso Anónimo)

### CU-01: Consultar Pasarela de Novedades
* **Actor Principal:** Visitante
* **Precondición:** El sistema cuenta con al menos un producto activo marcado como novedad (`es_nuevo = true`).
* **Flujo Normal:**
  1. El Visitante accede a la página principal (`/`).
  2. El sistema consulta los productos destacados/nuevos y despliega el carrusel interactivo.
  3. El Visitante desliza las diapositivas o selecciona un producto destacado.
  4. El sistema redirige a la vista detallada del producto seleccionado (**CU-03**).
* **Flujo Alterno:** Si no hay productos marcados como nuevos, el sistema muestra los últimos productos activos registrados.

### CU-02: Explorar y Filtrar Catálogo
* **Actor Principal:** Visitante
* **Precondición:** Existen productos activos en el catálogo.
* **Flujo Normal:**
  1. El Visitante ingresa a la sección de catálogo (`/catalogo`).
  2. El sistema muestra la cuadrícula de productos activos con su fotografía principal, nombre, referencia y categoría.
  3. El Visitante selecciona una categoría (Tableros RH, Muebles, Herrajes, Ferretería) o escribe un término en el buscador.
  4. El sistema filtra y actualiza los resultados dinámicamente.
* **Flujo Alterno:** Si ningún producto coincide con los criterios, el sistema muestra un mensaje informativo y un botón para limpiar filtros.

### CU-03: Visualizar Detalle y Galería de Producto
* **Actor Principal:** Visitante
* **Precondición:** El producto seleccionado existe y tiene estado `activo = true`.
* **Flujo Normal:**
  1. El Visitante selecciona una tarjeta de producto.
  2. El sistema carga la ficha técnica completa (nombre, referencia, descripción, especificaciones JSONB) y su pasarela de imágenes.
  3. El Visitante alterna entre las miniaturas para inspeccionar vetas, texturas o acabados en la vista principal.
* **Flujo Alterno:** Si el producto no existe o fue desactivado, el sistema redirige a una página `404` con enlace de retorno al catálogo.

### CU-04: Solicitar Cotización vía WhatsApp
* **Actor Principal:** Visitante | **Actor Secundario:** API de WhatsApp
* **Precondición:** El sistema tiene configurado un número de teléfono oficial válido.
* **Flujo Normal:**
  1. Desde la ficha de un producto (**CU-03**), el Visitante pulsa el botón **"Cotizar por WhatsApp"**.
  2. El sistema construye la URL `https://api.whatsapp.com/send` concatenando el teléfono corporativo y el mensaje codificado con nombre y referencia del ítem.
  3. El navegador abre la aplicación o pestaña de WhatsApp con el mensaje listo para enviar.
* **Flujo Alterno:** Si el Visitante pulsa el botón flotante general desde cualquier vista, el sistema abre el chat con un saludo genérico de atención comercial.

---

## 3. Subsistema Administrativo (Acceso Autenticado)

### CU-05: Iniciar Sesión en Panel Privado
* **Actores Principales:** Editor, Administrador
* **Precondición:** El usuario posee una cuenta interna creada por un Administrador y tiene `activo = true`.
* **Flujo Normal:**
  1. El usuario accede directamente a la URL privada `/admin/login`.
  2. Ingresa correo electrónico y contraseña.
  3. El sistema verifica el límite de intentos (Rate Limit), valida el hash `bcrypt` de la contraseña y comprueba el estado activo.
  4. El sistema genera un token JWT firmado con el `id` y `rol` del usuario y redirige al panel administrativo (`/admin/dashboard`).
* **Flujos Alternos:**
  * *4a. Credenciales inválidas o usuario inactivo:* El sistema responde `401 Unauthorized` con mensaje genérico sin revelar si falló el correo o la clave.
  * *4b. Exceso de intentos (más de 5 fallos):* El sistema bloquea temporalmente las peticiones (`429 Too Many Requests`).

### CU-06: Gestionar Productos y Pasarela de Fotos
* **Actores Principales:** Editor, Administrador
* **Relaciones:** `<<include>>` **CU-05 (Iniciar Sesión)** | `<<extend>>` **CU-06.1 (Subir y Ordenar Imágenes)**
* **Precondición:** Sesión JWT válida con rol `editor` o `admin`.
* **Flujo Normal (Crear / Editar):**
  1. El usuario accede a la gestión de productos y selecciona **"Nuevo Producto"** o **"Editar"**.
  2. Diligencia referencia única, nombre, categoría, descripción, especificaciones técnicas y estado (`es_nuevo`, `activo`).
  3. Ejecuta la extensión **CU-06.1**: adjunta una o varias fotografías (`JPG`, `PNG`, `WEBP` <= 5MB) y marca cuál es la imagen principal.
  4. El sistema valida los archivos, los sube al almacenamiento externo y guarda producto e imágenes dentro de una transacción SQL.
* **Flujo Alterno (Eliminar):** Si el usuario tiene rol `admin`, puede eliminar definitivamente un producto (`DELETE`). Si un `editor` intenta ejecutar esa acción, el backend la rechaza (`403 Forbidden`).

### CU-07: Gestionar Categorías
* **Actores Principales:** Editor, Administrador
* **Relaciones:** `<<include>>` **CU-05 (Iniciar Sesión)**
* **Flujo Normal:** Permite crear y editar las categorías del catálogo (generando su `slug` amigable). La eliminación está restringida exclusivamente al rol `admin` y bloqueada si existen productos asociados.

### CU-08: Gestionar Usuarios Internos y Roles
* **Actor Principal:** Administrador (Exclusivo)
* **Relaciones:** `<<include>>` **CU-05 (Iniciar Sesión)**
* **Flujo Normal:**
  1. El Administrador accede al módulo de usuarios (`/admin/usuarios`).
  2. Crea una nueva cuenta interna ingresando nombre, correo, contraseña temporal y rol (`admin` o `editor`).
  3. El sistema cifra la contraseña y almacena el registro.
  4. También permite cambiar roles, restablecer contraseñas o revocar acceso cambiando `activo = false`.

### CU-09: Configurar Número Oficial de WhatsApp
* **Actor Principal:** Administrador (Exclusivo)
* **Relaciones:** `<<include>>` **CU-05 (Iniciar Sesión)**
* **Flujo Normal:** El Administrador actualiza el número de teléfono corporativo (con código de país) en el módulo de configuración y el sistema actualiza la tabla `configuracion_sitio`.

### CU-10: Consultar Información Institucional, Servicios y Proyectos
* **Actor Principal:** Visitante | **Actor Secundario:** API de WhatsApp (Opcional en cotización de servicios/proyectos)
* **Precondición:** El portal público se encuentra disponible en línea.
* **Flujo Normal:**
  1. Desde la página principal (`/`) o el menú de navegación global, el Visitante selecciona una de las vistas corporativas: *Quiénes Somos* (`/nosotros`), *Servicios* (`/servicios`), *Proyectos Realizados* (`/proyectos`) o *Contacto* (`/contacto`).
  2. El sistema renderiza la información institucional correspondiente, galerías de trabajos terminados, portafolio de servicios de carpintería/corte o datos de ubicación física (el sistema renderiza el mapa interactivo de ubicación del taller/punto de venta permitiendo al Visitante abrir las indicaciones de ruta en Google Maps) y horarios.
  3. Opcionalmente, el Visitante pulsa el botón de contacto por WhatsApp asociado a un servicio o proyecto de referencia para iniciar una consulta comercial (**CU-04**).
* **Flujo Alterno:** Si el Visitante accede desde un enlace directo de la página de inicio (ej. "Ver todos los proyectos" o "Conocer nuestros servicios"), el sistema navega directamente a la sección correspondiente.