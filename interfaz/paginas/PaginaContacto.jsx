import { useState } from "react";
import { api } from "../servicioApi.js";

export default function ContactPage() {
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setError("");
    setSent(false);
    setSending(true);

    try {
      await api.post("/api/v1/contacto", {
        nombre: String(formData.get("nombre") || "").trim(),
        correo: String(formData.get("correo") || "").trim(),
        comentario: String(formData.get("comentario") || "").trim(),
      });
      form.reset();
      setMessage("");
      setSent(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No se pudo guardar el mensaje.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="page-shell">
      <div className="form-layout">
        <header className="contact-intro">
          <span className="eyebrow">Hablemos</span>
          <h1>Estamos para ayudarte.</h1>
          <p className="lead">Escríbenos y responderemos a la brevedad. Cuéntanos qué necesitas con el mayor detalle posible.</p>
        </header>
        <form className="contact-box" onSubmit={handleSubmit}>
          <div className="form-group"><label htmlFor="contact-name">Nombre</label><input id="contact-name" name="nombre" type="text" maxLength="100" autoComplete="name" required /></div>
          <div className="form-group"><label htmlFor="contact-email">Correo</label><input id="contact-email" name="correo" type="email" maxLength="100" autoComplete="email" required /></div>
          <div className="form-group"><label htmlFor="contact-comment">Comentario</label><textarea id="contact-comment" name="comentario" maxLength="500" required value={message} onChange={(event) => setMessage(event.target.value)} /><div className="char-counter">{message.length}/500</div></div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn-submit" type="submit" disabled={sending}>{sending ? "Guardando..." : "Enviar mensaje"}</button>
          {sent && <p className="form-success" role="status">Tu mensaje quedó guardado. Lo revisaremos desde administración.</p>}
        </form>
      </div>
    </section>
  );
}
