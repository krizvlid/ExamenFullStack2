import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../autenticacion/ContextoAutenticacion.jsx";

export default function ProtectedRoute({ allowedRoles = ["CLIENTE"] }) {
  const location = useLocation();
  const { session, user } = useAuth();

  if (!session) {
    return <Navigate to="/tienda/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  if (!allowedRoles.includes(user?.rol)) return <Navigate to="/" replace />;
  return <Outlet />;
}
