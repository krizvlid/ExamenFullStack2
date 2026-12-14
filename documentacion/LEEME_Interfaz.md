# README — Frontend SAKE D. BINKS

Aplicación React/Vite para la tienda y sus paneles. El frontend obtiene catálogo, categorías, usuarios y boletas desde la API Spring Boot; no incluye logins de demostración locales ni compras simuladas.

## Requisitos

- Node.js 18 o superior.
- npm disponible como `npm.cmd` en PowerShell.
- Backend activo en `http://localhost:8081` para cargar datos.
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

El backend permite CORS para `http://localhost:5173`. Si cambias el origen de Vite, debes ajustar la configuración CORS del backend.

## Compilar

```powershell
npm.cmd run build
```

El resultado queda en `dist/`. El build copia la carpeta `Imagenes/` a `dist/Imagenes/` para que las rutas de imágenes funcionen en producción.

## Sesión y datos

- `src/api.js` centraliza solicitudes, access token, refresh token, errores y reintentos.
- La sesión se conserva bajo `sake_auth` en `localStorage`.
- El carrito temporal se conserva bajo `cart`.
- Productos, categorías, usuarios y boletas se cargan desde el backend.
- Si expira el access token, el cliente intenta renovar la sesión. Si el refresh falla, borra la sesión y dirige al login.
- La tienda y el catálogo son públicos. Checkout requiere sesión de CLIENTE.

## Cuentas de prueba

El frontend no trae claves demo locales. Las cuentas disponibles son creadas opcionalmente por el backend cuando `DEMO_USERS_ENABLED=true` y se establecen estas variables:

- `DEMO_ADMIN_PASSWORD` para `admin@sake.test`.
- `DEMO_SELLER_PASSWORD` para `vendedor@sake.test`.
- `DEMO_CUSTOMER_PASSWORD` para `cliente@sake.test`.

Las contraseñas se definen por entorno, deben tener de 8 a 72 caracteres y no tienen valores predeterminados. Consulta [README Backend](./README_Backend.md) para configurarlas. No uses las credenciales `admin/123` o `cliente/123` que aparecen en documentación antigua del frontend; ya no corresponden al login actual.

## Pruebas

```powershell
npm.cmd test
```

La suite usa Karma y Jasmine, corre en modo headless y termina al finalizar. En Windows, `karma.conf.cjs` selecciona Edge si Chrome no está instalado. Para volver a compilar manualmente:

```powershell
npm.cmd run build
```

En la versión documentada pasaron 15 de 15 pruebas frontend.

