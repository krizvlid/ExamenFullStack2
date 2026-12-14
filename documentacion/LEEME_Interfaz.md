# Guía de la interfaz — SAKE D. BINKS

Aplicación React/Vite para la tienda y sus paneles. La interfaz obtiene catálogo, categorías, usuarios y boletas desde la API Spring Boot; no incluye inicios de sesión de demostración locales ni compras simuladas.

## Requisitos

- Node.js 18 o superior.
- npm disponible como `npm.cmd` en PowerShell.
- Servidor activo en `http://localhost:8081` para cargar datos.
- Google Chrome o Microsoft Edge para Karma Headless.

## Instalación y configuración

Desde la raíz del proyecto:

```powershell
npm.cmd install
$env:VITE_API_BASE_URL = "http://localhost:8081"
```

`VITE_API_BASE_URL` es opcional: si no se define, el frontend usa `http://localhost:8081`. La configuración se incorpora al iniciar Vite o compilar.

## Ejecutar en desarrollo

```powershell
npm.cmd run dev
```

Abre `http://localhost:5173`. Detén el servidor con `Ctrl+C`.

El servidor permite CORS para `http://localhost:5173`. Si cambias el origen de Vite, debes ajustar la configuración CORS del servidor.

## Compilar

```powershell
npm.cmd run build
```

El resultado queda en `dist/`. El build copia la carpeta `Imagenes/` a `dist/Imagenes/` para que las rutas de imágenes funcionen en producción.

## Sesión y datos

- `interfaz/servicioApi.js` centraliza solicitudes, tokens de acceso y renovación, errores y reintentos.
- La sesión se conserva bajo `sake_auth` en `localStorage`.
- El carrito temporal se conserva bajo `cart`.
- Productos, categorías, usuarios y boletas se cargan desde el servidor.
- Si expira el token de acceso, el cliente intenta renovar la sesión. Si falla la renovación, borra la sesión y dirige al inicio de sesión.
- La tienda y el catálogo son públicos. Finalizar la compra requiere una sesión de CLIENTE.

## Cuentas de prueba

La interfaz no trae claves de demostración locales. Las cuentas disponibles son creadas opcionalmente por el servidor cuando `DEMO_USERS_ENABLED=true` y se establecen estas variables:

- `DEMO_ADMIN_PASSWORD` para `admin@sake.test`.
- `DEMO_SELLER_PASSWORD` para `vendedor@sake.test`.
- `DEMO_CUSTOMER_PASSWORD` para `cliente@sake.test`.

Las contraseñas se definen por entorno, deben tener de 8 a 72 caracteres y no tienen valores predeterminados. Consulta [Guía del servidor](./README_Backend.md) para configurarlas. No uses las credenciales `admin/123` o `cliente/123` que aparecen en documentación antigua; ya no corresponden al inicio de sesión actual.

## Pruebas

```powershell
npm.cmd test
```

La suite usa Karma y Jasmine, corre en modo headless y termina al finalizar. En Windows, `karma.conf.cjs` selecciona Edge si Chrome no está instalado. Para volver a compilar manualmente:

```powershell
npm.cmd run build
```

En la versión documentada pasaron 15 de 15 pruebas frontend.

