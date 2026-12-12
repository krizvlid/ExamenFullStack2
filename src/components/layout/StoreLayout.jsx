import { Navigate, Outlet } from "react-router-dom";
import StoreNavbar from "./StoreNavbar.jsx";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";

export default function StoreLayout() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const isHome = pathname === "/";
  const isLogin = pathname === "/tienda/login";
  const isCustomerProfile = pathname.startsWith("/tienda/perfil");

  if (user?.rol === "VENDEDOR") return <Navigate to="/admin/productos" replace />;
  return (
    <div className={`store-layout${isHome ? " store-layout--home" : ""}`}>
      {!isLogin && !isCustomerProfile && <StoreNavbar />}
      <main>
        <Outlet />
      </main>
    </div>
  );
}
