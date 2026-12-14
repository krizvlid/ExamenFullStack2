# Backend SAKE D. BINKS

API REST independiente del frontend. Usa Java 17, Spring Boot, Gradle y MySQL 8.

## Requisitos

- Java 17 instalado y disponible en `PATH`.
- MySQL 8 funcionando en `localhost:3307` (por ejemplo, con `docker compose up -d db` desde la raíz del proyecto).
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

Abre una terminal nueva después de establecer una variable persistente. La conexión crea la base `casa_neroli_perfumes` si no existe; está separada de `sake_tienda2`, usada por la tienda de ropa. Hibernate crea y actualiza las tablas de perfumería en la nueva base. Para iniciar la base y el backend juntos en Windows, ejecuta `.\iniciar-tienda.ps1` desde la raíz del proyecto.

## Ejecutar

Desde PowerShell, ubicado en esta carpeta:

```powershell
.\gradlew.bat bootRun
```

La API escucha en `http://localhost:8081`. Documentación interactiva: `http://localhost:8081/swagger-ui/index.html`.

Para detenerla, usa `Ctrl+C` en la misma terminal.

## Catálogo de demostración

Activado por defecto. Al iniciar, carga cinco categorías y los 30 productos de demostración (incluidos sus nombres y notas aromáticas) y actualiza los registros que ya existan con el mismo SKU. Para desactivarlo, configura antes de iniciar:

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

## Pagos con Transbank Webpay Plus

El checkout usa el SDK oficial de Transbank y parte en ambiente de integración. Al crear un pago, el backend obtiene el precio y el stock desde MySQL, reserva las unidades por 15 minutos, y redirige al comprador al formulario alojado por Transbank. La orden queda marcada como pagada solo después de validar la respuesta de Transbank. Si se cancela, se rechaza o vence, las unidades reservadas se liberan. Los datos de tarjeta no pasan por esta tienda ni se guardan en el navegador. El estado y el monto de una orden se pueden consultar en `GET /api/v1/pagos/transbank/orden/{buyOrder}`.

El ambiente de pruebas usa por defecto las credenciales de integración públicas de Transbank. Para probar, inicia MySQL y el backend como se indica arriba, y ejecuta el frontend con `npm run dev`. El endpoint público para crear una transacción es `POST /api/v1/pagos/transbank`; el navegador es redirigido a Transbank y el retorno se procesa en `/api/v1/pagos/transbank/retorno`.

Para producción, configura en el entorno del backend las credenciales entregadas por Transbank y URLs públicas HTTPS antes de iniciar la aplicación:

```powershell
$env:TRANSBANK_ENVIRONMENT = "production"
$env:TRANSBANK_COMMERCE_CODE = "tu_codigo_de_comercio"
$env:TRANSBANK_API_KEY = "tu_llave_privada"
$env:TRANSBANK_RETURN_URL = "https://api.tudominio.cl/api/v1/pagos/transbank/retorno"
$env:FRONTEND_URL = "https://www.tudominio.cl"
```

La llave de producción nunca debe exponerse al frontend ni guardarse en el repositorio. La URL de retorno debe ser accesible públicamente por el navegador del comprador; para desarrollo local, el valor predeterminado `http://localhost:8081` basta. Configura los datos reales del comercio y completa la validación comercial de Transbank antes de aceptar pagos reales.

## Modelo de datos

El esquema contiene las tablas `usuario`, `categoria`, `producto`, `boleta`, `detalle_boleta`, `mensaje_contacto` y `pago_transbank`. El hash y la expiración del refresh token se guardan en la tabla `usuario`. Los mensajes del formulario se conservan en `mensaje_contacto` y solo ADMIN puede consultarlos. Las órdenes de Transbank guardan el hash del token y los datos necesarios para confirmar el pago, nunca el token de pago en claro.

## Registro con Google y correo de compra

El botón oficial de Google Identity Services del registro crea automáticamente una cuenta `CLIENTE` (o inicia sesión en la cuenta existente) usando solo credenciales de Google verificadas en el backend. Configura un cliente OAuth de tipo aplicación web en Google Cloud y autoriza el origen del frontend (`http://localhost:5173` en desarrollo). Define el mismo Client ID público en el backend y frontend:

```powershell
$env:GOOGLE_CLIENT_ID = "tu_client_id.apps.googleusercontent.com"
$env:VITE_GOOGLE_CLIENT_ID = "tu_client_id.apps.googleusercontent.com"
```

Reinicia Vite después de definir `VITE_GOOGLE_CLIENT_ID`. En producción, agrega el dominio HTTPS real a los orígenes autorizados de Google. El Client ID no es una clave secreta; nunca pongas secretos OAuth en variables `VITE_*`.

El correo de compra se envía al email asociado a la orden solo después de que Transbank confirme el pago y la transacción de base de datos haya sido confirmada. Configura un servidor SMTP (por ejemplo, las credenciales SMTP de tu proveedor de correo) en el entorno del backend:

```powershell
$env:SMTP_HOST = "smtp.tu-proveedor.cl"
$env:SMTP_PORT = "587"
$env:SMTP_USERNAME = "tu_usuario_smtp"
$env:SMTP_PASSWORD = "tu_clave_smtp"
$env:SMTP_FROM = "ventas@tudominio.cl"
$env:SMTP_AUTH = "true"
$env:SMTP_STARTTLS = "true"
```

Si SMTP no está configurado o el proveedor rechaza el envío, el pago permanece confirmado; el error se registra en el log del backend para que pueda investigarse. No guardes contraseñas de Google ni de SMTP en el repositorio.
