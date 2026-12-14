import { useEffect, useState } from "react";
import { api } from "../../servicioApi.js";

export default function ContactMessagesPage() {
  const [messages, setMessages] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/api/v1/contacto")
      .then((records) => {
        if (active) setMessages(records);
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "No se pudieron cargar los mensajes.");
      });
    return () => { active = false; };
  }, []);

  return (
    <>
      <div className="admin-page-heading">
        <div><h1>Mensajes de contacto</h1><p>Consultas recibidas desde la tienda.</p></div>
      </div>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <section className="admin-card">
        {messages === null
          ? <div className="admin-empty">Cargando mensajes…</div>
          : messages.length === 0
            ? <div className="admin-empty">Todavía no hay mensajes recibidos.</div>
            : (
              <div className="admin-table-wrap">
                <table className="table admin-table">
                  <thead><tr><th>Fecha</th><th>Contacto</th><th>Mensaje</th></tr></thead>
                  <tbody>{messages.map((message) => (
                    <tr key={message.id}>
                      <td>{message.creadoEn ? new Date(message.creadoEn).toLocaleString("es-CL") : "—"}</td>
                      <td><strong>{message.nombre}</strong><br /><a href={`mailto:${message.correo}`}>{message.correo}</a></td>
                      <td className="admin-contact-message">{message.comentario}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
      </section>
    </>
  );
}
