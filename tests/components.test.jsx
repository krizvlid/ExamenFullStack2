import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../src/auth/AuthContext.jsx";
import { ApiError, api, getSession, saveSession } from "../src/api.js";
import AdminRoute from "../src/components/admin/AdminRoute.jsx";
import { CartProvider } from "../src/components/cart/CartContext.jsx";
import ProtectedRoute from "../src/components/cart/ProtectedRoute.jsx";
import CheckoutPage from "../src/pages/CheckoutPage.jsx";
import LoginPage from "../src/pages/LoginPage.jsx";
import { cleanUp, render, setFieldValue, submit } from "./testHelpers.js";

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
        <Route path="/tienda/checkout" element={<p>Checkout</p>} />
      </Routes>,
      initialEntry,
    ));
    setFieldValue(container.querySelector("#login-email"), "admin@sake.test");
    setFieldValue(container.querySelector("#login-password"), "Passw0rd!");

    await submit(container.querySelector("form"));

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.calls.mostRecent().args[0]).toBe("http://localhost:8081/api/v1/auth/login");
    expect(JSON.parse(fetchSpy.calls.mostRecent().args[1].body)).toEqual({
      correo: "admin@sake.test",
      password: "Passw0rd!",
    });
    expect(getSession().usuario.rol).toBe("ADMIN");
    expect(container.textContent).toContain("Panel ADMIN");
  });

  it("devuelve al checkout al iniciar sesión como CLIENTE", async () => {
    spyOn(window, "fetch").and.resolveTo(response(200, {
      accessToken: "client-access",
      refreshToken: "client-refresh",
      usuario: testUser("CLIENTE"),
    }));
    const container = await render(withAuth(
      <Routes>
        <Route path="/tienda/login" element={<LoginPage />} />
        <Route path="/tienda/checkout" element={<p>Checkout CLIENTE</p>} />
        <Route path="/" element={<p>Tienda</p>} />
      </Routes>,
      { pathname: "/tienda/login", state: { from: "/tienda/checkout" } },
    ));
    setFieldValue(container.querySelector("#login-email"), "usuario@sake.test");
    setFieldValue(container.querySelector("#login-password"), "Passw0rd!");

    await submit(container.querySelector("form"));

    expect(container.textContent).toContain("Checkout CLIENTE");
  });

  it("muestra errores de autenticación devueltos por el backend", async () => {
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
        <Route element={<ProtectedRoute />}><Route path="/checkout" element={<p>Checkout</p>} /></Route>
        <Route path="/tienda/login" element={<p>Login requerido</p>} />
      </Routes>,
      "/checkout",
    ));

    expect(container.textContent).toContain("Login requerido");
    expect(container.textContent).not.toContain("Checkout");
  });

  it("permite el checkout a CLIENTE y lo niega a VENDEDOR", async () => {
    saveSession(session("CLIENTE"));
    const customer = await render(withAuth(
      <Routes>
        <Route element={<ProtectedRoute />}><Route path="/checkout" element={<p>Checkout CLIENTE</p>} /></Route>
        <Route path="/" element={<p>Tienda</p>} />
      </Routes>,
      "/checkout",
    ));
    expect(customer.textContent).toContain("Checkout CLIENTE");
    await cleanUp();

    saveSession(session("VENDEDOR"));
    const seller = await render(withAuth(
      <Routes>
        <Route element={<ProtectedRoute />}><Route path="/checkout" element={<p>Checkout CLIENTE</p>} /></Route>
        <Route path="/" element={<p>Tienda</p>} />
      </Routes>,
      "/checkout",
    ));
    expect(seller.textContent).toContain("Tienda");
    expect(seller.textContent).not.toContain("Checkout CLIENTE");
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

describe("emisión de boleta desde checkout", () => {
  it("envía solo producto y cantidad; el precio lo determina el backend", async () => {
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
