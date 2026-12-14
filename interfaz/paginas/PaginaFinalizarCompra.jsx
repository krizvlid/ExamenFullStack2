import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../servicioApi.js";
import { useAuth } from "../autenticacion/ContextoAutenticacion.jsx";
import { useCart } from "../componentes/carrito/ContextoCarrito.jsx";
import { formatPrice } from "../datos/DatosTienda.js";
import PerfumeArtwork from "../componentes/escaparate/IlustracionPerfume.jsx";

export default function CheckoutPage() {
  const { cart, total, storageError } = useCart();
  const { user } = useAuth();
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Object.keys(localStorage)
      .filter((key) => key.startsWith("sake_tarjetas_"))
      .forEach((key) => localStorage.removeItem(key));
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (cart.length === 0) {
      setError("Agrega productos antes de pagar.");
      return;
    }

    setError("");
    setBusy(true);
    try {
      const payment = await api.post("/api/v1/pagos/transbank", {
        nombre: user.nombre,
        correo: user.correo,
        direccion: address.trim(),
        items: cart.map((item) => ({
          productoId: Number(item.id),
          cantidad: Number(item.quantity),
        })),
      });
      if (!payment?.url || !payment?.token) {
        throw new Error("Transbank no devolvió los datos para iniciar el pago.");
      }

      const paymentForm = document.createElement("form");
      paymentForm.method = "POST";
      paymentForm.action = payment.url;
      const tokenInput = document.createElement("input");
      tokenInput.type = "hidden";
      tokenInput.name = "token_ws";
      tokenInput.value = payment.token;
      paymentForm.appendChild(tokenInput);
      document.body.appendChild(paymentForm);
      paymentForm.submit();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "No se pudo iniciar el pago.");
      setBusy(false);
    }
  }

  return (
    <section className="page-shell">
      <span className="eyebrow">Finalizar compra</span>
      <h1 className="store-page-title">Confirmar tu compra.</h1>
      {storageError && <p className="form-error" role="alert">{storageError}</p>}
      {cart.length === 0 ? (
        <div className="cart-empty">
          <p>Tu cesta está vacía.</p>
          <Link className="store-text-link" to="/">Volver al inicio</Link>
        </div>
      ) : (
        <div className="checkout-layout">
          <form className="checkout-panel" onSubmit={handleSubmit}>
            <p className="saved-data">Compra para {user?.nombre} · {user?.correo}</p>
            <label className="form-field">
              <span>Dirección de entrega</span>
              <input
                autoComplete="street-address"
                required
                maxLength={500}
                value={address}
                onChange={(event) => setAddress(event.target.value)}
              />
            </label>
            <p>El total y el stock se validan en el servidor. Ingresarás los datos de pago directamente en Transbank; esta tienda no solicita ni almacena datos de tarjeta.</p>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="store-button" type="submit" disabled={busy}>
              {busy ? "Conectando con Transbank..." : "Pagar con Webpay"}
            </button>
          </form>
          <aside className="cart-summary checkout-summary">
            <h2>Resumen</h2>
            {cart.map((item) => (
              <div className="checkout-summary__item" key={`${item.id}-${item.size}-${item.color}`}>
                <PerfumeArtwork name={item.name} variant={item.id} />
                <span>{item.name} · {item.size} × {item.quantity}</span>
                <strong>{formatPrice(item.price * item.quantity)}</strong>
              </div>
            ))}
            <p><span>Total estimado</span><strong>{formatPrice(total)}</strong></p>
            <Link className="store-text-link" to="/carrito">Volver al carrito</Link>
          </aside>
        </div>
      )}
    </section>
  );
}
