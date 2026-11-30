# Especificación de Requisitos de Software (SRS)
**Proyecto:** Catálogo Web / E-commerce sin Pasarela de Pagos – Carpintería RH y Ferretería  
**Versión:** 1.0  
**Fecha:** Noviembre 2026  
**Autor:** Juan Albrin Meza Guzmán  

---

## 1. Introducción
### 1.1 Propósito
Definir los requisitos funcionales, no funcionales, reglas de negocio y controles de seguridad para el desarrollo de una plataforma web tipo catálogo digital orientada a la exhibición de tableros de madera resistente a la humedad (RH), mobiliario a medida, herrajes y artículos de ferretería, integrando pasarelas fotográficas y contacto directo mediante la API de WhatsApp.

### 1.2 Alcance del Sistema
* **Incluye:** Escaparate web público responsivo (sin registro de clientes), pasarela de imágenes de productos y novedades, buscador y filtros por categoría, enlace dinámico a WhatsApp (`wa.me`) con datos del producto, y un panel administrativo privado con control de acceso basado en roles (`admin` y `editor`) para gestionar inventario y fotografías.
* **Excluye:** Procesamiento de pagos en línea, carrito de compras con cobro electrónico, cálculo automatizado de envíos y registro público de usuarios.

### 1.3 Definiciones y Acrónimos
* **RH:** Tablero aglomerado o MDF resistente a la humedad (hidrófugo).
* **JWT:** JSON Web Token, estándar para autenticación sin estado en el panel administrativo.
* **RBAC:** Control de Acceso Basado en Roles (*Role-Based Access Control*).
* **API de WhatsApp (`wa.me`):** Enlace universal para iniciar chats con mensajes prellenados codificados en URL.

---

## 2. Descripción General
### 2.1 Perspectiva del Producto
Aplicación web cliente-servidor desacoplada: interfaz pública y administrativa construida en React, comunicada vía API REST (Node.js/Express) hacia una base de datos relacional (PostgreSQL) y almacenamiento externo de imágenes.

### 2.2 Características de los Usuarios (Actores)
| Actor | Tipo de Acceso | Descripción y Responsabilidades |
| :--- | :--- | :--- |
| **Visitante / Cliente** | Anónimo (Sin autenticación) | Explora novedades, filtra productos, revisa fichas técnicas/galerías y solicita cotizaciones por WhatsApp. |
| **Editor** | Autenticado (`editor`) | Crea y actualiza productos, sube fotografías para la pasarela y gestiona etiquetas de novedad. |
| **Administrador** | Autenticado (`admin`) | Posee los permisos del Editor más la eliminación de registros, gestión de cuentas internas y configuración del número oficial de WhatsApp. |

### 2.3 Restricciones y Supuestos
* **Restricción de acceso:** No existe módulo de registro público (`/register`). Solo el rol `admin` aprovisiona cuentas internas.
* **Supuesto operativo:** La empresa cuenta con una línea activa de WhatsApp Business para atender las cotizaciones derivadas desde la web.

---

## 3. Reglas de Negocio (RN)
* **RN-01 (Cero Pagos en Línea):** Toda intención de compra se redirige a atención humana vía WhatsApp.
* **RN-02 (Integridad Visual):** Ningún producto puede publicarse sin al menos una imagen principal asignada.
* **RN-03 (Borrado Lógico):** Los productos inactivos (`activo = false`) se ocultan del catálogo público conservando su historial administrativo.
* **RN-04 (Cero Registro Público):** El primer usuario `admin` se crea mediante script inicial seguro; los demás usuarios internos los crea exclusivamente un `admin`.
* **RN-05 (Ruta Administrativa Oculta):** La interfaz pública no contiene enlaces visibles hacia `/admin/login`.

---

## 4. Requisitos Funcionales (RF)

### Módulo Público (Acceso Anónimo)
* **RF-01 Pasarela de Novedades:** El sistema debe mostrar en la página principal un carrusel interactivo con los últimos productos o promociones destacadas.
* **RF-02 Catálogo y Filtrado:** El sistema debe listar los productos activos permitiendo filtrar por categoría (Tableros RH, Muebles, Herrajes, Ferretería) y buscar por nombre o referencia.
* **RF-03 Detalle y Galería de Producto:** Al seleccionar un ítem, se debe desplegar su galería fotográfica con miniaturas, descripción y especificaciones técnicas (espesor, medidas, acabado).
* **RF-04 Cotización vía WhatsApp:** Cada producto debe incluir un botón que redirija a `https://api.whatsapp.com/send` con el teléfono configurado y un mensaje prellenado con el nombre y referencia del artículo.

### Módulo Administrativo (Acceso Autenticado)
* **RF-05 Inicio de Sesión Privado:** El sistema debe autenticar a los usuarios internos mediante correo electrónico y contraseña en `/admin/login`.
* **RF-06 Gestión de Productos e Imágenes (CRUD):** Usuarios con rol `admin` o `editor` pueden crear y editar productos, subir múltiples fotografías, definir la imagen principal y marcar/desmarcar la etiqueta "Nuevo". Solo `admin` puede eliminar registros.
* **RF-07 Gestión de Categorías:** Administración de las líneas de producto del negocio.
* **RF-08 Gestión de Usuarios y Roles:** Exclusivo para `admin`; permite crear cuentas (`admin`/`editor`), activar/desactivar accesos y restablecer contraseñas.
* **RF-09 Configuración de Contacto:** Exclusivo para `admin`; permite actualizar el número oficial de WhatsApp de la empresa sin modificar código fuente y también el enlace/embed del mapa desde `configuracion_sitio`.
* **RF-10 Navegación Institucional y Secciones Corporativas:** El sistema debe proporcionar navegación directa desde la página principal hacia las vistas informativas de *Quiénes Somos* (`/nosotros`), *Servicios* (`/servicios`), *Proyectos Realizados* (`/proyectos`) y *Contacto y Ubicación* (`/contacto`), integrando llamados a la acción hacia WhatsApp en cada sección. Además, al momento de visitar `/contacto` se integra un mapa interactivo de geolocalización (Google Maps Embed) junto con la dirección física y horarios.

---

## 5. Requisitos No Funcionales (RNF)
* **RNF-01 Seguridad en Autenticación y Autorización:** Contraseñas cifradas con `bcrypt`; sesiones controladas mediante JWT con expiración definida; validación de rol en cada endpoint protegido.
* **RNF-02 Protección contra Ataques Comunes:** Consultas SQL parametrizadas (prevención de SQL Injection), limitación de peticiones en login (prevención de fuerza bruta), cabeceras HTTP seguras (`Helmet`) y política estricta de `CORS`.
* **RNF-03 Validación de Archivos:** Aceptación exclusiva de formatos de imagen (`JPG`, `PNG`, `WEBP`) con límite de peso por archivo (máx. 5 MB).
* **RNF-04 Usabilidad y Diseño Responsivo:** Interfaz *Mobile-First* optimizada para consulta rápida desde dispositivos móviles en taller u obra.
* **RNF-05 Rendimiento:** Carga diferida (*lazy loading*) de imágenes en el catálogo para garantizar tiempos de respuesta inferiores a 2 segundos.

---

## 6. Matriz de Trazabilidad (Requisitos vs. Historias de Usuario)
| ID Requisito | Historia de Usuario | Actor Principal | Prioridad |
| :--- | :--- | :--- | :--- |
| RF-01 | HU-01 (Carrusel de novedades) | Visitante | Alta |
| RF-02 | HU-02 (Filtros y búsqueda) | Visitante | Alta |
| RF-03 | HU-03 (Galería y ficha técnica) | Visitante | Alta |
| RF-04, RF-09 | HU-04 (Cotización WhatsApp) | Visitante / Admin | Alta |
| RF-05, RNF-01 | HU-05 (Login privado seguro) | Admin / Editor | Alta |
| RF-06, RF-07 | HU-06 (Gestión catálogo y fotos) | Admin / Editor | Alta |
| RF-08 | HU-07 (Gestión de usuarios y roles) | Admin | Media |
| RF-10 | HU-10 (Navegación institucional y corporativa) | Visitante | Media |