# Diccionario de Datos y Modelo Relacional (Fase 2 – Diseño)
**Proyecto:** Catálogo Web / E-commerce sin Pasarela de Pagos – Carpintería RH y Ferretería  
**Motor de Base de Datos:** PostgreSQL 15+  
**Versión:** 1.0  

---

## 1. Diagrama de Relaciones y Cardinalidades (Guía para draw.io)
* **`roles` (1) $\longrightarrow$ (N) `usuarios`:** Un rol (`admin`, `editor`) puede asignarse a múltiples usuarios internos; cada usuario tiene un único rol (`ON DELETE RESTRICT`).
* **`categorias` (1) $\longrightarrow$ (N) `productos`:** Una categoría agrupa múltiples productos/proyectos; cada producto pertenece a una categoría (`ON DELETE RESTRICT`).
* **`usuarios` (1) $\longrightarrow$ (N) `productos`:** Un usuario interno registra múltiples productos (`creado_por`).
* **`productos` (1) $\longrightarrow$ (N) `producto_imagenes`:** Un producto posee múltiples fotografías para su pasarela; si se elimina el producto, sus registros de imagen se eliminan en cascada (`ON DELETE CASCADE`).
* **`usuarios` (1) $\longrightarrow$ (N) `configuracion_sitio`:** Auditoría de qué administrador actualizó parámetros globales (WhatsApp, mapa, dirección).

---

## 2. Definición Detallada de Tablas

### Tabla 1: `roles`
Almacena los niveles de autorización del panel privado.
| Columna | Tipo de Dato | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador único del rol. |
| `nombre` | `VARCHAR(30)` | `UNIQUE NOT NULL` | Nombre del rol (`admin`, `editor`). |
| `descripcion` | `VARCHAR(150)` | `NULL` | Alcance de permisos del rol. |

### Tabla 2: `usuarios`
Almacena exclusivamente al personal interno autorizado (sin clientes externos).
| Columna | Tipo de Dato | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador único del usuario. |
| `nombre` | `VARCHAR(100)` | `NOT NULL` | Nombre completo del empleado. |
| `email` | `VARCHAR(120)` | `UNIQUE NOT NULL` | Correo corporativo para inicio de sesión. |
| `password_hash` | `TEXT` | `NOT NULL` | Contraseña cifrada con algoritmo `bcrypt`. |
| `rol_id` | `INT` | `NOT NULL, FK -> roles(id)` | Rol asignado (`ON DELETE RESTRICT`). |
| `activo` | `BOOLEAN` | `DEFAULT TRUE` | Control de acceso (`false` revoca el login). |
| `creado_en` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Fecha de creación de la cuenta. |

### Tabla 3: `categorias`
Clasifica los productos, herrajes, ferretería y proyectos realizados.
| Columna | Tipo de Dato | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador único de la categoría. |
| `nombre` | `VARCHAR(80)` | `UNIQUE NOT NULL` | Ej. *Tableros RH*, *Ferretería*, *Proyectos Realizados*. |
| `slug` | `VARCHAR(100)` | `UNIQUE NOT NULL` | Identificador amigable para URLs (ej. `tableros-rh`). |
| `descripcion` | `TEXT` | `NULL` | Breve descripción de la línea de productos. |

### Tabla 4: `productos`
Entidad central del catálogo y escaparate web.
| Columna | Tipo de Dato | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador único del producto. |
| `referencia` | `VARCHAR(50)` | `UNIQUE NOT NULL` | Código interno o SKU (ej. `RH-ROB-18MM`). |
| `nombre` | `VARCHAR(150)` | `NOT NULL` | Título comercial del producto o proyecto. |
| `slug` | `VARCHAR(180)` | `UNIQUE NOT NULL` | Ruta amigable para `/catalogo/:slug`. |
| `descripcion` | `TEXT` | `NOT NULL` | Descripción detallada de usos y beneficios. |
| `categoria_id` | `INT` | `NOT NULL, FK -> categorias(id)` | Línea a la que pertenece (`ON DELETE RESTRICT`). |
| `especificaciones` | `JSONB` | `DEFAULT '{}'` | Ficha técnica flexible (espesor, medidas, material). |
| `es_nuevo` | `BOOLEAN` | `DEFAULT TRUE` | Destaca el ítem en la pasarela de novedades. |
| `activo` | `BOOLEAN` | `DEFAULT TRUE` | Visibilidad en el escaparate público. |
| `creado_por` | `INT` | `FK -> usuarios(id)` | Usuario interno que registró el ítem. |
| `creado_en` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Fecha de creación. |
| `actualizado_en` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Última fecha de modificación. |

### Tabla 5: `producto_imagenes`
Soporta la pasarela fotográfica (carrusel y galería con miniaturas) de cada producto.
| Columna | Tipo de Dato | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` | Identificador único de la imagen. |
| `producto_id` | `INT` | `NOT NULL, FK -> productos(id)` | Producto asociado (`ON DELETE CASCADE`). |
| `url_imagen` | `TEXT` | `NOT NULL` | URL segura HTTPS alojada en Cloudinary. |
| `public_id` | `VARCHAR(200)` | `NOT NULL` | Identificador en la nube para eliminación física. |
| `es_principal` | `BOOLEAN` | `DEFAULT FALSE` | Define la foto de portada en tarjetas de catálogo. |
| `orden` | `INT` | `DEFAULT 0` | Posición en la pasarela fotográfica. |

### Tabla 6: `configuracion_sitio`
Parámetros dinámicos del negocio editables por el Administrador.
| Columna | Tipo de Dato | Restricciones | Descripción |
| :--- | :--- | :--- | :--- |
| `clave` | `VARCHAR(50)` | `PRIMARY KEY` | Ej. `whatsapp_telefono`, `maps_embed_url`, `direccion_taller`, `horario_atencion`. |
| `valor` | `TEXT` | `NOT NULL` | Valor actual del parámetro configurado. |
| `actualizado_por` | `INT` | `FK -> usuarios(id)` | Último `admin` que modificó el parámetro. |
| `actualizado_en` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Fecha de actualización. |