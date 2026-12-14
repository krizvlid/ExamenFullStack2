# Actualización del ERS

**Proyecto:** SAKE D. BINKS  
**Versión propuesta:** 1.0  
**Fecha:** 22 de noviembre de 2026

## Nota sobre el ERS anterior

No se encontró un archivo ERS anterior en el repositorio. Por eso, esta actualización identifica las secciones que deben reemplazarse o agregarse por su nombre funcional, sin asignar números de sección que podrían no coincidir con el documento académico original. Se puede copiar cada bloque en la sección equivalente y ajustar su numeración.

## Secciones que deben actualizarse

1. Arquitectura y tecnologías.
2. Persistencia y modelo de datos.
3. Requisitos funcionales de catálogo, administración y emisión de boletas.
4. Autenticación y gestión de sesión.
5. Autorización y restricciones por rol.
6. Integración frontend/backend.
7. Requisitos no funcionales de seguridad, errores y despliegue local.

## Texto propuesto para reemplazar/agregar

### Arquitectura y tecnologías

El sistema SAKE D. BINKS se compone de una aplicación frontend desarrollada con React y Vite y una API REST independiente desarrollada con Java 17 y Spring Boot 3.5.7. El frontend se ejecuta en `http://localhost:5173` y la API en `http://localhost:8081`. La API expone recursos JSON versionados bajo `/api/v1` y se conecta a MySQL 8 en la base `casa_neroli_perfumes`, independiente de la base `sake_tienda2` de la tienda de ropa.

La API implementa capas de controladores, servicios, repositorios, entidades y DTOs. Los controladores reciben solicitudes HTTP, los servicios aplican reglas de negocio y los repositorios acceden a MySQL mediante JPA. Swagger/OpenAPI documenta las operaciones en `/swagger-ui/index.html`.

### Persistencia y modelo de datos

La base de datos contiene exactamente cinco tablas:

- `usuario`: datos de usuario, correo único, contraseña BCrypt, rol, fecha de creación y hash/expiración del refresh token.
- `categoria`: nombre, descripción e imagen de cada categoría.
- `producto`: SKU único, nombre, descripción, precio, stock, imagen principal, galería, tallas, color y referencia a categoría.
- `boleta`: cliente propietario, fecha, total y estado.
- `detalle_boleta`: producto, cantidad, precio unitario y subtotal de cada línea de una boleta.

Las relaciones son: categoría 1 a N producto; usuario 1 a N boleta; boleta 1 a N detalle; y producto 1 a N detalle. Las galerías y tallas se almacenan como listas JSON en columnas de texto de producto. Las imágenes se mantienen como archivos en `Imagenes/` y la base guarda sus nombres. El hash del refresh token se guarda en `usuario`; no existe una tabla adicional de tokens.

La aplicación crea `casa_neroli_perfumes` si no existe y Hibernate actualiza el esquema al iniciar. La carga del catálogo de demostración es opcional, se activa mediante `DEMO_CATALOG_ENABLED=true` y crea cinco categorías y 30 productos de demostración.

### Requisitos funcionales: catálogo, administración y boletas

El catálogo público debe mostrar productos, categorías, detalle, stock, imágenes y tallas sin exigir inicio de sesión. El frontend consume el backend como fuente de verdad; no mantiene catálogos, usuarios o boletas de demostración en almacenamiento local.

El rol ADMIN puede crear, consultar, modificar y eliminar productos y categorías. También puede administrar usuarios y boletas. Las respuestas de usuario no contienen contraseñas.

El checkout envía a la API el ID del usuario y las líneas de producto con sus cantidades. No envía precios ni un total calculado por el cliente. La API lee los precios desde MySQL, verifica el stock, calcula subtotales y total, descuenta inventario y guarda la boleta y sus detalles dentro de una transacción. Si un producto no existe o no tiene stock suficiente, la operación falla y no se presenta una compra simulada.

La implementación emite boletas, pero no integra una pasarela externa de pago ni realiza cargos a tarjetas. El estado de la boleta se maneja como `EMITIDA` o `ANULADA`.

### Autenticación y sesión

El registro público crea siempre un usuario con rol `CLIENTE`. Las contraseñas se almacenan con BCrypt. El login responde con un access token JWT de 15 minutos, un refresh token de 7 días y los datos públicos del usuario.

El refresh token es de un solo uso: al renovarlo, la API invalida el anterior y emite otro. En MySQL se guarda el hash del refresh token y su vencimiento. El logout revoca el refresh token asociado.

El frontend guarda la sesión actual —access token, refresh token y usuario— bajo la clave `sake_auth` de `localStorage` para conservarla al recargar la página. El cliente API agrega el access token a las solicitudes, intenta renovar automáticamente una respuesta `401` y, si la renovación falla, borra la sesión y dirige al login. El carrito temporal se conserva bajo la clave `cart`; el resto de datos del negocio se obtiene desde el backend.

### Autorización y restricciones por rol

| Rol | Requisitos de autorización |
|---|---|
| ADMIN | Acceso completo a las operaciones administrativas de productos, categorías, usuarios y boletas. |
| VENDEDOR | Solo puede consultar listas y detalles de productos y boletas. No puede administrar categorías, usuarios ni modificar datos. |
| CLIENTE | Puede consultar el catálogo público y crear/consultar únicamente sus propias boletas. No puede acceder al panel administrativo. |
| Público | Puede registrar una cuenta, iniciar sesión, renovar un refresh token válido y consultar productos/categorías mediante `GET`. |

Las solicitudes protegidas sin token válido responden `401 Unauthorized`. Una sesión válida con rol insuficiente responde `403 Forbidden`. El backend verifica además que un cliente cree y consulte únicamente boletas de su propio usuario.

### Integración frontend/backend

El frontend utiliza un único cliente API. Su URL se configura mediante `VITE_API_BASE_URL`, cuyo valor predeterminado es `http://localhost:8081`. El API acepta solicitudes CORS desde `http://localhost:5173`.

Las pantallas de inicio, productos, categorías y detalle consumen los endpoints públicos de productos y categorías. Las pantallas administrativas consumen los endpoints protegidos de productos, categorías, usuarios y boletas. El checkout consume `POST /api/v1/boletas`; el backend confirma la compra y el frontend muestra la respuesta emitida.

Las rutas de panel están restringidas en frontend además de la autorización del backend. VENDEDOR solo ve productos y boletas; CLIENTE no puede acceder al panel; ADMIN dispone del panel completo. La interfaz presenta errores claros para respuestas `400`, `401`, `403`, `404` y `409`.

### Requisitos no funcionales y configuración

Las credenciales de MySQL (`DB_USERNAME`, `DB_PASSWORD`), la clave JWT (`JWT_SECRET`) y las contraseñas de usuarios demo se suministran por variables de entorno; no se guardan en archivos del repositorio. La clave JWT debe ser Base64 válida y representar al menos 32 bytes.

La documentación OpenAPI debe estar disponible en Swagger UI. La carpeta de imágenes se debe servir durante desarrollo y copiar a `dist/` durante el build. Los mensajes de error deben ser comprensibles y no deben revelar contraseñas, hashes ni tokens.

## Criterios de aceptación actualizados

1. `GET /api/v1/productos` y `GET /api/v1/categorias` funcionan sin token.
2. Una solicitud protegida sin token responde `401`; una operación sin permiso por rol responde `403`.
3. El registro público siempre crea `CLIENTE`; las respuestas nunca exponen contraseñas.
4. El access token vence a los 15 minutos y el refresh token se rota al renovarse; un refresh usado no puede reutilizarse.
5. El total de una boleta coincide con los precios de MySQL y el backend rechaza stock insuficiente.
6. CLIENTE solo crea/consulta boletas propias; VENDEDOR es de solo lectura para productos y boletas; ADMIN dispone del CRUD administrativo.
7. El frontend continúa mostrando la tienda sin login, redirige al login para el checkout y usa la API sin fallback de compra local.
8. Las pruebas reportadas para esta versión pasan: backend 14/14, frontend 15/15; el build frontend incluye las 138 imágenes.

