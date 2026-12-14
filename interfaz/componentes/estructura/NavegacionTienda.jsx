import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../carrito/ContextoCarrito.jsx";
import { useAuth } from "../../autenticacion/ContextoAutenticacion.jsx";

export default function StoreNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [perfumesOpen, setPerfumesOpen] = useState(false);
  const [error, setError] = useState("");
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { count } = useCart();
  const { session, user, signOut } = useAuth();
  const isHome = pathname === "/";
  const closeMenu = () => {
    setMenuOpen(false);
    setPerfumesOpen(false);
  };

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
      <Link className="store-navbar__logo" to="/" onClick={closeMenu}>CASA <span>NÉROLI</span></Link>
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
        <div className={`store-navbar__dropdown${perfumesOpen ? " is-open" : ""}`}>
          <button
            className="store-navbar__link store-navbar__dropdown-toggle"
            type="button"
            aria-expanded={perfumesOpen}
            aria-controls="store-navbar-perfumes"
            onClick={() => setPerfumesOpen((open) => !open)}
          >
            Perfumes
          </button>
          <div className="store-navbar__dropdown-menu" id="store-navbar-perfumes" hidden={!perfumesOpen}>
            <Link to="/tienda/categoria/mujer" onClick={closeMenu}>Mujer</Link>
            <Link to="/tienda/categoria/hombre" onClick={closeMenu}>Hombre</Link>
            <Link to="/tienda/categoria/ninos" onClick={closeMenu}>Niño</Link>
          </div>
        </div>
        <Link to="/tienda/ofertas" onClick={closeMenu}>Ediciones Limitadas</Link>
        <Link to="/tienda/nosotros" onClick={closeMenu}>Hechas en casa</Link>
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
          <Link to="/carrito" onClick={closeMenu}>Bolsa ({count})</Link>
        </div>
      </nav>
    </header>
  );
}
