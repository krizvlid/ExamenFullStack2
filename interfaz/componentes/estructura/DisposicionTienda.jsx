import { Outlet } from "react-router-dom";
import StoreNavbar from "./NavegacionTienda.jsx";
import { useLocation } from "react-router-dom";
import { Link } from "react-router-dom";

export default function StoreLayout() {
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  const isLogin = pathname === "/tienda/login";
  const isCustomerProfile = pathname.startsWith("/tienda/perfil");

  return (
    <div className={`store-layout${isHome ? " store-layout--home" : ""}`}>
      {!isLogin && !isCustomerProfile && <StoreNavbar />}
      <main>
        <Outlet />
      </main>
      {!isLogin && !isCustomerProfile && (
        <footer className="perfume-footer">
          <Link className="perfume-footer__brand" to="/">CASA <span>NÉROLI</span></Link>
          <p>Fragancias para acompañar lo que eres.</p>
          <nav aria-label="Enlaces del pie de página">
            <Link to="/tienda/nosotros">Hechas en casa</Link>
            <Link to="/tienda/contacto">Contacto</Link>
          </nav>
          <small>© {new Date().getFullYear()} CASA NÉROLI · PERFUMERÍA DE AUTOR</small>
        </footer>
      )}
    </div>
  );
}
