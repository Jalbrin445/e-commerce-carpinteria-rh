# Backlog de Historias de Usuario (Fase 1 – Elicitación)
**Proyecto:** Catálogo Web / E-commerce sin Pasarela de Pagos – Carpintería RH y Ferretería  
**Versión:** 1.0  
**Fecha:** Noviembre 2026  
**Autor:** Juan Albrin Meza Guzmán  

---

## Convención de Roles
* **Visitante (Cliente):** Usuario anónimo (sin registro ni inicio de sesión).
* **Editor:** Personal interno autenticado con permisos de gestión de catálogo e imágenes.
* **Administrador:** Personal interno autenticado con control total del sistema, usuarios y configuración.

---

## Módulo 1: Escaparate Público y Conversión (Acceso Anónimo)

### HU-01: Pasarela de Novedades y Productos Destacados
* **Como:** Visitante / Cliente
* **Quiero:** Ver una pasarela de fotos interactiva (carrusel) en la página principal con los productos nuevos y promociones de carpintería RH y ferretería
* **Para:** Conocer rápidamente los últimos ingresos y acabados disponibles sin navegar por todo el catálogo.
* **Prioridad:** Alta | **Requisito asociado:** RF-01
* **Criterios de Aceptación:**
  1. El carrusel muestra únicamente productos activos marcados como destacados o nuevos (`es_nuevo = true`).
  2. Permite navegación manual (flechas / indicadores) y desplazamiento táctil en dispositivos móviles.
  3. Al hacer clic sobre una diapositiva, redirige directamente a la ficha detallada de ese producto.

---

### HU-02: Exploración y Filtrado del Catálogo
* **Como:** Visitante / Cliente
* **Quiero:** Filtrar los productos por categoría (Tableros RH, Muebles a Medida, Herrajes, Ferretería) y buscar por nombre o código de referencia
* **Para:** Encontrar de forma ágil el material o herramienta específica que necesito.
* **Prioridad:** Alta | **Requisito asociado:** RF-02
* **Criterios de Aceptación:**
  1. Los filtros por categoría actualizan la cuadrícula de productos sin recargar la página.
  2. La barra de búsqueda permite coincidencias parciales por nombre o referencia exacta (ej. `RH-ROB-18`).
  3. Si no existen resultados para el filtro aplicado, se muestra un mensaje claro con opción para restablecer la búsqueda.

---

### HU-03: Visualización de Ficha Técnica y Galería de Producto
* **Como:** Visitante / Cliente
* **Quiero:** Ingresar al detalle de un producto y recorrer su galería de fotografías junto con sus especificaciones técnicas
* **Para:** Evaluar vetas, texturas, dimensiones, espesores y acabados antes de solicitar una cotización.
* **Prioridad:** Alta | **Requisito asociado:** RF-03
* **Criterios de Aceptación:**
  1. La vista muestra una imagen principal ampliada y miniaturas clicables para alternar entre las fotos del producto.
  2. Despliega nombre, referencia, categoría, descripción detallada y tabla de especificaciones técnicas (ej. espesor, medidas, material).
  3. Las imágenes cargan optimizadas para evitar lentitud en conexiones móviles.

---

### HU-04: Solicitud de Cotización vía WhatsApp
* **Como:** Visitante / Cliente
* **Quiero:** Hacer clic en un botón de contacto por WhatsApp desde la ficha de un producto (o desde el botón flotante general)
* **Para:** Iniciar una conversación directa con la empresa con los datos del producto ya redactados.
* **Prioridad:** Alta | **Requisito asociado:** RF-04, RF-09
* **Criterios de Aceptación:**
  1. El enlace apunta a `https://api.whatsapp.com/send` utilizando el número oficial almacenado en la configuración del sistema.
  2. El mensaje se codifica correctamente en URL (`encodeURIComponent`) incluyendo automáticamente el nombre y la referencia del producto seleccionado.
  3. El enlace se abre en una nueva pestaña (escritorio) o directamente en la aplicación móvil de WhatsApp.

---

## Módulo 2: Seguridad y Control de Acceso (Solo Personal Interno)

### HU-05: Inicio de Sesión Privado para Personal Interno
* **Como:** Administrador o Editor
* **Quiero:** Autenticarme mediante correo electrónico y contraseña en una ruta privada (`/admin/login`)
* **Para:** Acceder al panel de gestión de inventario de forma segura sin exponer el sistema a usuarios externos.
* **Prioridad:** Alta | **Requisito asociado:** RF-05, RNF-01, RNF-02
* **Criterios de Aceptación:**
  1. No existe formulario de registro público ni enlaces visibles hacia el login en la interfaz de clientes.
  2. El sistema valida credenciales contra contraseñas cifradas (`bcrypt`) y emite un token JWT con tiempo de expiración.
  3. Tras 5 intentos fallidos consecutivos desde una misma IP, el endpoint bloquea temporalmente nuevas peticiones (Rate Limiting).
  4. Un usuario con estado `activo = false` no puede iniciar sesión aunque ingrese su contraseña correcta.

---

## Módulo 3: Gestión de Catálogo y Administración (RBAC)

### HU-06: Creación y Edición de Productos con Pasarela de Fotos
* **Como:** Administrador o Editor
* **Quiero:** Registrar nuevos productos y editar los existentes cargando múltiples fotografías
* **Para:** Mantener actualizado el catálogo público con fotos nítidas de los materiales y herramientas.
* **Prioridad:** Alta | **Requisito asociado:** RF-06, RNF-03
* **Criterios de Aceptación:**
  1. Permite ingresar referencia única, nombre, categoría, descripción, especificaciones técnicas y marcar si es "Nuevo" o "Activo".
  2. Permite subir múltiples imágenes validando formato (`JPG`, `PNG`, `WEBP`) y tamaño máximo (5 MB por archivo).
  3. Permite definir cuál fotografía será la imagen principal (portada en tarjetas) y el orden de aparición en la pasarela.
  4. Un producto no puede publicarse como activo si no tiene al menos una fotografía asociada.

---

### HU-07: Eliminación Controlada de Productos y Gestión de Categorías
* **Como:** Administrador
* **Quiero:** Eliminar productos obsoletos y administrar las categorías del catálogo
* **Para:** Mantener la integridad y organización del inventario de la empresa.
* **Prioridad:** Media | **Requisito asociado:** RF-06, RF-07
* **Criterios de Aceptación:**
  1. El botón y endpoint de eliminación definitiva (`DELETE`) están habilitados exclusivamente para el rol `admin` (el rol `editor` recibe error `403 Forbidden`).
  2. Al eliminar un producto, sus imágenes asociadas se depuran tanto en base de datos como en el almacenamiento externo.
  3. No se permite eliminar una categoría si tiene productos activos asociados.

---

### HU-08: Administración de Usuarios Internos y Roles
* **Como:** Administrador
* **Quiero:** Crear cuentas internas asignando rol (`admin` o `editor`), restablecer contraseñas y activar/desactivar accesos
* **Para:** Delegar la carga de inventario a empleados autorizados y revocar permisos de inmediato cuando sea necesario.
* **Prioridad:** Media | **Requisito asociado:** RF-08
* **Criterios de Aceptación:**
  1. Módulo visible y accesible únicamente para usuarios con rol `admin`.
  2. El administrador no puede desactivar ni eliminar su propia cuenta si es el único `admin` activo en el sistema.
  3. Las contraseñas asignadas se almacenan cifradas y nunca se retornan en las respuestas de la API.

---

### HU-09: Configuración Dinámica del Número de WhatsApp
* **Como:** Administrador
* **Quiero:** Actualizar el número de teléfono de WhatsApp de la empresa desde el panel administrativo
* **Para:** Cambiar la línea de atención comercial en cualquier momento sin depender de modificaciones en el código fuente.
* **Prioridad:** Baja | **Requisito asociado:** RF-09
* **Criterios de Aceptación:**
  1. Solo el rol `admin` puede modificar el número de WhatsApp (incluyendo indicativo de país, ej. `57300...`).
  2. El cambio se refleja inmediatamente en todos los botones de cotización del catálogo público.

---

### HU-10: Navegación Institucional y Consulta Corporativa
* **Como:** Visitante / Cliente
* **Quiero:** Acceder desde el menú principal y los bloques destacados de inicio hacia las secciones *Quiénes Somos*, *Servicios*, *Proyectos Realizados* y *Contacto*
* **Para:** Conocer la trayectoria de la empresa en carpintería RH y ferretería, revisar trabajos terminados, consultar servicios de corte/enchape y ubicar el punto físico.
* **Prioridad:** Media | **Requisito asociado:** RF-10
* **Criterios de Aceptación:**
  1. La barra de navegación superior (`Navbar`) y el pie de página (`Footer`) permiten navegar sin recarga completa (SPA) entre Inicio, Catálogo, Proyectos, Servicios, Quiénes Somos y Contacto.
  2. La sección *Proyectos Realizados* despliega una galería visual de trabajos ejecutados filtrable o gestionable desde el catálogo administrativo.
  3. La sección *Servicios* detalla prestaciones complementarias (corte de tableros RH, enchape de cantos, asesoría) con botones directos a WhatsApp prellenados por servicio.
  4. La vista *Contacto* muestra dirección física, horarios de atención, mapa de ubicación y acceso directo a WhatsApp.
