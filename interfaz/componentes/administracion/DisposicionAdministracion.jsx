import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../autenticacion/ContextoAutenticacion.jsx";
import "./administracion.css";

const navigation = [
  { label: "Panel", to: "/admin", end: true, icon: "⌂" },
  { label: "Órdenes / Boletas", to: "/admin/ordenes", icon: "▤" },
  { label: "Mensajes", to: "/admin/contacto", icon: "✉" },
  { label: "Productos", to: "/admin/productos", icon: "◇" },
  { label: "Categorías", to: "/admin/categorias", icon: "▦" },
  { label: "Usuarios", to: "/admin/usuarios", icon: "♙" },
  { label: "Reportes", to: "/admin/reportes", icon: "▥" },
  { label: "Perfil", to: "/admin/perfil", icon: "◎" },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [error, setError] = useState("");
  const isSeller = user?.rol === "VENDEDOR";
  const visibleNavigation = isSeller
    ? navigation.filter(({ to }) => ["/admin/ordenes", "/admin/productos"].includes(to))
    : navigation;

  async function handleSignOut() {
    setError("");
    try {
      await signOut();
      navigate("/tienda/login", { replace: true });
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : "No se pudo cerrar la sesión en el servidor.");
    }
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <NavLink className="admin-brand" to="/admin">
          <span className="admin-brand__mark">S</span>
          <span>CASA NÉROLI<small>Administración</small></span>
        </NavLink>
        <nav className="admin-nav" aria-label="Administración">
          {visibleNavigation.map(({ label, to, end, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `admin-nav__link${isActive ? " is-active" : ""}`}
            >
              <span aria-hidden="true">{icon}</span>{label}
            </NavLink>
          ))}
        </nav>
        <button className="admin-signout" type="button" onClick={handleSignOut}>↩ Cerrar sesión</button>
      </aside>
      <div className="admin-workspace">
        <header className="admin-topbar">
          <div><span className="admin-topbar__eyebrow">{isSeller ? "Panel de vendedor" : "Panel de administración"}</span><strong>Hola, {user?.nombre || "Usuario"}</strong></div>
          {!isSeller && <NavLink className="btn btn-outline-dark btn-sm" to="/">Ver tienda</NavLink>}
        </header>
        <main className="admin-content">{error && <div className="alert alert-danger" role="alert">{error}</div>}<Outlet /></main>
      </div>
    </div>
  );
}
