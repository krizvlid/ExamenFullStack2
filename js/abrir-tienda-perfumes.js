(() => {
    const page = window.location.pathname.split("/").pop().toLowerCase();
    const destinations = {
        "login.html": "/tienda/login",
        "registro.html": "/tienda/registro",
        "perfil.html": "/tienda/perfil",
        "nosotros.html": "/tienda/nosotros",
        "blogs.html": "/tienda/blogs",
        "blog-detalle.html": "/tienda/blogs",
        "contacto.html": "/tienda/contacto",
        "carrito.html": "/carrito",
        "finalizar-compra.html": "/tienda/checkout"
    };
    const destination = destinations[page];

    if (destination) {
        window.location.replace(destination);
    }
})();
