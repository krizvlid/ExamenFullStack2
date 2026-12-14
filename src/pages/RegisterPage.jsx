import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export default function RegisterPage() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleUnavailable, setGoogleUnavailable] = useState(false);
  const googleButton = useRef(null);
  const navigate = useNavigate();
  const { register, signInWithGoogle } = useAuth();

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) {
      setGoogleUnavailable(true);
      return undefined;
    }

    let active = true;
    let script = document.querySelector('script[data-google-identity="true"]');
    const onLoad = () => {
      if (!active || !googleButton.current || !window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async ({ credential }) => {
          if (!credential || !active) return;
          setMessage("");
          setError(false);
          setBusy(true);
          try {
            await signInWithGoogle(credential);
            navigate("/tienda/perfil", { replace: true });
          } catch (requestError) {
            setError(true);
            setMessage(requestError instanceof Error ? requestError.message : "No se pudo verificar tu cuenta de Google.");
          } finally {
            setBusy(false);
          }
        },
      });
      window.google.accounts.id.renderButton(googleButton.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "signup_with",
        shape: "rectangular",
        width: 360,
        locale: "es",
      });
    };
    const onError = () => {
      if (active) setGoogleUnavailable(true);
    };

    if (window.google?.accounts?.id) {
      onLoad();
    } else {
      if (!script) {
        script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        script.dataset.googleIdentity = "true";
        document.head.appendChild(script);
      }
      script.addEventListener("load", onLoad);
      script.addEventListener("error", onError);
    }

    return () => {
      active = false;
      script?.removeEventListener("load", onLoad);
      script?.removeEventListener("error", onError);
    };
  }, [navigate, signInWithGoogle]);

  async function handleSubmit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setMessage("");
    setError(false);
    const form = new FormData(event.currentTarget);
    const nombre = String(form.get("nombre")).trim();
    const correo = String(form.get("email")).trim();
    const telefono = String(form.get("telefono") || "").trim();
    const password = String(form.get("password"));
    const confirm = String(form.get("confirm"));

    if (password.length < 8 || password.length > 72 || password !== confirm) {
      setError(true);
      setMessage(password !== confirm ? "Las contraseñas no coinciden." : "La contraseña debe tener entre 8 y 72 caracteres.");
      return;
    }

    setBusy(true);
    try {
      await register({ nombre, correo, password, telefono });
      setMessage("Cuenta creada correctamente con rol CLIENTE. Ya puedes iniciar sesión.");
      formElement.reset();
    } catch (requestError) {
      setError(true);
      setMessage(requestError instanceof Error ? requestError.message : "No se pudo completar el registro.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="page-shell">
      <div className="register-layout">
        <header className="intro">
          <span className="eyebrow">Tu cuenta</span>
          <h1>Hazlo tuyo.</h1>
          <p className="lead">Crea tu cuenta para guardar tus datos y tener tus fragancias favoritas siempre cerca.</p>
        </header>
        <form className="form-panel" onSubmit={handleSubmit}>
          <div className="google-signup">
            <div ref={googleButton} />
            {googleUnavailable && <p className="form-error" role="status">El registro con Google no está disponible. Inténtalo más tarde o crea una cuenta con tu correo.</p>}
            <p className="login-links">Si ya tienes una cuenta con ese correo, inicia sesión automáticamente.</p>
            <p className="google-signup__divider"><span>o regístrate con tu correo</span></p>
          </div>
          <div className="form-group"><label htmlFor="register-name">Nombre completo</label><input id="register-name" name="nombre" autoComplete="name" maxLength="120" required /></div>
          <div className="form-group"><label htmlFor="register-email">Correo electrónico</label><input id="register-email" name="email" type="email" maxLength="180" autoComplete="email" required /></div>
          <div className="form-group"><label htmlFor="register-phone">Teléfono (opcional)</label><input id="register-phone" name="telefono" maxLength="30" autoComplete="tel" /></div>
          <div className="form-group"><label htmlFor="register-password">Contraseña</label><input id="register-password" name="password" type="password" minLength="8" maxLength="72" autoComplete="new-password" required /></div>
          <div className="form-group"><label htmlFor="register-confirm">Confirmación de contraseña</label><input id="register-confirm" name="confirm" type="password" minLength="8" maxLength="72" autoComplete="new-password" required /></div>
          {message && <p className={error ? "form-error" : "form-success"} role={error ? "alert" : "status"}>{message}</p>}
          <button className="btn-submit" type="submit" disabled={busy}>{busy ? "Creando cuenta..." : "Crear cuenta"}</button>
          <p className="login-links">¿Ya tienes cuenta? <Link to="/tienda/login">Iniciar sesión</Link></p>
        </form>
      </div>
    </section>
  );
}
