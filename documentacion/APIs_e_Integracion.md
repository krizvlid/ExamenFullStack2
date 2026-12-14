# APIs e Integración

**Proyecto:** SAKE D. BINKS  
**Versión del documento:** 1.0  
**Fecha:** 22 de noviembre de 2026  
**Versión de API:** v1  
**API local:** `http://localhost:8081`  
**Swagger UI:** `http://localhost:8081/swagger-ui/index.html`  
**Especificación OpenAPI:** `http://localhost:8081/api-docs`

## 1. Descripción general

El backend es una API REST independiente, desarrollada con Java 17 y Spring Boot 3.5.7. Recibe y responde datos JSON. El frontend React/Vite se ejecuta normalmente en `http://localhost:5173`.

Las rutas de productos y categorías con método `GET` son públicas para que la tienda pueda mostrar el catálogo sin iniciar sesión. Las demás operaciones de negocio requieren autenticación, salvo registro, login y renovación del token.

Para una operación protegida se envía:

```http
Authorization: Bearer <accessToken>
Content-Type: application/json
```

En Swagger, pulsa **Authorize** y pega solamente el valor del access token; Swagger agrega el prefijo `Bearer`.

### Roles

| Rol | Permisos principales |
|---|---|
| `ADMIN` | CRUD de productos, categorías, usuarios y boletas; lectura de productos, categorías y boletas. |
| `VENDEDOR` | Lectura de productos y boletas. No puede crear, modificar ni eliminar recursos. |
| `CLIENTE` | Lectura pública del catálogo; creación y consulta únicamente de sus propias boletas. |
| Sin sesión | Registro, login, renovación de token y lectura pública de productos y categorías. |

### Códigos de respuesta

| Código | Significado en esta API |
|---|---|
| `200 OK` | Consulta, actualización, login, refresh o logout completado. |
| `201 Created` | Producto, categoría, usuario, cliente registrado o boleta creada. |
| `204 No Content` | Recurso eliminado correctamente; sin cuerpo de respuesta. |
| `400 Bad Request` | JSON inválido o campos que no cumplen las validaciones. `details` identifica los campos cuando aplica. |
| `401 Unauthorized` | Falta un token válido, expiró la sesión, falló el login o el refresh token no es válido. |
| `403 Forbidden` | La identidad está autenticada, pero el rol o la propiedad del recurso no permite la operación. |
| `404 Not Found` | No existe el ID solicitado o falta una categoría/producto/usuario referenciado. |
| `409 Conflict` | SKU, correo o nombre duplicado; stock insuficiente; o una relación impide borrar un recurso. |
| `500 Internal Server Error` | Error inesperado registrado por el backend. |

Formato general de error:

```json
{
  "timestamp": "2026-11-22T20:30:00",
  "status": 409,
  "error": "Conflict",
  "message": "Stock insuficiente para el producto solicitado.",
  "details": {}
}
```

## 2. Endpoints de autenticación

### `POST /api/v1/auth/register`

Registra una cuenta pública. El backend asigna `CLIENTE`; el cliente no puede registrarse como administrador o vendedor.

**Acceso:** público.  
**Entrada:**

```json
{
  "nombre": "Ana Pérez",
  "correo": "ana@example.cl",
  "password": "ClaveSegura123",
  "telefono": "+56912345678"
}
```

`telefono` es opcional; la contraseña debe tener entre 8 y 72 caracteres.

**Respuestas:** `201` con `UsuarioResponse`; `400` por validación; `409` si el correo ya está registrado.

```json
{
  "id": 41,
  "nombre": "Ana Pérez",
  "correo": "ana@example.cl",
  "telefono": "+56912345678",
  "rol": "CLIENTE",
  "creadoEn": "2026-11-22T20:30:00"
}
```

La respuesta no contiene la contraseña. El registro no inicia sesión automáticamente.

### `POST /api/v1/auth/login`

Valida las credenciales y emite un access token JWT de 15 minutos y un refresh token de 7 días.

**Acceso:** público.  
**Entrada:**

```json
{
  "correo": "ana@example.cl",
  "password": "ClaveSegura123"
}
```

**Respuestas:** `200` con ambos tokens y el usuario; `400` por formato inválido; `401` si el correo o contraseña no coinciden.

```json
{
  "tokenType": "Bearer",
  "accessToken": "<JWT>",
  "expiresIn": 900,
  "refreshToken": "<refresh-token>",
  "refreshExpiresIn": 604800,
  "usuario": {
    "id": 41,
    "nombre": "Ana Pérez",
    "correo": "ana@example.cl",
    "telefono": "+56912345678",
    "rol": "CLIENTE",
    "creadoEn": "2026-11-22T20:30:00"
  }
}
```

### `POST /api/v1/auth/refresh`

Canjea un refresh token por un nuevo access token y un nuevo refresh token. El token anterior queda invalidado y no se puede volver a usar.

**Acceso:** público, con refresh token válido en el cuerpo.  
**Entrada:**

```json
{
  "refreshToken": "<refresh-token-actual>"
}
```

**Respuestas:** `200` con el mismo formato de login; `400` si el cuerpo está mal formado; `401` si el token expiró, no existe o ya fue usado.

### `POST /api/v1/auth/logout`

Revoca el refresh token asociado al usuario autenticado.

**Acceso:** cualquier rol con access token.  
**Entrada:** no requiere cuerpo.

```http
POST /api/v1/auth/logout
Authorization: Bearer <accessToken>
```

**Respuestas:** `200` sin cuerpo; `401` si no hay un access token válido.

## 3. Productos

### Modelo de entrada y salida

El precio se envía en operaciones administrativas de producto, pero **nunca se acepta como precio de compra en una boleta**.

```json
{
  "sku": "SKU-900",
  "nombre": "Polera esencial",
  "descripcion": "Polera de algodón.",
  "precio": 15990,
  "stock": 5,
  "imagenPrincipal": "Polera1.webp",
  "galeria": ["Polera1.webp", "Polera2.webp"],
  "tallas": ["S", "M", "L"],
  "color": "Negro",
  "categoriaId": 2
}
```

`sku`, `nombre` e `imagenPrincipal` son obligatorios; el precio debe ser mayor que cero, el stock no puede ser negativo y `categoriaId` debe existir. Las listas de galería y tallas se pueden enviar vacías.

Respuesta de ejemplo:

```json
{
  "id": 101,
  "sku": "SKU-900",
  "nombre": "Polera esencial",
  "descripcion": "Polera de algodón.",
  "precio": 15990.00,
  "stock": 5,
  "imagenPrincipal": "Polera1.webp",
  "galeria": ["Polera1.webp", "Polera2.webp"],
  "tallas": ["S", "M", "L"],
  "color": "Negro",
  "categoriaId": 2,
  "categoriaNombre": "Hombre"
}
```

| Método y ruta | Descripción y entrada | Acceso | Respuestas principales |
|---|---|---|---|
| `GET /api/v1/productos` | Lista el catálogo. Sin cuerpo ni parámetros obligatorios. | Público | `200` lista de productos. |
| `GET /api/v1/productos/{id}` | Lee un producto por ID numérico; ejemplo: `/api/v1/productos/101`. | Público | `200` producto; `404` si no existe. |
| `POST /api/v1/productos` | Crea un producto. Cuerpo: ejemplo anterior. | `ADMIN` | `201`; `400` validación; `401`; `403`; `404` categoría inexistente; `409` SKU duplicado. |
| `PUT /api/v1/productos/{id}` | Reemplaza los datos editables del producto. Cuerpo: ejemplo anterior. | `ADMIN` | `200`; `400`; `401`; `403`; `404` producto o categoría; `409` SKU duplicado. |
| `DELETE /api/v1/productos/{id}` | Elimina el producto; ejemplo: `/api/v1/productos/101`. Sin cuerpo. | `ADMIN` | `204`; `401`; `403`; `404`; `409` si hay una relación que impide eliminarlo. |

## 4. Categorías

### Modelo de entrada y salida

```json
{
  "nombre": "Hombre",
  "descripcion": "Diseño y comodidad para todos los días.",
  "imagen": "coleccion-hombre.jpg"
}
```

Respuesta de ejemplo:

```json
{
  "id": 2,
  "nombre": "Hombre",
  "descripcion": "Diseño y comodidad para todos los días.",
  "imagen": "coleccion-hombre.jpg"
}
```

| Método y ruta | Descripción y entrada | Acceso | Respuestas principales |
|---|---|---|---|
| `GET /api/v1/categorias` | Lista categorías. Sin cuerpo ni parámetros. | Público | `200` lista de categorías. |
| `GET /api/v1/categorias/{id}` | Lee por ID numérico; ejemplo: `/api/v1/categorias/2`. | Público | `200`; `404` si no existe. |
| `POST /api/v1/categorias` | Crea una categoría. Cuerpo: ejemplo anterior. | `ADMIN` | `201`; `400`; `401`; `403`; `409` nombre duplicado. |
| `PUT /api/v1/categorias/{id}` | Actualiza una categoría. Cuerpo: ejemplo anterior. | `ADMIN` | `200`; `400`; `401`; `403`; `404`; `409` nombre duplicado. |
| `DELETE /api/v1/categorias/{id}` | Elimina por ID; ejemplo: `/api/v1/categorias/2`. Sin cuerpo. | `ADMIN` | `204`; `401`; `403`; `404`; `409` si tiene productos relacionados. |

## 5. Usuarios

Las respuestas de usuario nunca incluyen la contraseña. `rol` admite `ADMIN`, `VENDEDOR` o `CLIENTE`. Al crear desde la administración, la contraseña es obligatoria y se almacena con BCrypt. Al actualizar, se puede omitir o dejar vacía para conservarla.

**Ejemplo de alta:**

```json
{
  "nombre": "Vendedora de prueba",
  "correo": "vendedora@example.cl",
  "password": "ClaveSegura123",
  "telefono": "+56912345678",
  "rol": "VENDEDOR"
}
```

**Respuesta de ejemplo:**

```json
{
  "id": 52,
  "nombre": "Vendedora de prueba",
  "correo": "vendedora@example.cl",
  "telefono": "+56912345678",
  "rol": "VENDEDOR",
  "creadoEn": "2026-11-22T20:35:00"
}
```

| Método y ruta | Descripción y entrada | Acceso | Respuestas principales |
|---|---|---|---|
| `GET /api/v1/usuarios` | Lista usuarios; sin cuerpo. | `ADMIN` | `200` lista sin contraseñas; `401`; `403`. |
| `GET /api/v1/usuarios/{id}` | Lee por ID; ejemplo: `/api/v1/usuarios/52`. | `ADMIN` | `200`; `401`; `403`; `404`. |
| `POST /api/v1/usuarios` | Crea usuario. Cuerpo: ejemplo anterior. | `ADMIN` | `201`; `400` campos inválidos o contraseña ausente; `401`; `403`; `409` correo duplicado. |
| `PUT /api/v1/usuarios/{id}` | Actualiza nombre, correo, teléfono, rol y opcionalmente contraseña. Cuerpo: ejemplo de alta; se puede omitir `password`. | `ADMIN` | `200`; `400`; `401`; `403`; `404`; `409` correo duplicado. |
| `DELETE /api/v1/usuarios/{id}` | Elimina usuario por ID; sin cuerpo. | `ADMIN` | `204`; `401`; `403`; `404`; `409` si existen relaciones que impiden borrarlo. |

El registro público se realiza en `/api/v1/auth/register`, no en este CRUD, y siempre crea un `CLIENTE`.

## 6. Boletas

La petición de creación contiene solamente el ID del usuario y los productos con sus cantidades. **No se envían precios ni total.** El servidor lee los precios desde MySQL, calcula cada subtotal y el total, valida el stock y lo descuenta en la misma operación transaccional. Si el stock no alcanza, la boleta no se emite.

**Entrada de creación o actualización:**

```json
{
  "usuarioId": 41,
  "detalles": [
    { "productoId": 101, "cantidad": 2 },
    { "productoId": 102, "cantidad": 1 }
  ]
}
```

La lista debe tener entre 1 y 100 líneas y cada cantidad debe ser un entero positivo.

**Respuesta de ejemplo:**

```json
{
  "id": 300,
  "usuarioId": 41,
  "correoUsuario": "ana@example.cl",
  "fecha": "2026-11-22T20:40:00",
  "total": 47970.00,
  "estado": "EMITIDA",
  "detalles": [
    {
      "id": 601,
      "productoId": 101,
      "sku": "SKU-900",
      "nombreProducto": "Polera esencial",
      "cantidad": 2,
      "precioUnitario": 15990.00,
      "subtotal": 31980.00
    }
  ]
}
```

| Método y ruta | Descripción y entrada | Acceso | Respuestas principales |
|---|---|---|---|
| `GET /api/v1/boletas` | Lista boletas; sin cuerpo. `CLIENTE` recibe solamente las propias. | `ADMIN`, `VENDEDOR`, `CLIENTE` | `200`; `401` sin token. |
| `GET /api/v1/boletas/{id}` | Lee una boleta; ejemplo: `/api/v1/boletas/300`. | `ADMIN`, `VENDEDOR`; `CLIENTE` solo propia | `200`; `401`; `403` boleta de otro cliente; `404`. |
| `POST /api/v1/boletas` | Emite boleta con el cuerpo anterior. Un cliente solo puede enviar su propio `usuarioId`. | `ADMIN`, `CLIENTE` | `201`; `400`; `401`; `403` por rol o usuario ajeno; `404` usuario/producto inexistente; `409` stock insuficiente. |
| `PUT /api/v1/boletas/{id}` | Actualiza boleta emitida con el cuerpo anterior; restaura el stock anterior y calcula de nuevo dentro de una transacción. | `ADMIN` | `200`; `400`; `401`; `403`; `404`; `409` si no se puede modificar o falta stock. |
| `DELETE /api/v1/boletas/{id}` | Elimina por ID; si está `EMITIDA`, restaura el stock. Sin cuerpo. | `ADMIN` | `204`; `401`; `403`; `404`; `409` si no se puede restaurar una relación. |

Los estados existentes son `EMITIDA` y `ANULADA`. El checkout actual crea una boleta; no se integra con un proveedor de pago ni cobra una tarjeta.

## 7. Modelo de base de datos

La aplicación usa MySQL 8 y la base `casa_neroli_perfumes`, que se crea si no existe y es independiente de la base `sake_tienda2` de la tienda de ropa. Hibernate mantiene el esquema con `ddl-auto=update`. El modelo contiene exactamente estas cinco tablas:

| Tabla | Responsabilidad y campos principales |
|---|---|
| `usuario` | Cuenta: `id`, nombre, correo único, hash BCrypt de contraseña, teléfono, rol, fecha de creación y hash/expiración del refresh token. |
| `categoria` | Clasificación: `id`, nombre único, descripción e imagen. |
| `producto` | Catálogo: `id`, SKU único, nombre, descripción, precio, stock, imagen principal, galería, tallas, color y FK `categoria_id`. Galería y tallas se almacenan como listas JSON en columnas de texto. |
| `boleta` | Documento de compra: `id`, FK `usuario_id`, fecha, total y estado. |
| `detalle_boleta` | Líneas: `id`, FK `boleta_id`, FK `producto_id`, cantidad, precio unitario y subtotal. |

Relaciones:

- Una categoría contiene muchos productos; cada producto pertenece a una categoría.
- Un usuario puede tener muchas boletas; cada boleta pertenece a un usuario.
- Una boleta tiene muchos detalles; cada detalle pertenece a una boleta.
- Un producto puede aparecer en muchos detalles; cada detalle referencia un producto.

El refresh token no se guarda en una tabla adicional: solo su hash y expiración se guardan en `usuario`. Las imágenes son archivos de `Imagenes/`; MySQL almacena sus nombres, no los archivos.

## 8. Integración con el frontend

El frontend usa React Router y un cliente común en `interfaz/servicioApi.js`. La URL se puede cambiar con `VITE_API_BASE_URL`; por defecto es `http://localhost:8081`. El cliente añade `Authorization: Bearer ...`, gestiona errores y, ante un `401`, intenta renovar la sesión una vez. Si el refresh falla, elimina la sesión y dirige al login.

La capa `interfaz/datos/DatosTienda.js` consume los DTOs en español y los adapta a las propiedades que usan las vistas. `localStorage` conserva solamente la sesión (`sake_auth`) y el carrito temporal (`cart`); catálogo, categorías, usuarios y boletas no se simulan allí.

| Endpoint | Pantalla/flujo actual | Cómo se usa |
|---|---|---|
| `POST /api/v1/auth/register` | Registro | Envía nombre, correo, contraseña y teléfono opcional. El backend asigna `CLIENTE`; la pantalla luego ofrece iniciar sesión. |
| `POST /api/v1/auth/login` | Login | Valida credenciales, guarda la respuesta de sesión y redirige según rol. |
| `POST /api/v1/auth/refresh` | Peticiones protegidas desde cualquier pantalla | Lo llama automáticamente el cliente API al recibir `401`; rota access y refresh token. |
| `POST /api/v1/auth/logout` | Cerrar sesión en navegación y paneles | Revoca el refresh token y borra la sesión del navegador. |
| `GET /api/v1/productos` | Inicio, catálogo, categoría, detalle, carrito y panel de productos | La respuesta alimenta las tarjetas, los datos de detalle y el inventario mostrado. |
| `GET /api/v1/productos/{id}` | API disponible; no es la lectura habitual de las vistas React | La tienda carga el catálogo con el endpoint de lista y busca el producto en memoria. Se puede consultar individualmente desde Swagger. |
| `POST /api/v1/productos` | Panel ADMIN → Productos → Nuevo producto | Envía datos de producto y la categoría elegida. |
| `PUT /api/v1/productos/{id}` | Panel ADMIN → Productos → Editar | Actualiza el producto en el backend. |
| `DELETE /api/v1/productos/{id}` | Panel ADMIN → Productos | Elimina el producto después de confirmar. |
| `GET /api/v1/categorias` | Inicio, categorías, filtros, formularios de producto y panel de categorías | Muestra colecciones y opciones de categoría. |
| `GET /api/v1/categorias/{id}` | API disponible; las vistas cargan la lista | Para consulta individual desde Swagger o integraciones futuras. |
| `POST /api/v1/categorias` | Panel ADMIN → Categorías → Nueva categoría | Crea una categoría. |
| `PUT /api/v1/categorias/{id}` | Panel ADMIN → Categorías → Editar | Actualiza sus datos. |
| `DELETE /api/v1/categorias/{id}` | Panel ADMIN → Categorías | Intenta eliminar; el backend puede responder `409` si hay productos asociados. |
| `GET /api/v1/usuarios` | Panel ADMIN → Usuarios | Carga la lista de usuarios, sin contraseñas. |
| `GET /api/v1/usuarios/{id}` | API disponible; el panel actual carga la lista | Consulta individual disponible en la API/Swagger. |
| `POST /api/v1/usuarios` | Panel ADMIN → Usuarios → Nuevo usuario | Crea una cuenta administrativa con rol elegido. |
| `PUT /api/v1/usuarios/{id}` | Panel ADMIN → Usuarios → Editar | Actualiza cuenta; contraseña vacía significa conservar la existente. |
| `DELETE /api/v1/usuarios/{id}` | API disponible; el panel actual no presenta botón de eliminación | Operación administrativa disponible desde API/Swagger. |
| `GET /api/v1/boletas` | Panel ADMIN/VENDEDOR → Boletas; CLIENTE → Mis compras | El backend devuelve todas a ADMIN/VENDEDOR y solo propias a CLIENTE. |
| `GET /api/v1/boletas/{id}` | Confirmación de compra si se vuelve a cargar la página; consulta individual disponible | Recupera la boleta por ID respetando la propiedad del cliente. El panel de boletas usa la lista ya cargada para abrir el detalle. |
| `POST /api/v1/boletas` | Finalizar la compra como CLIENTE | Envía únicamente `usuarioId`, `productoId` y `cantidad`; la respuesta contiene precios y total calculados por servidor. |
| `PUT /api/v1/boletas/{id}` | API disponible; el panel actual consulta boletas, no las edita | Actualización administrativa disponible desde API/Swagger. |
| `DELETE /api/v1/boletas/{id}` | API disponible; el panel actual consulta boletas, no las elimina | Eliminación administrativa disponible desde API/Swagger; restaura stock cuando corresponde. |

### Recorrido de una compra

1. La tienda consulta `GET /api/v1/productos` y presenta el catálogo. El cliente agrega al carrito; el carrito se guarda temporalmente en el navegador.
2. Para pagar, el cliente inicia sesión. El frontend envía su token y, si era necesario, vuelve al checkout tras el login.
3. La pantalla para finalizar la compra envía `POST /api/v1/boletas` con el ID de cliente y las cantidades. No envía precios.
4. El backend valida usuario y productos, obtiene precios actuales de MySQL, revisa y descuenta stock, calcula subtotales/total y persiste boleta y detalles.
5. El frontend muestra la respuesta emitida por el servidor y actualiza el catálogo. Si el servidor falla, muestra el error y no simula una compra.

Las imágenes se solicitan desde `/Imagenes/<archivo>`. El build de Vite copia la carpeta `Imagenes/` a `dist/`; la última compilación verificada incluyó los 138 archivos existentes.

## 9. Pruebas y resultados

Resultados de la etapa 4, ejecutados el 22 de noviembre de 2026:

| Suite | Comando | Resultado |
|---|---|---|
| Backend JUnit/Mockito | `.\gradlew.bat test` desde `backend\` | 14 pruebas ejecutadas; 14 correctas, 0 fallos, 0 errores. |
| Frontend Karma/Jasmine | `npm.cmd test` desde la raíz | 15 pruebas ejecutadas; 15 correctas. Karma usó Edge Headless en este equipo. |
| Build frontend | `npm.cmd run build` | Correcto; `dist/Imagenes/` contiene 138 archivos. |

Las pruebas cubren autenticación y refresh, cálculo de boletas y stock, permisos HTTP `401`/`403`, login y rutas por rol, cliente API, checkout y rutas de imágenes.

## 10. Marcadores para capturas

> **Captura 1 — Swagger UI:** pegar una imagen de `http://localhost:8081/swagger-ui/index.html` mostrando los grupos de endpoints.  
> **Nota:** ocultar cualquier token real.

> **Captura 2 — Authorize con JWT:** pegar una imagen de Swagger con una petición autenticada autorizada.  
> **Nota:** difuminar el access token y no mostrar credenciales.

> **Captura 3 — Catálogo público:** pegar una imagen del catálogo cargado desde el backend sin iniciar sesión.  
> **Nota:** mostrar productos e imágenes.

> **Captura 4 — Compra y boleta:** pegar imágenes del resumen de compra y de la boleta creada.
> **Nota:** señalar que el total se calcula en el servidor.

> **Captura 5 — Panel ADMIN:** pegar una imagen del panel con las opciones de administración.  
> **Nota:** no incluir datos personales reales.

> **Captura 6 — Panel VENDEDOR:** pegar una imagen donde se vean únicamente productos y boletas.  
> **Nota:** puede acompañarse con la redirección al intentar abrir una ruta no permitida.

