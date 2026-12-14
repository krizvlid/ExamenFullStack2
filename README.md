# CASA NÉROLI

Tienda de perfumería migrada a React para EP2 DSY1104. El repositorio conserva también
la versión original en HTML, CSS y JavaScript como referencia visual.

## Estructura

```text
.
├── index.html                 # Entrada de Vite para la aplicación React
├── interfaz/
│   ├── componentes/            # Componentes compartidos por área
│   │   ├── administracion/
│   │   ├── autenticacion/
│   │   ├── carrito/
│   │   ├── estructura/
│   │   └── escaparate/
│   ├── datos/                  # Datos y persistencia local
│   ├── paginas/                 # Páginas de tienda y administración
│   │   ├── administracion/
│   │   └── categorias/
│   ├── estilos/                # Estilos globales de React
│   ├── Aplicacion.jsx          # Rutas
│   └── principal.jsx           # Montaje de React
├── pruebas/                    # Pruebas y utilidades
├── Imagenes/                  # Imágenes usadas por ambas versiones
├── css/                       # Estilos de páginas antiguas
├── js/                        # Scripts de páginas antiguas
├── vite.config.js
├── karma.conf.cjs
└── iniciar-tienda.ps1          # Inicio local de la tienda
```

`index.html` es la entrada de la tienda React que sirve Vite. Las antiguas
páginas HTML de catálogos y detalle de ropa se eliminaron; las páginas HTML
restantes redirigen a sus equivalentes de la tienda de perfumes.

## Comandos

```sh
npm install
npm run dev
npm test
npm run build
npm run preview
```

## Iniciar la tienda con MySQL en otra PC (Windows)

Instala Java 17 y, en la otra PC, instala Docker Desktop o inicia MySQL 8 local
en el puerto 3306. Desde PowerShell, en la carpeta del proyecto, ejecuta:

```powershell
.\iniciar-tienda.ps1
```

El script inicia MySQL 8 en Docker si Docker está disponible; si no, usa MySQL
local en el puerto 3306. Crea/usa la base independiente
`casa_neroli_perfumes` y luego arranca el servidor. Al primer inicio se cargan
las categorías y productos de demostración. Con Docker, la información persiste
en el volumen `casa_neroli_perfumes_data`; `sake_tienda2` no se modifica.

En otra terminal, inicia la interfaz:

```powershell
npm install
npm run dev
```

Para desarrollo local las credenciales de MySQL incluidas son solo valores de
demostración. Configura credenciales propias mediante las variables de entorno
`DB_USERNAME`, `DB_PASSWORD` y `MYSQL_ROOT_PASSWORD` antes de usarlo fuera de
desarrollo.

`dist/`, `coverage/`, `.vite/` y `node_modules/` son carpetas generadas o
instaladas localmente; no contienen el código fuente que se debe editar.

## Datos de demostración

- Administrador: `admin` / `123`
- Vendedor: `vendedor` / `123`
- Usuario o cliente: `cliente` / `123` o `usuario` / `123`

Estas cuentas demo se crean automáticamente al iniciar el proyecto en desarrollo.
