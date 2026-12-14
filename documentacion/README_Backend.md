# README — Backend SAKE D. BINKS

API REST independiente del frontend. Este proyecto se puede publicar en un repositorio separado.

## Tecnologías

- Java 17.
- Spring Boot 3.5.7.
- Gradle Wrapper.
- MySQL 8.
- Spring Security, JWT, BCrypt y Springdoc OpenAPI.

## Requisitos

- Java 17 en `PATH`.
- MySQL 8 activo en `localhost:3307` (o Docker Desktop para iniciarlo con Compose).
- PowerShell.

La conexión apunta a `casa_neroli_perfumes`, creada automáticamente si MySQL permite `createDatabaseIfNotExist`. Es independiente de `sake_tienda2` (tienda de ropa). Hibernate mantiene las tablas con `spring.jpa.hibernate.ddl-auto=update`. Desde la raíz del proyecto, `.\iniciar-tienda.ps1` inicia MySQL en Docker y luego ejecuta el backend; para el uso local crea una clave JWT temporal en cada inicio.

## Variables de entorno

El script de inicio asigna credenciales de demostración locales si no están definidas. Para usar otras credenciales, asígnalas en el entorno antes de iniciar:

```powershell
$env:DB_USERNAME = "usuario_mysql"
$env:DB_PASSWORD = "contraseña_mysql"
```

Genera una clave JWT Base64 aleatoria de 32 bytes o más:

```powershell
$bytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
$rng.Dispose()
```

Mantén la misma clave entre reinicios para no invalidar tokens antes de su vencimiento. Si deseas guardarla en las variables de entorno del usuario Windows:

```powershell
[Environment]::SetEnvironmentVariable("JWT_SECRET", $env:JWT_SECRET, "User")
```

Abre una terminal nueva después de establecer variables persistentes.

## Ejecutar

Desde la carpeta `backend`:

```powershell
.\gradlew.bat bootRun
```

- API: `http://localhost:8081`
- Swagger: `http://localhost:8081/swagger-ui/index.html`
- OpenAPI JSON: `http://localhost:8081/api-docs`

Detén la aplicación con `Ctrl+C`.

## Datos de demostración opcionales

### Catálogo

Para cargar cuatro categorías y 28 productos cuando todavía no existan categorías ni productos:

```powershell
$env:DEMO_CATALOG_ENABLED = "true"
```

Las imágenes deben existir en `..\Imagenes` al iniciar desde `backend`. La variable `DEMO_CATALOG_IMAGE_DIRECTORY` permite indicar otra carpeta. La aplicación valida los nombres de archivo, incluyendo mayúsculas.

### Usuarios

Las cuentas se crean únicamente al habilitar la opción y configurar las tres contraseñas:

```powershell
$env:DEMO_USERS_ENABLED = "true"
$env:DEMO_ADMIN_PASSWORD = "elige_una_clave_de_8_a_72_caracteres"
$env:DEMO_SELLER_PASSWORD = "elige_otra_clave"
$env:DEMO_CUSTOMER_PASSWORD = "elige_otra_clave"
```

Correos:

- `admin@sake.test` — `ADMIN`.
- `vendedor@sake.test` — `VENDEDOR`.
- `cliente@sake.test` — `CLIENTE`.

No hay contraseñas predeterminadas. Si una cuenta ya existe con el rol esperado, el inicializador no cambia su contraseña.

## API y seguridad

Todos los recursos de negocio están versionados bajo `/api/v1`.

- `GET /api/v1/productos` y `GET /api/v1/categorias` son públicos.
- Registro, login y refresh son públicos.
- El resto requiere un access token JWT.
- `ADMIN` tiene permisos administrativos completos.
- `VENDEDOR` puede consultar productos y boletas.
- `CLIENTE` puede consultar catálogo y operar con sus propias boletas.
- Las contraseñas usan BCrypt y nunca aparecen en respuestas.
- Access token: 15 minutos. Refresh token: 7 días, de un solo uso y rotado al renovar.

La lista completa de métodos, ejemplos, roles, respuestas y modelo de datos está en [APIs e Integración](./APIs_e_Integracion.md).

## Pruebas

Desde `backend`:

```powershell
.\gradlew.bat test
```

Las pruebas unitarias y de seguridad no requieren iniciar MySQL. En la versión documentada pasaron 14 de 14.

## Modelo

La base incluye cinco tablas: `usuario`, `categoria`, `producto`, `boleta` y `detalle_boleta`. El hash y la expiración del refresh se guardan en `usuario`; no se agrega una tabla de tokens.

