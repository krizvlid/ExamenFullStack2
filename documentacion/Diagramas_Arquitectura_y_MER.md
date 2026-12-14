# Diagramas de arquitectura y MER

**Proyecto:** SAKE D. BINKS  
**Versión:** 1.0  
**Fecha:** 22 de noviembre de 2026

## Arquitectura

```mermaid
flowchart LR
    U[Usuario en navegador]
    UI[Frontend React + Vite<br/>localhost:5173]
    STORE[Cliente API<br/>token, refresh y errores]
    STATIC[Imagenes/<br/>Vite copia a dist]
    CORS[CORS<br/>origen permitido: localhost:5173]
    SEC[Filtro de seguridad<br/>JWT + roles]
    CTRL[Controladores REST<br/>/api/v1]
    AUTH[AuthService<br/>login, registro y refresh]
    SVC[Servicios de negocio<br/>producto, categoría,<br/>usuario y boleta]
    REPO[Repositorios JPA]
    DB[(MySQL 8<br/>casa_neroli_perfumes)]

    U --> UI
    UI --> STORE
    UI --> STATIC
    STORE -->|HTTP JSON| CORS
    CORS --> SEC
    SEC -->|público: GET catálogo<br/>resto: autenticación requerida| CTRL
    SEC --> AUTH
    CTRL --> SVC
    AUTH --> REPO
    SVC --> REPO
    REPO --> DB
```

### Descripción

- React/Vite presenta la tienda y los paneles según el rol.
- El cliente API agrega el access token, intenta renovar el refresh token una vez cuando recibe `401` y reporta errores de red o de autorización.
- El filtro JWT autentica solicitudes y aplica los roles. Los `GET` de productos y categorías son públicos.
- Los controladores delegan las reglas de negocio a los servicios; los repositorios JPA acceden a MySQL.
- Las imágenes son archivos estáticos. Durante el build se copian desde `Imagenes/` a `dist/Imagenes/`.

## MER de las cinco tablas

```mermaid
erDiagram
    USUARIO {
        BIGINT id PK
        VARCHAR nombre
        VARCHAR correo UK
        VARCHAR password
        VARCHAR telefono
        VARCHAR rol
        DATETIME creado_en
        VARCHAR refresh_token_hash
        DATETIME refresh_token_expires_at
    }

    CATEGORIA {
        BIGINT id PK
        VARCHAR nombre UK
        VARCHAR descripcion
        VARCHAR imagen
    }

    PRODUCTO {
        BIGINT id PK
        VARCHAR sku UK
        VARCHAR nombre
        VARCHAR descripcion
        DECIMAL precio
        INTEGER stock
        VARCHAR imagen_principal
        TEXT galeria_json
        TEXT tallas_json
        VARCHAR color
        BIGINT categoria_id FK
    }

    BOLETA {
        BIGINT id PK
        BIGINT usuario_id FK
        DATETIME fecha
        DECIMAL total
        VARCHAR estado
    }

    DETALLE_BOLETA {
        BIGINT id PK
        BIGINT boleta_id FK
        BIGINT producto_id FK
        INTEGER cantidad
        DECIMAL precio_unitario
        DECIMAL subtotal
    }

    CATEGORIA ||--o{ PRODUCTO : clasifica
    USUARIO ||--o{ BOLETA : posee
    BOLETA ||--|{ DETALLE_BOLETA : contiene
    PRODUCTO ||--o{ DETALLE_BOLETA : aparece_en
```

### Lectura del modelo

- `UK` indica un valor único: correo, nombre de categoría y SKU.
- `FK` indica clave foránea.
- El refresh token no tiene una tabla propia: la tabla `USUARIO` mantiene solamente su hash y expiración.
- `galeria_json` y `tallas_json` representan listas guardadas como JSON en columnas de texto.
- El detalle guarda el precio unitario usado al emitir la boleta, para conservar el valor de esa compra aunque el precio del producto cambie después.

