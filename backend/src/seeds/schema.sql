-- ============================================================================
-- ESQUEMA DE BASE DE DATOS - E-COMMERCE CARPINTERÍA RH Y FERRETERÍA
-- Motor: PostgreSQL 15+
-- ============================================================================

-- 1. Tabla de Roles (RBAC)
CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(30) UNIQUE NOT NULL,
    descripcion VARCHAR(150)
);

-- 2. Tabla de Usuarios Internos (Exclusivo Admin y Editor)
CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(120) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    rol_id INT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tabla de Categorías
CREATE TABLE IF NOT EXISTS categorias (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(80) UNIQUE NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    descripcion TEXT
);

-- 4. Tabla de Productos y Proyectos
CREATE TABLE IF NOT EXISTS productos (
    id SERIAL PRIMARY KEY,
    referencia VARCHAR(50) UNIQUE NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    slug VARCHAR(180) UNIQUE NOT NULL,
    descripcion TEXT NOT NULL,
    categoria_id INT NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT,
    especificaciones JSONB NOT NULL DEFAULT '{}'::jsonb,
    es_nuevo BOOLEAN NOT NULL DEFAULT TRUE,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_por INT REFERENCES usuarios(id) ON DELETE SET NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 5. Tabla de Pasarela de Imágenes (Relación 1:N con Productos)
CREATE TABLE IF NOT EXISTS producto_imagenes (
    id SERIAL PRIMARY KEY,
    producto_id INT NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    url_imagen TEXT NOT NULL,
    public_id VARCHAR(200) NOT NULL,
    es_principal BOOLEAN NOT NULL DEFAULT FALSE,
    orden INT NOT NULL DEFAULT 0
);

-- 6. Tabla de Configuración Global del Sitio
CREATE TABLE IF NOT EXISTS configuracion_sitio (
    clave VARCHAR(50) PRIMARY KEY,
    valor TEXT NOT NULL,
    actualizado_por INT REFERENCES usuarios(id) ON DELETE SET NULL,
    actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- ÍNDICES PARA OPTIMIZACIÓN DE CONSULTAS PÚBLICAS
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_productos_activo ON productos(activo);
CREATE INDEX IF NOT EXISTS idx_productos_categoria ON productos(categoria_id);
CREATE INDEX IF NOT EXISTS idx_productos_es_nuevo ON productos(es_nuevo);
CREATE INDEX IF NOT EXISTS idx_imagenes_producto ON producto_imagenes(producto_id);

-- Garantiza a nivel de BD que un producto solo tenga UNA imagen marcada como principal
CREATE UNIQUE INDEX IF NOT EXISTS idx_unica_imagen_principal 
ON producto_imagenes(producto_id) 
WHERE es_principal = TRUE;

-- ============================================================================
-- INSERCIÓN DE DATOS INICIALES (ROLES, CATEGORÍAS Y CONFIGURACIÓN)
-- ============================================================================

INSERT INTO roles (nombre, descripcion) VALUES
('admin', 'Control total del catálogo, usuarios internos y configuración global'),
('editor', 'Gestión de productos, categorías y pasarela de fotografías')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO categorias (nombre, slug, descripcion) VALUES
('Tableros RH', 'tableros-rh', 'Láminas de aglomerado y MDF resistentes a la humedad en diversos acabados y texturas.'),
('Muebles a Medida', 'muebles-a-medida', 'Cocinas integrales, clósets, centros de entretenimiento y mobiliario arquitectónico en RH.'),
('Herrajes y Bisagras', 'herrajes-y-bisagras', 'Correderas telescópicas, bisagras cierre lento, manijas, cerraduras y sistemas abatibles.'),
('Ferretería General', 'ferreteria-general', 'Tornillería especializada para madera, pegantes, tapacantos, herramientas manuales y eléctricas.'),
('Proyectos Realizados', 'proyectos-realizados', 'Galería de trabajos e instalaciones entregadas por nuestro taller.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO configuracion_sitio (clave, valor) VALUES
('whatsapp_telefono', '573000000000'),
('direccion_taller', 'Dirección del taller / punto de venta por configurar'),
('horario_atencion', 'Lunes a Viernes: 8:00 AM - 6:00 PM | Sábados: 8:00 AM - 1:00 PM'),
('maps_embed_url', 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3952.0!2d-76.6!3d7.8!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zN8KwNDgnMDAuMCJOIDc2wrAzNicwMC4wIlc!5e0!3m2!1ses!2sco!4v1700000000000')
ON CONFLICT (clave) DO NOTHING;