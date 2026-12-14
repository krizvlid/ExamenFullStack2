# CASA NÉROLI

Tienda de perfumería migrada a React para EP2 DSY1104. El repositorio conserva también
la versión original en HTML, CSS y JavaScript como referencia visual.

## Estructura

```text
.
├── index.html                 # Entrada de Vite para la aplicación React
├── src/
│   ├── components/            # Componentes compartidos por área
│   │   ├── admin/
│   │   ├── cart/
│   │   ├── layout/
│   │   └── storefront/
│   ├── data/                  # Datos y persistencia local
│   ├── pages/                 # Páginas de tienda y administración
│   │   └── admin/
│   ├── styles/                # Estilos globales de React
│   ├── App.jsx                # Rutas
│   └── main.jsx               # Montaje de React
├── tests/                     # Pruebas y utilidades de test
├── Imagenes/                  # Imágenes usadas por ambas versiones
├── css/                       # Estilos de páginas legacy
├── js/                        # Scripts de páginas legacy
├── vite.config.js
├── karma.conf.cjs
└── contexto.md                # Requisitos y contexto de la evaluación
```

`index.html` es la entrada de la tienda React que sirve Vite. Las antiguas
páginas HTML de catálogos y detalle de ropa se eliminaron; las páginas HTML
legacy restantes redirigen a sus equivalentes de la tienda de perfumes.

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
`casa_neroli_perfumes` y luego arranca el backend. Al primer inicio se cargan
las categorías y productos de demostración. Con Docker, la información persiste
en el volumen `casa_neroli_perfumes_data`; `sake_tienda2` no se modifica.

En otra terminal, inicia el frontend:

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
- Cliente: `cliente` / `123`
