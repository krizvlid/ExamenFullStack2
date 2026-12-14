import { act } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../interfaz/autenticacion/ContextoAutenticacion.jsx";
import { ApiError, api, getSession, saveSession } from "../interfaz/servicioApi.js";
import { articles } from "../interfaz/datos/DatosTienda.js";
import AdminRoute from "../interfaz/componentes/administracion/RutaAdministracion.jsx";
import { CartProvider } from "../interfaz/componentes/carrito/ContextoCarrito.jsx";
import StoreNavbar from "../interfaz/componentes/estructura/NavegacionTienda.jsx";
import ProtectedRoute from "../interfaz/componentes/carrito/RutaProtegida.jsx";
import StoreLayout from "../interfaz/componentes/estructura/DisposicionTienda.jsx";
import ProductCard from "../interfaz/componentes/escaparate/TarjetaProducto.jsx";
import BlogDetailPage from "../interfaz/paginas/PaginaDetalleBlog.jsx";
import BlogsPage from "../interfaz/paginas/PaginaBlogs.jsx";
import AboutPage from "../interfaz/paginas/PaginaNosotros.jsx";
import CheckoutPage from "../interfaz/paginas/PaginaFinalizarCompra.jsx";
import HomePage from "../interfaz/paginas/PaginaInicio.jsx";
import LoginPage from "../interfaz/paginas/PaginaInicioSesion.jsx";
import ProductDetailPage from "../interfaz/paginas/PaginaDetalleProducto.jsx";
import { cleanUp, render, setFieldValue, submit } from "./ayudantesPrueba.js";

function response(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => payload === null ? "" : JSON.stringify(payload),
  };
}

function testUser(role = "CLIENTE") {
  return {
    id: 8,
    nombre: "Usuario de prueba",
    correo: "usuario@sake.test",
    rol: role,
  };
}

function session(role = "CLIENTE", accessToken = "access-old", refreshToken = "refresh-old") {
  return { accessToken, refreshToken, usuario: testUser(role) };
}

function withAuth(children, initialEntry = "/") {
  return (
    <MemoryRouter initialEntries={[initialEntry]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>{children}</AuthProvider>
    </MemoryRouter>
  );
}

describe("notas olfativas de portada", () => {
  it("muestra las notas como contenido informativo, no como enlaces al catálogo", async () => {
    spyOn(window, "fetch").and.resolveTo(response(200, []));
    const container = await render(<MemoryRouter><HomePage /></MemoryRouter>);
    const cards = Array.from(container.querySelectorAll(".perfume-family"));

    expect(container.querySelector(".perfume-hero__image").getAttribute("src")).toBe("/Imagenes/hero-casa-neroli.jpeg");
    expect(cards.length).toBe(3);
    expect(cards.map((card) => card.tagName)).toEqual(["ARTICLE", "ARTICLE", "ARTICLE"]);
    expect(cards.every((card) => card.querySelector("a") === null)).toBeTrue();
    expect(container.textContent).not.toContain("Ver toda la colección");
    const catalogLinks = Array.from(container.querySelectorAll("a"))
      .filter((link) => ["/tienda/productos", "/tienda/categorias"].includes(link.getAttribute("href")));
    expect(catalogLinks).toEqual([]);
  });
});

describe("fragancias hechas en casa", () => {
  it("enlaza las creaciones disponibles a sus fichas de compra con el precio del catálogo", async () => {
    spyOn(window, "fetch").and.callFake((url) => {
      if (String(url).endsWith("/api/v1/productos")) {
        return Promise.resolve(response(200, [
          {
            id: 29,
            sku: "SKU-029",
            nombre: "Atelier Néroli",
            precio: 49990,
            stock: 20,
            imagenPrincipal: "house-atelier-neroli.jpeg",
            categoriaNombre: "Hechas en casa",
          },
          {
            id: 30,
            sku: "SKU-030",
            nombre: "L'Essence de Casa",
            precio: 54990,
            stock: 20,
            imagenPrincipal: "house-essence-de-casa.jpeg",
            categoriaNombre: "Hechas en casa",
          },
        ]));
      }
      if (String(url).endsWith("/api/v1/categorias")) return Promise.resolve(response(200, []));
      throw new Error(`Petición inesperada: ${url}`);
    });

    const container = await render(<MemoryRouter><AboutPage /></MemoryRouter>);
    const cards = Array.from(container.querySelectorAll(".premium-fragrance-card"));

    expect(cards.length).toBe(2);
    expect(cards.map((card) => card.querySelector(".premium-fragrance-card__buy").getAttribute("href"))).toEqual([
      "/tienda/detalle/29",
      "/tienda/detalle/30",
    ]);
    expect(cards.map((card) => card.querySelector(".premium-fragrance-card__price").textContent)).toEqual([
      "49.990 CLP",
      "54.990 CLP",
    ]);
    expect(container.textContent).not.toContain("sin precios ni venta");
  });
});

describe("acceso a categorías de perfumes", () => {
  it("muestra accesos separados a Mujer, Hombre y Niño", async () => {
    spyOn(window, "fetch").and.resolveTo(response(200, []));
    const container = await render(
      <MemoryRouter>
        <AuthProvider>
          <CartProvider><StoreNavbar /></CartProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    const toggle = container.querySelector('[aria-controls="store-navbar-perfumes"]');

    expect(toggle).not.toBeNull();
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    await act(async () => toggle.click());
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(Array.from(container.querySelectorAll("#store-navbar-perfumes a")).map((link) => link.getAttribute("href"))).toEqual([
      "/tienda/categoria/mujer",
      "/tienda/categoria/hombre",
      "/tienda/categoria/ninos",
    ]);
  });
});

describe("imágenes en la ficha de producto", () => {
  async function renderProductDetail(categoryName, imageName, productName = "Brisa de Nerolí") {
    spyOn(window, "fetch").and.callFake((url) => {
      if (String(url).endsWith("/api/v1/productos")) {
        return Promise.resolve(response(200, [{
          id: 1,
          sku: "SKU-001",
          nombre: productName,
          descripcion: "Fragancia de prueba",
          precio: 29990,
          stock: 20,
          imagenPrincipal: imageName,
          galeria: [imageName],
          tallas: ["100 ml"],
          color: "Cítrica",
          categoriaId: 1,
          categoriaNombre: categoryName,
        }]));
      }
      if (String(url).endsWith("/api/v1/categorias")) return Promise.resolve(response(200, []));
      throw new Error(`Petición inesperada: ${url}`);
    });

    return render(
      <MemoryRouter initialEntries={["/tienda/detalle/1"]}>
        <CartProvider>
          <Routes><Route path="/tienda/detalle/:id" element={<ProductDetailPage />} /></Routes>
        </CartProvider>
      </MemoryRouter>,
    );
  }

  it("reemplaza las fotos de ropa por ilustración de perfume en categorías de moda", async () => {
    const container = await renderProductDetail("Hombre", "Polera1.webp");

    expect(container.querySelector(".product-gallery img")).toBeNull();
    expect(container.querySelector(".product-gallery .perfume-artwork")?.getAttribute("aria-label"))
      .toContain("Brisa de Nerolí");
  });

  it("muestra la foto nueva de Hombre dentro de la ficha", async () => {
    const container = await renderProductDetail("Hombre", "h1.jpeg");

    expect(container.querySelector(".product-gallery img")?.getAttribute("src")).toBe("/Imagenes/h1.jpeg");
  });

  it("muestra la foto nueva de Mujer dentro de la ficha", async () => {
    const container = await renderProductDetail("Mujer", "m1.jpeg", "Marea de Azahar");

    expect(container.querySelector(".product-gallery img")?.getAttribute("src")).toBe("/Imagenes/m1.jpeg");
  });

  it("muestra la foto nueva de Niño dentro de la ficha", async () => {
    const container = await renderProductDetail("Niños", "n1.jpeg", "Manzana de Colores");

    expect(container.querySelector(".product-gallery img")?.getAttribute("src")).toBe("/Imagenes/n1.jpeg");
  });

  it("conserva la foto de una fragancia hecha en casa", async () => {
    const container = await renderProductDetail("Hechas en casa", "house-atelier-neroli.jpeg");

    expect(container.querySelector(".product-gallery img")?.getAttribute("src"))
      .toBe("/Imagenes/house-atelier-neroli.jpeg");
  });

  it("muestra las fotos nuevas en las tarjetas de Hombre", async () => {
    const container = await render(
      <MemoryRouter>
        <ProductCard product={{ id: 1, name: "Brisa de Nerolí", price: 29990, categorySlug: "hombre", image: "h1.jpeg" }} />
      </MemoryRouter>,
    );

    expect(container.querySelector(".product-card__image img")?.getAttribute("src")).toBe("/Imagenes/h1.jpeg");
  });

  it("muestra las fotos nuevas en las tarjetas de Mujer", async () => {
    const container = await render(
      <MemoryRouter>
        <ProductCard product={{ id: 12, name: "Marea de Azahar", price: 79990, categorySlug: "mujer", image: "m1.jpeg" }} />
      </MemoryRouter>,
    );

    expect(container.querySelector(".product-card__image img")?.getAttribute("src")).toBe("/Imagenes/m1.jpeg");
  });

  it("muestra las fotos nuevas en las tarjetas de Niño", async () => {
    const container = await render(
      <MemoryRouter>
        <ProductCard product={{ id: 21, name: "Manzana de Colores", price: 1, categorySlug: "ninos", image: "n1.jpeg" }} />
      </MemoryRouter>,
    );

    expect(container.querySelector(".product-card__image img")?.getAttribute("src")).toBe("/Imagenes/n1.jpeg");
  });
});

describe("inicio de sesión con Google", () => {
  let previousGoogle;

  beforeEach(() => {
    previousGoogle = window.google;
  });

  afterEach(() => {
    if (previousGoogle === undefined) {
      delete window.google;
    } else {
      window.google = previousGoogle;
    }
  });

  it("inicia sesión desde Google y vuelve a la ruta solicitada", async () => {
    let googleCallback;
    window.google = {
      accounts: {
        id: {
          initialize: jasmine.createSpy("initialize").and.callFake(({ callback }) => {
            googleCallback = callback;
          }),
          renderButton: jasmine.createSpy("renderButton"),
        },
      },
    };
    const fetchSpy = spyOn(window, "fetch").and.resolveTo(response(200, {
      accessToken: "google-access",
      refreshToken: "google-refresh",
      usuario: testUser(),
    }));

    const container = await render(withAuth(
      <Routes>
        <Route path="/tienda/login" element={<LoginPage googleClientId="test-client-id" />} />
        <Route path="/tienda/checkout" element={<p>Finalizar compra CLIENTE</p>} />
        <Route path="/" element={<p>Tienda</p>} />
      </Routes>,
      { pathname: "/tienda/login", state: { from: "/tienda/checkout" } },
    ));

    expect(window.google.accounts.id.renderButton).toHaveBeenCalled();
    await act(async () => googleCallback({ credential: "google-id-token" }));

    expect(String(fetchSpy.calls.mostRecent().args[0])).toBe("/api/v1/auth/google");
    expect(JSON.parse(fetchSpy.calls.mostRecent().args[1].body)).toEqual({ credential: "google-id-token" });
    expect(container.textContent).toContain("Finalizar compra CLIENTE");
  });
});

describe("blogs de noticias de perfumería", () => {
  it("enlaza cada noticia a su detalle interno y acredita a IFRA", async () => {
    const container = await render(<MemoryRouter><BlogsPage /></MemoryRouter>);
    const cards = Array.from(container.querySelectorAll(".blog-card"));

    expect(cards.length).toBe(3);
    cards.forEach((card, index) => {
      expect(card.querySelector(".text-link").getAttribute("href")).toBe(`/tienda/blogs/${articles[index].id}`);
      expect(card.querySelector("time").getAttribute("datetime")).toBe(articles[index].publishedAt);
      expect(card.querySelector(".blog-card__visual img").getAttribute("src")).toBe(articles[index].image);
      expect(card.querySelector(".blog-card__visual img").getAttribute("alt")).toBe(articles[index].imageAlt);
      expect(card.querySelector(".blog-card__image-credit a").getAttribute("href")).toBe(articles[index].sourceUrl);
    });
    expect(articles.every((article) => article.source === "IFRA" && article.sourceUrl.startsWith("https://ifrafragrance.org/"))).toBeTrue();
  });

  it("muestra la cita de la fuente en el detalle interno de la noticia", async () => {
    const article = articles[0];
    const container = await render(
      <MemoryRouter initialEntries={[`/tienda/blogs/${article.id}`]}>
        <Routes><Route path="/tienda/blogs/:slug" element={<BlogDetailPage />} /></Routes>
      </MemoryRouter>,
    );

    expect(container.querySelector(".article h1").textContent).toBe(article.title);
    expect(container.querySelector(".article-image img").getAttribute("src")).toBe(article.image);
    expect(container.querySelector(".article-image img").getAttribute("alt")).toBe(article.imageAlt);
    expect(container.querySelector(".article-image figcaption a").getAttribute("href")).toBe(article.sourceUrl);
    expect(container.querySelector(".article-source a").getAttribute("href")).toBe(article.sourceUrl);
  });
});

describe("autenticación y rutas por rol", () => {
  it("inicia sesión mediante el API y ADMIN llega al panel", async () => {
    const fetchSpy = spyOn(window, "fetch").and.resolveTo(response(200, {
      accessToken: "admin-access",
      refreshToken: "admin-refresh",
      usuario: testUser("ADMIN"),
    }));
    const initialEntry = { pathname: "/tienda/login", state: { from: "/tienda/checkout" } };
    const container = await render(withAuth(
      <Routes>
        <Route path="/tienda/login" element={<LoginPage />} />
        <Route path="/admin" element={<p>Panel ADMIN</p>} />
        <Route path="/tienda/checkout" element={<p>Finalizar compra</p>} />
      </Routes>,
      initialEntry,
    ));
    setFieldValue(container.querySelector("#login-email"), "admin@sake.test");
    setFieldValue(container.querySelector("#login-password"), "Passw0rd!");

    await submit(container.querySelector("form"));

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.calls.mostRecent().args[0]).toBe("/api/v1/auth/login");
    expect(JSON.parse(fetchSpy.calls.mostRecent().args[1].body)).toEqual({
      correo: "admin@sake.test",
      password: "Passw0rd!",
    });
    expect(getSession().usuario.rol).toBe("ADMIN");
    expect(container.textContent).toContain("Panel ADMIN");
  });

  it("devuelve a finalizar la compra al iniciar sesión como CLIENTE", async () => {
    spyOn(window, "fetch").and.resolveTo(response(200, {
      accessToken: "client-access",
      refreshToken: "client-refresh",
      usuario: testUser("CLIENTE"),
    }));
    const container = await render(withAuth(
      <Routes>
        <Route path="/tienda/login" element={<LoginPage />} />
        <Route path="/tienda/checkout" element={<p>Finalizar compra CLIENTE</p>} />
        <Route path="/" element={<p>Tienda</p>} />
      </Routes>,
      { pathname: "/tienda/login", state: { from: "/tienda/checkout" } },
    ));
    setFieldValue(container.querySelector("#login-email"), "usuario@sake.test");
    setFieldValue(container.querySelector("#login-password"), "Passw0rd!");

    await submit(container.querySelector("form"));

    expect(container.textContent).toContain("Finalizar compra CLIENTE");
  });

  it("muestra errores de autenticación devueltos por el servidor", async () => {
    spyOn(window, "fetch").and.resolveTo(response(401, { message: "Correo o contraseña incorrectos." }));
    const container = await render(withAuth(
      <Routes><Route path="/tienda/login" element={<LoginPage />} /></Routes>,
      "/tienda/login",
    ));
    setFieldValue(container.querySelector("#login-email"), "usuario@sake.test");
    setFieldValue(container.querySelector("#login-password"), "incorrecta");

    await submit(container.querySelector("form"));

    expect(container.querySelector('[role="alert"]').textContent).toContain("Correo o contraseña incorrectos.");
  });

  it("redirige a login si se intenta abrir una ruta protegida sin sesión", async () => {
    const container = await render(withAuth(
      <Routes>
        <Route element={<ProtectedRoute />}><Route path="/checkout" element={<p>Finalizar compra</p>} /></Route>
        <Route path="/tienda/login" element={<p>Inicio de sesión requerido</p>} />
      </Routes>,
      "/checkout",
    ));

    expect(container.textContent).toContain("Inicio de sesión requerido");
    expect(container.textContent).not.toContain("Finalizar compra");
  });

  it("permite finalizar la compra a CLIENTE y lo niega a VENDEDOR", async () => {
    saveSession(session("CLIENTE"));
    const customer = await render(withAuth(
      <Routes>
        <Route element={<ProtectedRoute />}><Route path="/checkout" element={<p>Finalizar compra CLIENTE</p>} /></Route>
        <Route path="/" element={<p>Tienda</p>} />
      </Routes>,
      "/checkout",
    ));
    expect(customer.textContent).toContain("Finalizar compra CLIENTE");
    await cleanUp();

    saveSession(session("VENDEDOR"));
    const seller = await render(withAuth(
      <Routes>
        <Route element={<ProtectedRoute />}><Route path="/checkout" element={<p>Finalizar compra CLIENTE</p>} /></Route>
        <Route path="/" element={<p>Tienda</p>} />
      </Routes>,
      "/checkout",
    ));
    expect(seller.textContent).toContain("Tienda");
    expect(seller.textContent).not.toContain("Finalizar compra CLIENTE");
  });

  it("deja a VENDEDOR en la tienda pública al abrir la página", async () => {
    saveSession(session("VENDEDOR"));
    spyOn(window, "fetch").and.resolveTo(response(200, []));
    const container = await render(withAuth(
      <CartProvider>
        <Routes>
          <Route path="/" element={<StoreLayout />}><Route index element={<p>Tienda pública</p>} /></Route>
          <Route path="/admin/productos" element={<p>Panel de administración</p>} />
        </Routes>
      </CartProvider>,
    ));

    expect(container.textContent).toContain("Tienda pública");
    expect(container.textContent).not.toContain("Panel de administración");
  });

  it("limita VENDEDOR a productos y redirige fuera de usuarios", async () => {
    saveSession(session("VENDEDOR"));
    const container = await render(withAuth(
      <Routes>
        <Route element={<AdminRoute />}>
          <Route path="/admin/productos" element={<p>Lista de productos</p>} />
          <Route path="/admin/usuarios" element={<p>Gestión de usuarios</p>} />
        </Route>
        <Route path="/" element={<p>Tienda</p>} />
      </Routes>,
      "/admin/usuarios",
    ));

    expect(container.textContent).toContain("Lista de productos");
    expect(container.textContent).not.toContain("Gestión de usuarios");
  });

  it("redirige CLIENTE fuera del panel administrativo", async () => {
    saveSession(session("CLIENTE"));
    const container = await render(withAuth(
      <Routes>
        <Route element={<AdminRoute />}><Route path="/admin/productos" element={<p>Panel</p>} /></Route>
        <Route path="/" element={<p>Tienda CLIENTE</p>} />
      </Routes>,
      "/admin/productos",
    ));

    expect(container.textContent).toContain("Tienda CLIENTE");
    expect(container.textContent).not.toContain("Panel");
  });
});

describe("cliente central del API", () => {
  it("agrega el access token a una petición autenticada", async () => {
    saveSession(session("CLIENTE", "access-current"));
    const fetchSpy = spyOn(window, "fetch").and.resolveTo(response(200, { ok: true }));

    await api.get("/api/v1/boletas");

    const headers = new Headers(fetchSpy.calls.mostRecent().args[1].headers);
    expect(headers.get("Authorization")).toBe("Bearer access-current");
  });

  it("envía la sesión autenticada al iniciar un pago Webpay", async () => {
    saveSession(session("CLIENTE", "access-current"));
    const fetchSpy = spyOn(window, "fetch").and.resolveTo(response(201, { url: "https://webpay.example" }));

    await api.post("/api/v1/pagos/transbank", { items: [] });

    const headers = new Headers(fetchSpy.calls.mostRecent().args[1].headers);
    expect(headers.get("Authorization")).toBe("Bearer access-current");
  });

  it("no envía sesiones guardadas en las peticiones públicas de la tienda", async () => {
    saveSession(session());
    const fetchSpy = spyOn(window, "fetch").and.resolveTo(response(200, []));

    await api.get("/api/v1/productos");
    await api.get("/api/v1/categorias");
    await api.post("/api/v1/contacto", { nombre: "Ana", correo: "ana@example.com", comentario: "Hola" });

    expect(fetchSpy).toHaveBeenCalledTimes(3);
    fetchSpy.calls.allArgs().forEach(([, options]) => {
      expect(new Headers(options.headers).get("Authorization")).toBeNull();
    });
    expect(getSession().refreshToken).toBe("refresh-old");
  });

  it("renueva tokens tras un 401 y reintenta la petición una sola vez", async () => {
    saveSession(session());
    let resourceCalls = 0;
    const fetchSpy = spyOn(window, "fetch").and.callFake((url) => {
      if (String(url).endsWith("/api/v1/auth/refresh")) {
        return Promise.resolve(response(200, {
          accessToken: "access-new",
          refreshToken: "refresh-new",
          usuario: testUser("CLIENTE"),
        }));
      }
      resourceCalls += 1;
      return Promise.resolve(resourceCalls === 1
        ? response(401, { message: "Token expirado" })
        : response(200, [{ id: 1 }]));
    });

    const result = await api.get("/api/v1/boletas");

    expect(result).toEqual([{ id: 1 }]);
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    expect(JSON.parse(fetchSpy.calls.argsFor(1)[1].body).refreshToken).toBe("refresh-old");
    expect(new Headers(fetchSpy.calls.argsFor(2)[1].headers).get("Authorization")).toBe("Bearer access-new");
    expect(getSession().refreshToken).toBe("refresh-new");
  });

  it("elimina la sesión y avisa cuando falla la renovación", async () => {
    saveSession(session());
    let expiredEvents = 0;
    const onExpired = () => { expiredEvents += 1; };
    window.addEventListener("sake:session-expired", onExpired);
    spyOn(window, "fetch").and.resolveTo(response(401, { message: "Refresh inválido" }));

    let caught;
    try {
      await api.get("/api/v1/boletas");
    } catch (error) {
      caught = error;
    } finally {
      window.removeEventListener("sake:session-expired", onExpired);
    }

    expect(caught).toEqual(jasmine.any(ApiError));
    expect(caught.status).toBe(401);
    expect(getSession()).toBeNull();
    expect(expiredEvents).toBe(1);
  });

  it("convierte respuestas 403 en errores claros", async () => {
    spyOn(window, "fetch").and.resolveTo(response(403, { message: "No autorizado para esta acción." }));
    let caught;
    try {
      await api.get("/api/v1/usuarios");
    } catch (error) {
      caught = error;
    }

    expect(caught).toEqual(jasmine.any(ApiError));
    expect(caught.status).toBe(403);
    expect(caught.message).toBe("No autorizado para esta acción.");
  });
});

describe("emisión de boleta al finalizar la compra", () => {
  it("envía solo producto y cantidad; el precio lo determina el servidor", async () => {
    saveSession(session("CLIENTE"));
    localStorage.setItem("cart", JSON.stringify([{
      id: 12,
      size: "M",
      quantity: 2,
      name: "Polera",
      price: 12990,
      stock: 5,
      code: "SKU-12",
      color: "Negro",
    }]));
    const fetchSpy = spyOn(window, "fetch").and.callFake((url, options = {}) => {
      const requestUrl = String(url);
      if (requestUrl.endsWith("/api/v1/productos") && options.method !== "POST") {
        return Promise.resolve(response(200, []));
      }
      if (requestUrl.endsWith("/api/v1/categorias")) return Promise.resolve(response(200, []));
      if (requestUrl.endsWith("/api/v1/boletas") && options.method === "POST") {
        return Promise.resolve(response(201, {
          id: 88,
          usuarioId: 8,
          correoUsuario: "usuario@sake.test",
          fecha: "2026-11-22T20:00:00",
          total: 25980,
          estado: "EMITIDA",
          detalles: [{
            id: 1,
            productoId: 12,
            sku: "SKU-12",
            nombreProducto: "Polera",
            cantidad: 2,
            precioUnitario: 12990,
            subtotal: 25980,
          }],
        }));
      }
      throw new Error(`Petición inesperada: ${requestUrl}`);
    });
    const container = await render(
      <MemoryRouter initialEntries={["/tienda/checkout"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/tienda/checkout" element={<CheckoutPage />} />
              <Route path="/tienda/pago-correcto" element={<p>Boleta creada</p>} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>,
    );
    await submit(container.querySelector("form"));

    const boletaCall = fetchSpy.calls.allArgs().find(([url, options]) =>
      String(url).endsWith("/api/v1/boletas") && options.method === "POST");
    expect(JSON.parse(boletaCall[1].body)).toEqual({
      usuarioId: 8,
      detalles: [{ productoId: 12, cantidad: 2 }],
    });
    expect(container.textContent).toContain("Boleta creada");
  });
});
