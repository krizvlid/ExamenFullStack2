# Guion breve para la presentación

**Proyecto:** SAKE D. BINKS  
**Versión:** 1.0  
**Fecha:** 22 de noviembre de 2026

## 1. Backend y base de datos

> “El backend está hecho con Java 17 y Spring Boot. Se organiza en controladores, servicios y repositorios: el controlador recibe la petición, el servicio aplica las reglas y el repositorio trabaja con MySQL. La base independiente `casa_neroli_perfumes` tiene cinco tablas conectadas: usuarios, categorías, productos, boletas y detalles de boleta.”

Punto para explicar: el precio de la boleta se vuelve a leer de MySQL. El navegador no puede decidir el total.

## 2. API REST y Swagger

> “El frontend y el backend se comunican mediante una API REST que intercambia JSON. Las rutas están versionadas bajo `/api/v1`. Swagger permite ver, probar y documentar las operaciones en `/swagger-ui/index.html`.”

Punto para mostrar: un `GET` público del catálogo y una operación protegida con el botón **Authorize**.

## 3. Integración

> “React carga productos y categorías desde el backend. Al confirmar una compra envía el usuario, los productos y las cantidades. El backend calcula precios y total, valida stock y responde con la boleta. Si falla la API, el frontend informa el error; no inventa una compra.”

Punto para aclarar: la versión emite boletas, pero no se conecta a una pasarela de pago ni cobra una tarjeta.

## 4. JWT y roles

> “Al iniciar sesión, el backend entrega un access token JWT que dura 15 minutos y un refresh token que dura siete días. El refresh se rota cada vez que se usa. ADMIN administra; VENDEDOR solo consulta productos y boletas; CLIENTE compra y consulta sus propias boletas.”

Punto para demostrar: `401` significa falta de autenticación; `403` significa que la cuenta no tiene permiso.

## 5. Sesión del frontend

> “El cliente API agrega el token a las solicitudes. Si el access token ya venció, intenta renovarlo con el refresh token. Si no se puede renovar, elimina la sesión y manda al login. La sesión sobrevive a recargar la página.”

Punto para aclarar: solo la sesión y el carrito temporal se guardan en `localStorage`; los datos de negocio vienen del backend.

## 6. Restricciones por rol

> “Las rutas y menús del frontend se ajustan al rol, pero la seguridad real también está en el backend. Así, aunque alguien escriba una URL manualmente, el servidor vuelve a revisar el permiso.”

Demostración sugerida:

1. Abrir la tienda sin sesión.
2. Entrar al panel como VENDEDOR y mostrar solo productos y boletas.
3. Intentar abrir una ruta de administración y mostrar la redirección o el `403`.
4. Entrar como ADMIN y mostrar las opciones administrativas.

## 7. Pruebas

> “Verifiqué el cálculo de boletas, stock, autenticación, refresh, errores y permisos. También probé login, rutas por rol, cliente API, checkout y rutas de imágenes en el frontend.”

Resultados de la versión: backend **14/14** pruebas correctas; frontend **15/15** correctas; build frontend correcto con las **138 imágenes** incluidas.

