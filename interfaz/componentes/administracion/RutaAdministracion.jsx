import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../autenticacion/ContextoAutenticacion.jsx";

export default function AdminRoute() {
  const location = useLocation();
  const { session, user } = useAuth();

  if (!session) {
    return <Navigate to="/tienda/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  if (user?.rol === "VENDEDOR") {
    const allowedPath = location.pathname === "/admin/productos"
      || location.pathname === "/admin/ordenes"
      || /^\/admin\/ordenes\/\d+\/boleta$/.test(location.pathname);
    if (!allowedPath) return <Navigate to="/admin/productos" replace />;
  } else if (user?.rol !== "ADMIN") {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}
