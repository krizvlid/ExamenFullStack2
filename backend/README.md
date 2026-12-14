# Backend SAKE D. BINKS

API REST independiente del frontend. Usa Java 17, Spring Boot, Gradle y MySQL 8.

## Requisitos

- Java 17 instalado y disponible en `PATH`.
- MySQL 8 funcionando en `localhost:3306`.
- En PowerShell, definir las variables de entorno antes de iniciar la API:

```powershell
$env:DB_USERNAME = "tu_usuario_mysql"
$env:DB_PASSWORD = "tu_contraseña_mysql"
```

No escribas las credenciales en este README ni en archivos del proyecto. Define también una clave JWT aleatoria (32 bytes o más, codificada como Base64) en la sesión de PowerShell:

```powershell
$bytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
$rng.Dispose()
```

La clave debe mantenerse igual entre reinicios para que sigan vigentes los access tokens emitidos. Para guardarla en las variables de entorno de tu usuario de Windows (no en el repositorio), ejecuta después de generarla:

```powershell
[Environment]::SetEnvironmentVariable("JWT_SECRET", $env:JWT_SECRET, "User")
```

Abre una terminal nueva después de establecer una variable persistente. La conexión crea la base `sake_tienda2` si no existe; Hibernate crea y actualiza las tablas de esta etapa.

## Ejecutar

Desde PowerShell, ubicado en esta carpeta:

```powershell
.\gradlew.bat bootRun
```

La API escucha en `http://localhost:8081`. Documentación interactiva: `http://localhost:8081/swagger-ui/index.html`.

Para detenerla, usa `Ctrl+C` en la misma terminal.

## Catálogo de demostración

Activado por defecto. Al iniciar, carga cuatro categorías y los 28 productos de demostración (incluidos sus nombres y notas aromáticas) y actualiza los registros que ya existan con el mismo SKU. Para desactivarlo, configura antes de iniciar:

```powershell
$env:DEMO_CATALOG_ENABLED = "false"
```

Las imágenes deben existir en `..\Imagenes` al ejecutar desde `backend`. Puedes configurar otra carpeta con `DEMO_CATALOG_IMAGE_DIRECTORY`. El proceso valida cada nombre de archivo, incluyendo mayúsculas, y falla al iniciar si falta una imagen.

## Autenticación y roles

- `POST /api/v1/auth/register`: registro público; siempre crea un usuario `CLIENTE`.
- `POST /api/v1/auth/login`: correo y contraseña; responde con access token JWT (15 minutos) y refresh token (7 días).
- `POST /api/v1/auth/refresh`: acepta el refresh token anterior y lo reemplaza por uno nuevo. El anterior solo se puede usar una vez; en la base solo se conserva su hash.
- `POST /api/v1/auth/logout`: requiere access token y revoca el refresh token guardado.

Las lecturas `GET /api/v1/productos` y `GET /api/v1/categorias`, junto con `POST /api/v1/contacto`, son públicas. La lectura `GET /api/v1/contacto` requiere rol `ADMIN`; el resto de recursos requiere access token. `ADMIN` tiene acceso completo; `VENDEDOR` puede leer productos y boletas; `CLIENTE` puede leer catálogo y crear/consultar solo sus propias boletas. Una cuenta sin permiso recibe `403`; una petición protegida sin token válido recibe `401`. Swagger tiene el botón **Authorize**; pega el access token sin escribir `Bearer `.

### Usuarios de demostración opcionales

Se crean únicamente cuando `DEMO_USERS_ENABLED=true` y la base de usuarios está vacía para esas cuentas. Define contraseñas propias de 8 a 72 caracteres antes de iniciar la API:

```powershell
$env:DEMO_USERS_ENABLED = "true"
$env:DEMO_ADMIN_PASSWORD = "elige_una_clave"
$env:DEMO_SELLER_PASSWORD = "elige_otra_clave"
$env:DEMO_CUSTOMER_PASSWORD = "elige_otra_clave"
```

Los correos son `admin@sake.test`, `vendedor@sake.test` y `cliente@sake.test`, con roles `ADMIN`, `VENDEDOR` y `CLIENTE`. Las contraseñas no tienen valores predeterminados ni se imprimen; al usuario existente no se le cambia la contraseña automáticamente.

## Recursos principales

- `GET/POST /api/v1/productos`, `GET/PUT/DELETE /api/v1/productos/{id}`
- `GET/POST /api/v1/categorias`, `GET/PUT/DELETE /api/v1/categorias/{id}`
- `GET/POST /api/v1/usuarios`, `GET/PUT/DELETE /api/v1/usuarios/{id}`
- `GET/POST /api/v1/boletas`, `GET/PUT/DELETE /api/v1/boletas/{id}`
- `POST /api/v1/contacto` (público) y `GET /api/v1/contacto` (ADMIN)

Las altas devuelven `201`, las eliminaciones `204` y las respuestas de error contienen estado, mensaje y detalles de validación. Las contraseñas se guardan usando BCrypt y nunca aparecen en las respuestas.

## Modelo de datos

El esquema contiene las tablas `usuario`, `categoria`, `producto`, `boleta`, `detalle_boleta` y `mensaje_contacto`. El hash y la expiración del refresh token se guardan en la tabla `usuario`. Los mensajes del formulario se conservan en `mensaje_contacto` y solo ADMIN puede consultarlos.
