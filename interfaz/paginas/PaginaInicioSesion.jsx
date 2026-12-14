import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../autenticacion/ContextoAutenticacion.jsx";
import GoogleSignInButton from "../componentes/autenticacion/BotonAccesoGoogle.jsx";

export default function LoginPage({ googleClientId } = {}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, signInWithGoogle } = useAuth();

  function navigateAfterSignIn(session) {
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
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const correo = String(form.get("email")).trim();
    const password = String(form.get("password"));

    try {
      const session = await signIn({ correo, password });
      navigateAfterSignIn(session);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "No se pudo iniciar sesión.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleSignIn(credential) {
    setError("");
    setBusy(true);
    try {
      const session = await signInWithGoogle(credential);
      navigateAfterSignIn(session);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "No se pudo iniciar sesión con Google.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-page">
      <div className="login-card">
        <h2>Casa Néroli</h2>
        {location.state?.sessionExpired && <p className="form-error" role="status">Tu sesión venció. Inicia sesión nuevamente.</p>}
        <div className="google-signup">
          <GoogleSignInButton
            buttonText="signin_with"
            onCredential={handleGoogleSignIn}
            unavailableMessage="El inicio de sesión con Google no está disponible. Inténtalo más tarde o ingresa con tu correo."
            width={320}
            clientId={googleClientId}
          />
          <p className="login-links">Si aún no tienes cuenta, se creará al continuar.</p>
          <p className="google-signup__divider"><span>o ingresa con tu correo</span></p>
        </div>
        <form id="form-login" onSubmit={handleSubmit}>
          <div className="form-group"><label htmlFor="login-email">Usuario o correo electrónico</label><input id="login-email" name="email" type="text" placeholder="admin, vendedor o cliente" maxLength="180" autoComplete="username" required /></div>
          <div className="form-group"><label htmlFor="login-password">Contraseña</label><input id="login-password" name="password" type="password" maxLength="72" placeholder="Ingresa tu contraseña" autoComplete="current-password" required /></div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" disabled={busy}>{busy ? "Ingresando..." : "Ingresar"}</button>
        </form>
        <p className="login-links"><Link to="/tienda/registro">Crear una cuenta</Link> | <Link to="/">Volver a la tienda</Link></p>
      </div>
    </section>
  );
}
