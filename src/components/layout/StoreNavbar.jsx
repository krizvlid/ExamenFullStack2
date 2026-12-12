import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../cart/CartContext.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";

const collectionLinks = [
  { path: "/tienda/categoria/mujer", label: "MUJER" },
  { path: "/tienda/categoria/hombre", label: "HOMBRE" },
  { path: "/tienda/categoria/ninos", label: "NIÑOS" },
  { path: "/tienda/categoria/accesorios", label: "ACCESORIOS" },
];

export default function StoreNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState("");
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { count } = useCart();
  const { session, user, signOut } = useAuth();
  const isHome = pathname === "/";
  const closeMenu = () => setMenuOpen(false);

  async function handleSignOut() {
    setError("");
    closeMenu();
    try {
      await signOut();
      navigate("/", { replace: true });
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : "No se pudo cerrar la sesión en el servidor.");
    }
  }

  return (
    <header className={`store-navbar${isHome ? " store-navbar--home" : ""}`}>
      <Link className="store-navbar__logo" to="/" onClick={closeMenu}>SAKE D. BINKS</Link>
      <button
        className="store-navbar__toggle"
        type="button"
        aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span /><span /><span />
      </button>
      <nav className={`store-navbar__links${menuOpen ? " is-open" : ""}`} aria-label="Navegación principal">
        {error && <p className="form-error" role="alert">{error}</p>}
        <Link to="/tienda/productos" onClick={closeMenu}>Productos</Link>
        <div className="dropdown store-navbar__dropdown">
          <button className="store-navbar__link dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
            Categorías
          </button>
          <ul className="dropdown-menu">
            <li><Link className="dropdown-item" to="/tienda/categorias" onClick={closeMenu}>Todas las categorías</Link></li>
            {collectionLinks.map(({ path, label }) => (
              <li key={path}><Link className="dropdown-item" to={path} onClick={closeMenu}>{label}</Link></li>
            ))}
          </ul>
        </div>
        <Link to="/tienda/ofertas" onClick={closeMenu}>Ofertas</Link>
        <Link to="/tienda/nosotros" onClick={closeMenu}>Nosotros</Link>
        <Link to="/tienda/blogs" onClick={closeMenu}>Blogs</Link>
        <Link to="/tienda/contacto" onClick={closeMenu}>Contacto</Link>
        <div className="store-navbar__account">
          {session ? (
            <>
              <Link
                className="store-navbar__user"
                to={user?.rol === "ADMIN" || user?.rol === "VENDEDOR" ? "/admin" : "/tienda/perfil"}
                onClick={closeMenu}
              >
                Hola, {user?.nombre || user?.correo || "Usuario"}
              </Link>
              <button className="store-navbar__account-action" type="button" onClick={handleSignOut}>Cerrar sesión</button>
            </>
          ) : (
            <>
              <Link to="/tienda/login" onClick={closeMenu}>Iniciar sesión</Link>
              <Link to="/tienda/registro" onClick={closeMenu}>Registro</Link>
            </>
          )}
          <Link to="/carrito" onClick={closeMenu}>Cesta ({count})</Link>
        </div>
      </nav>
    </header>
  );
}
