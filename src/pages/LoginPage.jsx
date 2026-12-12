import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

export default function LoginPage() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const correo = String(form.get("email")).trim();
    const password = String(form.get("password"));

    try {
      const session = await signIn({ correo, password });
      if (session.usuario.rol === "ADMIN" || session.usuario.rol === "VENDEDOR") {
        navigate("/admin", { replace: true });
        return;
      }
      const requestedPath = location.state?.from;
      const returnTo = typeof requestedPath === "string"
        && (requestedPath === "/tienda/checkout"
          || requestedPath.startsWith("/tienda/pago-correcto")
          || requestedPath.startsWith("/tienda/perfil"))
        ? requestedPath
        : "/";
      navigate(returnTo, { replace: true });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "No se pudo iniciar sesión.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-page">
      <div className="login-card">
        <h2>Sake D. Binks</h2>
        {location.state?.sessionExpired && <p className="form-error" role="status">Tu sesión venció. Inicia sesión nuevamente.</p>}
        <form id="form-login" onSubmit={handleSubmit}>
          <div className="form-group"><label htmlFor="login-email">Correo electrónico</label><input id="login-email" name="email" type="email" placeholder="ejemplo@correo.cl" autoComplete="username" required /></div>
          <div className="form-group"><label htmlFor="login-password">Contraseña</label><input id="login-password" name="password" type="password" minLength="8" maxLength="72" placeholder="Ingresa tu contraseña" autoComplete="current-password" required /></div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" disabled={busy}>{busy ? "Ingresando..." : "Ingresar"}</button>
        </form>
        <p className="login-links"><Link to="/tienda/registro">Crear una cuenta</Link> | <Link to="/">Volver a la tienda</Link></p>
      </div>
    </section>
  );
}
