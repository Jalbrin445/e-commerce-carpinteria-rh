# Contrato de API REST y Arquitectura de Seguridad OWASP (Fase 2 – Diseño)
**Proyecto:** Catálogo Web / E-commerce sin Pasarela de Pagos – Carpintería RH y Ferretería  
**Arquitectura:** RESTful JSON + Multipart/Form-Data (Cloudinary)  
**Base URL:** `/api/v1`  
**Estándar de Seguridad:** OWASP Top 10 / OWASP ASVS Nivel 2  

---

## 1. Controles Transversales de Ciberseguridad (OWASP)

Antes de llegar a cualquier controlador, las peticiones atraviesan las siguientes capas defensivas:

1. **Gestión de Sesión Blindada (OWASP A07 – Identification and Authentication Failures):**
   * El JWT **nunca** se expone en `localStorage` ni en respuestas JSON (mitigación total contra robo por XSS).
   * Se transmite exclusivamente mediante cookie firmada: `Set-Cookie: access_token=<jwt>; HttpOnly; Secure; SameSite=Strict; Path=/api/v1; Max-Age=7200`.
   * *Nota de despliegue:* Si el frontend (Vercel) y el backend (Render/Railway) están en dominios distintos, configurar `SameSite=None; Secure` y restringir estrictamente `CORS` al dominio exacto del frontend.
   * **Payload mínimo del JWT:** Contiene únicamente `{ sub: usuario.id, rol: usuario.rol, iat, exp }`.
   * **Verificación activa en tiempo real:** `authMiddleware` verifica la firma JWT y consulta en PostgreSQL que `activo = true` y que el rol actual coincida, garantizando revocación instantánea si un empleado es desactivado.
2. **Control de Acceso Estricto (OWASP A01 – Broken Access Control):**
   * Principio de *Denegación por Defecto* (`Deny by default`). Toda ruta de escritura exige `verifyToken` + `checkRole([...])`.
   * Prevención de escalada de privilegios: Ningún endpoint permite modificar su propio `rol_id` ni el estado `activo` de sí mismo.
3. **Protección de Infraestructura y Cabeceras (OWASP A05 – Security Misconfiguration):**
   * `Helmet` activado con `Content-Security-Policy` (CSP), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` y `HSTS`.
   * `express.json({ limit: '100kb' })` para evitar ataques de denegación de servicio (DoS) por payloads gigantes.
   * Desactivación de cabecera `X-Powered-By` para no revelar tecnología del servidor.
4. **Inyección y Validación de Entradas (OWASP A03 – Injection):**
   * 100% de consultas SQL parametrizadas (`$1, $2...`) mediante `pg.Pool`.
   * Validación y sanitización estricta de esquemas en `body`, `params` y `query` (tipos de datos, longitudes máximas, rechazo de campos no esperados) antes de tocar la lógica de negocio.
5. **Seguridad en Carga de Archivos (OWASP A04 – Insecure Design):**
   * Validación en dos niveles: extensión/MIME (`image/jpeg`, `image/png`, `image/webp`) + inspección de firma binaria (*Magic Bytes* del buffer) para impedir archivos ejecutables disfrazados de imagen.
   * Límite estricto: máximo **6 imágenes por producto** y **5 MB por archivo**.
6. **Política de Contraseñas y Fuerza Bruta:**
   * Cifrado con `bcrypt` (factor de costo `saltRounds = 12`).
   * Requisitos mínimos de contraseña: 10 caracteres, al menos 1 mayúscula, 1 minúscula, 1 número y 1 símbolo.
   * `express-rate-limit` estricto en `/auth/login` (máx. 5 intentos fallidos cada 15 minutos por IP) y rate limit general en toda la API (100 req / 15 min).

---

## 2. Matriz de Control de Acceso Basado en Roles (RBAC)

| Recurso / Operación | Visitante (Anónimo) | Editor (`editor`) | Administrador (`admin`) |
| :--- | :---: | :---: | :---: |
| Consultar productos activos, categorías y novedades (`GET`) | Si | Si | Si |
| Consultar configuración pública (WhatsApp, mapa, horarios) | Si | Si | Si |
| Iniciar sesión (`/auth/login`) | No (Oculto) | Si | Si |
| Cerrar sesión (`/auth/logout`) | No | Si | Si |
| Listar todos los productos (incluyendo inactivos) | No | Si | Si |
| Crear y editar productos + subir/ordenar fotos (`POST`/`PUT`) | No | Si | Si |
| Crear y editar categorías (`POST`/`PUT`) | No | Si | Si |
| Eliminar productos, fotos o categorías (`DELETE`) | No | No (`403`) | Si |
| Gestionar usuarios internos y roles (`CRUD /usuarios`) | No | No (`403`) | Si |
| Modificar configuración global del sitio (`PUT /configuracion`) | No | No (`403`) | Si |

---

## 3. Especificación de Endpoints

### Módulo A: Autenticación y Sesión (`/api/v1/auth`)

#### `POST /api/v1/auth/login`
* **Acceso:** Público (Ruta oculta en UI; protegido por `loginRateLimiter`).
* **Request Body (`application/json`):**
  ```json
  {
    "email": "admin@carpinteriarh.com",
    "password": "PasswordSegura#2026"
  }
  ```
* **Responses:**
    * `200 OK`: Establece cookie HttpOnly (access_token) y retorna perfil no sensible:
        ```json
        {
            "ok":true,
            "usuario":{
                "id":1, 
                "nombre":"Administrador", "email":"admin@carpinteriarh.com",
                "rol":"admin"
            }
        }
        ```
    * `401 Unauthorized`: Mensaje genérico `"Credenciales inválidas"` (no revela si el correo existe o si la cuenta está inactiva para evitar enumeración de usuarios).
    * `429 Too Many Requests`: Bloqueo temporal por exceso de intentos.

#### `POST /api/v1/auth/logout`
* **Acceso:** Protegido (`verifyToken`).
* **Descripción:** Invalida la sesión limpiando la cookie `access_token` (`res.clearCookie`).
* **Responses:** `200 OK` (`{ "ok": true, "mensaje": "Sesión cerrada correctamente" }`).

#### GET /api/v1/auth/perfil
* **Accesso:** Protegido (`verifyToken` - Roles: `admin`, `editor`).
* **Descripción:** Permite a React validar al recargar la página si la cookie `HttpOnly` sigue vigente y recuperar el rol activo.
* **Responses:** `200 OK` | `401 Unauthorized`.

### Módulo B: Productos y Pasarela de Fotos (`/api/v1/productos`)

#### `GET /api/v1/productos`
* **Acesso:** Público (Anónimo). Retorna solo productos donde (activo = true).
* **Query Params sanitizados:** `?categoria=tableros-rh&buscar=roble&nuevo=true&page=1&limit=12`
* **Responses:**

#### `GET /api/v1/productos/:slug`
* **Acceso:** Público (Anónimo).
* **Responses:** `200 OK` (detalle del producto activo, `especificaciones` JSONB y galería completa) | `404 Not Found`.

#### `GET /api/v1/productos/admin/todos`
* **Acceso:** Protegido (`verifyToken`, `checkRole(['admin', 'editor'])`).
* **Responses:** `200 OK` (todos los productos activos e inactivos) | `401` | `403`.

#### `POST /api/v1/productos`
* **Acceso:** Protegido (`verifyToken`, `checkRole(['admin', 'editor'])`, `uploadImages`).
* **Request Body:** (`multipart/form-data`):
    * `referencia`: `"RH-ROB-18MM"` (String, requerido, único y sanitizado)
    * `nombre`: `"Tablero Melamínico RH Roble Natural 18mm"` (String y requerido).
    * `descripcion`: `"Tablero aglomerado resistente a la humedad..."` (String y requerido)
    * `categoria_id`: `1` (Integer y requerido)
    * `especificaciones`: `'{"espesor":"18mm", "medidas":"2.44x1.22m", "acabado":"Texturizado"}'` (JSON String validado)
    * `es nuevo`: `true` (Boolean)
    * `indice_principal`: `0` (Integer)
    * `imagenes`: `[File, ...]` (1 a 6 imágenes `JPG/PNG/WEBP`, máx. 5 MB c/u y validadas por magic bytes).
* **Atomicidad:** Sube a Cloudinary $\longrightarrow$ transacción SQL (BEGIN ... COMMIT). Si falla PostgreSQL, ejecuta rollback borrando en Cloudinary.
* **Responses:** `201 Created`|`400 Bad Request`|`409 Conflict` (referencia duplicada).

#### `PUT /api/v1/productos/:id`
* **Acceso:** Protegido (`verifyToken`, `checkRole(['admin','editor'])`, `uploadImages`).
* **Responses:** `200 OK`|`400 Bad Request`(si intenta dejar el producto sin fotos)|`404 Not Found`.

#### `DELETE /api/v1/productos/:id`
* **Accesso:** Protegido (`verifyToken`,`checkRole(['admin'])`).
* **Flujo seguro:** Verifica existencia $\longrightarrow$ elimina activos físicos en Cloudinary por `public_id` $\longrightarrow$ elimina registro en PostgreSQL (`ON DELETE CASCADE` en `producto_imagenes`).
* **Responses:** `200 OK`|`403 Forbidden` (si lo intenta un `editor`)|`404 Not Found`.

### Módulo C: Categorías (`/api/v1/categorias`)
* `GET /api/v1/categorias`: Público (`200 OK`).
* `POST /api/v1/categorias`: Protegido (`admin`, `editor`) (`201 Created`).
* `PUT /api/v1/categorias/:id`: Protegido (`admin`, `editor`) (`200 OK`).
* `DELETE /api/v1/categorias/:id`: Protegido (`admin` exclusivo) (`200 OK`|`409 Conflict` si tiene productos vinculados).

### Módulo D: Usuarios Internos (`/api/v1/usuarios`)
* `GET /api/v1/usuarios`: Protegido (`admin` exclusivo). Nunca retorna `password_hash` (`200 OK`).
* `POST /api/v1/usuarios`: Protegido (`admin` exclusivo). Valida política de constraseña fuerte y cifrada con bcrypt (`201 Created`).
* `PATCH /api/v1/usuarios/:id/estado`: Protegido (`admin` exclusivo). Impide que un `admin` se desactive a sí mismo o deje el sistema sin administradores activos (`200 OK`|`400 Bad Request`).
* `PATCH /api/v1/usuarios/:id/password`: Protegido (`admin` exclusivo). Permite restablecer contraseña temporal aplicando política fuerte (`200 OK`).

### Módulo E: Configuración Global (`/api/v1/configuracion`)
* `GET /api/v1/configuracion`: Público (`whatsapp_telefono`, `direccion_taller`,`horario_atencion` y `maps_embed_url`) (`200 OK`).
* `PUT /api/v1/configuracion`: Protegido (`admin` exclusivo). Valida formato numérico de teléfono y que `maps_embed_url` pertenezca exclusivamente al dominio `https://www.google.com/maps/embed` (prevención de XSS/iframe malicioso) (`200 OK`).

## 4. Estándar de Respuestas de Error (Sin fuga de información)

En producción nunca se devuelve stack traces ni mensajes crudos de PostgreSQL al cliente:

```json
{
    "ok": false,
    "mensaje":"Descripción segura y clara del error",
    "errores":[]
}
```