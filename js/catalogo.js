// 1. LISTA DE PRODUCTOS
const productosGlobales = [
    // Hombre (1-11)
    { id: 1, code: "SKU-001", nombre: "NÉROLÍ ATLÁNTICO", precio: 29990, imagen: "Imagenes/Polera1.webp" },
    { id: 2, code: "SKU-002", nombre: "BRUMA DE CEDRO", precio: 32990, imagen: "Imagenes/Polera2.webp" },
    { id: 3, code: "SKU-003", nombre: "CORTEZA Y VINO", precio: 59990, imagen: "Imagenes/Pantalon5.jpg" },
    { id: 4, code: "SKU-004", nombre: "HÁLITO DE MADERA", precio: 49990, imagen: "Imagenes/Pantalon1.jpg" },
    { id: 5, code: "SKU-005", nombre: "NOCHE DE VETIVER", precio: 79990, imagen: "Imagenes/Chaqueta1.jpg" },
    { id: 6, code: "SKU-006", nombre: "ÁMBAR URBANO", precio: 89990, imagen: "Imagenes/Chaqueta2.jpg" },
    { id: 7, code: "SKU-007", nombre: "CEDAR SILVER", precio: 45990, imagen: "Imagenes/AbrigoH1.jpg" },
    { id: 8, code: "SKU-008", nombre: "ESENCIA BRUMOSA", precio: 39990, imagen: "Imagenes/Polera1.webp" },
    { id: 9, code: "SKU-009", nombre: "LINO DEL NORTE", precio: 42990, imagen: "Imagenes/CamisaB1.webp" },
    { id: 10, code: "SKU-010", nombre: "CUERO MEDITERRÁNEO", precio: 69990, imagen: "Imagenes/ZapatosH1.webp" },
    { id: 11, code: "SKU-011", nombre: "ROBLE NOCTURNO", precio: 89990, imagen: "Imagenes/ZapatosH3L.webp" },

    // Mujer (12-20)
    { id: 12, code: "SKU-012", nombre: "NÉROLI DE LA COSTA", precio: 79990, imagen: "Imagenes/vestidojaponm.jpg" },
    { id: 13, code: "SKU-013", nombre: "AZAHAR DORADO", precio: 69990, imagen: "Imagenes/vestidoestampado3.jpg" },
    { id: 14, code: "SKU-014", nombre: "JAZMÍN BLANCO", precio: 49990, imagen: "Imagenes/amin-naderloei-Mg2chTCMzhk-unsplash.jpg" },
    { id: 15, code: "SKU-015", nombre: "ROSA SALVAJE", precio: 45990, imagen: "Imagenes/camisanudoderecha.jpg" },
    { id: 16, code: "SKU-016", nombre: "LUZ DE BERGAMOTA", precio: 34990, imagen: "Imagenes/topbodies.jpg" },
    { id: 17, code: "SKU-017", nombre: "PEONÍA PURA", precio: 25990, imagen: "Imagenes/Polera1.jpg" },
    { id: 18, code: "SKU-018", nombre: "VAINILLA NEGRA", precio: 89990, imagen: "Imagenes/04391810800-a1.jpg" },
    { id: 19, code: "SKU-019", nombre: "IRIS DE MEDIANOCHE", precio: 54990, imagen: "Imagenes/02569210400-p.jpg" },
    { id: 20, code: "SKU-020", nombre: "ÁMBAR DE SEDA", precio: 65990, imagen: "Imagenes/13595610709-p.jpg" },

    // Niños (21-24)
    { id: 21, code: "SKU-021", nombre: "MANZANA SALTARINA", precio: 19990, imagen: "Imagenes/PoleraNino1.webp" },
    { id: 22, code: "SKU-022", nombre: "ALGODÓN DE SOL", precio: 29990, imagen: "Imagenes/PantalonNino1.jpg" },
    { id: 23, code: "SKU-023", nombre: "PEQUEÑA LAVANDA", precio: 39990, imagen: "Imagenes/ChaquetaNino1.jpg" },
    { id: 24, code: "SKU-024", nombre: "CÍTRICO AVENTURERO", precio: 34990, imagen: "Imagenes/ZapatillaNino1.jpg" },

    // Accesorios (25-28)
    { id: 25, code: "SKU-025", nombre: "BOLSO DE CUERO MINIMALIST", precio: 89990, imagen: "Imagenes/Bolso1.jpg" },
    { id: 26, code: "SKU-026", nombre: "COLLAR PLATED GOLD", precio: 24990, imagen: "Imagenes/Collar1.jpg" },
    { id: 27, code: "SKU-027", nombre: "GAFAS DE SOL RETRO BLACK", precio: 32990, imagen: "Imagenes/Gafas1.jpg" },
    { id: 28, code: "SKU-028", nombre: "BUCKET HAT COTTON", precio: 18990, imagen: "Imagenes/Gorro1.jpg" }
];

// Obtener el correo almacenado al iniciar sesión
const obtenerCorreoUsuario = () => localStorage.getItem('usuarioCorreo') || 'usuario@ejemplo.com';

// 2. FUNCIÓN PARA AGREGAR AL CARRITO VÍA API
async function agregarAlCarrito(idProducto) {
    const producto = productosGlobales.find(item => item.id === idProducto);
    const carrito = JSON.parse(localStorage.getItem('cart') || '[]');
    if (!producto) return;
    const existente = carrito.find(item => item.id === producto.id);
    if (existente) existente.quantity = (Number(existente.quantity) || 1) + 1;
    else carrito.push({ id: producto.id, name: producto.nombre, price: producto.precio, image: producto.imagen, quantity: 1 });
    localStorage.setItem('cart', JSON.stringify(carrito));
    alert('¡Producto añadido a la cesta!');
    actualizarContadorCarrito();
}

// 3. ACTUALIZAR EL CONTADOR "CESTA (X)" DESDE LA API
async function actualizarContadorCarrito() {
    const carrito = JSON.parse(localStorage.getItem('cart') || '[]');
    const cartLink = document.getElementById('cart-link');
    if (cartLink) cartLink.innerText = `CESTA (${carrito.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0)})`;
}

// 4. SCROLL DEL MENÚ LATERAL
window.addEventListener('scroll', () => {
    const sections = document.querySelectorAll('.category-section');
    const navLinks = document.querySelectorAll('.menu-item');
    let current = '';

    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        if (window.pageYOffset >= sectionTop - 200) {
            current = section.getAttribute('id');
        }
    });

    navLinks.forEach(link => {
        link.classList.remove('active-category');
        if (link.getAttribute('href') && link.getAttribute('href').includes(current)) {
            link.classList.add('active-category');
        }
    });
});

document.addEventListener('DOMContentLoaded', actualizarContadorCarrito);