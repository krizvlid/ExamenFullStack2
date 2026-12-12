# Manual de usuario

**Proyecto:** SAKE D. BINKS  
**Versión:** 1.0  
**Fecha:** 22 de noviembre de 2026

## 1. Introducción

SAKE D. BINKS permite consultar una tienda de moda, registrarse, iniciar sesión y emitir boletas de compra. Según el rol, el usuario puede acceder a la tienda, consultar productos y boletas o administrar el catálogo y las cuentas.

La tienda y el backend se ejecutan localmente. El checkout crea una boleta en el sistema, calcula su total usando los precios del servidor y descuenta el stock. **Esta versión no se conecta a una pasarela de pago ni cobra una tarjeta.**

## 2. Requisitos

- Windows con PowerShell.
- Java 17.
- MySQL 8 activo en `localhost:3306`.
- Node.js 18 o superior.
- Google Chrome o Microsoft Edge para ejecutar Karma en modo headless.
- Variables de entorno de conexión MySQL y una clave JWT. No guardarlas en archivos del proyecto.

## 3. Instalación e inicio

### 3.1 Preparar y ejecutar el backend

Abre PowerShell, define las credenciales de MySQL y una clave JWT Base64 aleatoria de al menos 32 bytes. Ejemplo para generar una clave nueva:

```powershell
$bytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
$rng.Dispose()
```

Asigna las credenciales de tu instalación en esa misma terminal, sin incluirlas en archivos del proyecto:

```powershell
$env:DB_USERNAME = "tu_usuario_mysql"
$env:DB_PASSWORD = "tu_contraseña_mysql"
```

La clave debe mantenerse igual entre reinicios. Para guardarla como variable de entorno del usuario de Windows (no en el repositorio):

```powershell
[Environment]::SetEnvironmentVariable("JWT_SECRET", $env:JWT_SECRET, "User")
```

Define `DB_USERNAME` y `DB_PASSWORD` en el entorno de la terminal. Después inicia el backend:

```powershell
Set-Location "C:\Proyectos FT2\EVA01\backend"
.\gradlew.bat bootRun
```

La aplicación escucha en `http://localhost:8081` y crea la base `sake_tienda2` si no existe. Swagger está en `http://localhost:8081/swagger-ui/index.html`.

Si quieres cargar el catálogo de demostración cuando aún no existen categorías ni productos, antes de ejecutar la API configura:

```powershell
$env:DEMO_CATALOG_ENABLED = "true"
```

La carga crea cuatro categorías y 28 productos. Las imágenes se leen desde `..\Imagenes` al ejecutar desde la carpeta `backend`.

### 3.2 Preparar y ejecutar el frontend

Abre otra terminal PowerShell:

```powershell
Set-Location "C:\Proyectos FT2\EVA01"
npm.cmd install
$env:VITE_API_BASE_URL = "http://localhost:8081"
npm.cmd run dev
```

Abre `http://localhost:5173`. Si no defines `VITE_API_BASE_URL`, se utiliza `http://localhost:8081`. Para detener cualquiera de los dos procesos, vuelve a su terminal y pulsa `Ctrl+C`.

## 4. Registro e inicio de sesión

### Registro público

1. En la tienda, abre **Registro**.
2. Ingresa nombre, correo, una contraseña de 8 a 72 caracteres y, opcionalmente, teléfono.
3. Envía el formulario.
4. Cuando la pantalla confirme el registro, abre **Iniciar sesión**.

El backend asigna siempre el rol `CLIENTE`. El formulario no permite solicitar rol de vendedor o administrador.

### Inicio de sesión

1. Ingresa tu correo y contraseña.
2. Si las credenciales son correctas, el sistema conserva la sesión al recargar la página.
3. Un CLIENTE vuelve a la tienda o al checkout desde el que inició sesión.
4. ADMIN y VENDEDOR llegan al panel correspondiente a su rol.

Las cuentas de demostración no tienen contraseñas predeterminadas. Solo existen si se habilitan al iniciar el backend con `DEMO_USERS_ENABLED=true` y se definen `DEMO_ADMIN_PASSWORD`, `DEMO_SELLER_PASSWORD` y `DEMO_CUSTOMER_PASSWORD` como variables de entorno. Sus correos son:

- `admin@sake.test` — `ADMIN`.
- `vendedor@sake.test` — `VENDEDOR`.
- `cliente@sake.test` — `CLIENTE`.

Utiliza las contraseñas que se hayan configurado en el entorno, no contraseñas de demostración antiguas.

## 5. Funciones para CLIENTE

### Tienda y carrito

- Inicio, catálogo, categorías y detalle de producto se pueden consultar sin sesión.
- En el detalle se muestran precio, imágenes, tallas y stock disponible.
- Se pueden agregar artículos al carrito y ajustar o quitar cantidades.
- El carrito se conserva temporalmente en el navegador; catálogo, precios y stock provienen del backend.

### Checkout y boletas propias

1. Abre el carrito y pulsa **Proceder al pago**.
2. Si no has iniciado sesión, ingresa y volverás al checkout.
3. Revisa el resumen y confirma la compra.
4. La API calcula el total y verifica el stock. Si no alcanza, muestra el error y no emite la boleta.
5. La pantalla muestra el número, el estado `EMITIDA` y el total devuelto por el backend.
6. En el área **Mis compras** puedes consultar las boletas de tu cuenta.

La boleta no representa un cobro externo; esta versión no incluye integración con tarjetas, correo de confirmación ni una pasarela de pago.

### Mi cuenta

CLIENTE puede consultar su perfil y su historial de compras. Los datos del perfil se muestran como lectura; la API actual no ofrece una operación para que el cliente los edite.

## 6. Funciones para VENDEDOR

Al iniciar sesión se abre el panel del vendedor. El menú contiene únicamente:

- **Productos:** consultar el listado y abrir el detalle de un producto.
- **Órdenes / Boletas:** consultar las boletas y abrir su detalle.

El vendedor no puede crear, editar o eliminar productos, categorías, usuarios ni boletas. Si escribe manualmente una ruta no permitida, el frontend lo redirige y el backend también valida el rol.

## 7. Funciones para ADMIN

ADMIN tiene acceso al panel completo:

- **Dashboard:** indicadores de productos, usuarios, boletas y ventas.
- **Productos:** listar, ver detalle, crear, editar y eliminar. En el formulario se ingresan SKU, categoría, precio, stock, tallas, color, descripción, imagen principal y galería.
- **Categorías:** listar, crear, editar y eliminar. Una categoría con productos asociados no se puede borrar.
- **Usuarios:** listar, crear y editar cuentas/roles; una contraseña vacía al editar conserva la existente. Las contraseñas nunca se muestran.
- **Boletas:** listar y consultar el detalle.
- **Reportes:** revisar indicadores de productos, stock y boletas.
- **Perfil:** consultar la identidad de la sesión.

La API también incluye `PUT` y `DELETE` para boletas y `DELETE` para usuarios; el panel actual no presenta esos botones. Esas operaciones administrativas se pueden consultar/probar desde Swagger.

## 8. Errores habituales

| Mensaje/código | Qué hacer |
|---|---|
| No se puede conectar al backend | Verifica que `bootRun` siga activo en el puerto 8081. |
| `401 Unauthorized` | Inicia sesión. Si el refresh token venció, vuelve a autenticarte. |
| `403 Forbidden` | La cuenta no tiene el rol requerido para esa operación. |
| `404 Not Found` | Revisa que el producto, categoría, usuario o boleta exista. |
| `409 Conflict` | Revisa duplicados o stock disponible. |
| Validación `400` | Completa campos obligatorios y revisa formatos y cantidades. |

## 9. Marcadores para capturas

> **Captura 1 — Inicio de la tienda:** pegar la pantalla inicial con las colecciones.  
> **Nota:** mostrar que el catálogo abre sin iniciar sesión.

> **Captura 2 — Catálogo y filtros:** pegar la lista de productos con una categoría seleccionada.  
> **Nota:** incluir una imagen real del catálogo.

> **Captura 3 — Detalle de producto:** pegar el detalle con imagen, talla y stock.  
> **Nota:** no editar el producto durante la captura.

> **Captura 4 — Carrito:** pegar el carrito con cantidades y resumen.  
> **Nota:** ocultar información personal si aparece.

> **Captura 5 — Login:** pegar el formulario de inicio de sesión.  
> **Nota:** no mostrar la contraseña ni el token.

> **Captura 6 — Registro CLIENTE:** pegar el formulario o el mensaje de registro exitoso.  
> **Nota:** el rol se asigna automáticamente.

> **Captura 7 — Checkout y boleta:** pegar el resumen y la boleta emitida.  
> **Nota:** explicar que la boleta no procesa un pago externo.

> **Captura 8 — Mis compras CLIENTE:** pegar el historial de boletas propias.  
> **Nota:** usar una cuenta de prueba.

> **Captura 9 — Vista VENDEDOR:** pegar su menú de productos y boletas.  
> **Nota:** deben verse solo esas dos opciones.

> **Captura 10 — Detalle de producto para VENDEDOR:** pegar la vista de lectura.  
> **Nota:** no deben aparecer controles de edición o eliminación.

> **Captura 11 — Panel ADMIN:** pegar el menú completo del administrador.  
> **Nota:** no mostrar datos reales de personas.

> **Captura 12 — CRUD de productos/categorías:** pegar un formulario o una lista del panel.  
> **Nota:** mostrar una operación realizada con datos de prueba.

> **Captura 13 — Administración de usuarios y boletas:** pegar una lista y un detalle.  
> **Nota:** las respuestas no deben mostrar contraseñas ni tokens.

> **Captura 14 — Restricción por rol:** pegar una redirección al intentar abrir una ruta no permitida.  
> **Nota:** usar una cuenta VENDEDOR o CLIENTE.

