import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { useCart } from "../components/cart/CartContext.jsx";
import { formatPrice, refreshCollection } from "../data/storefrontData.js";
import PerfumeArtwork from "../components/storefront/PerfumeArtwork.jsx";

export default function CheckoutPage() {
  const { cart, total, storageError, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (cart.length === 0) {
      setError("Agrega productos antes de emitir la boleta.");
      return;
    }

    setError("");
    setBusy(true);
    try {
      const receipt = await api.post("/api/v1/boletas", {
        usuarioId: Number(user.id),
        detalles: cart.map((item) => ({
          productoId: Number(item.id),
          cantidad: Number(item.quantity),
        })),
      });
      const order = {
        ...receipt,
        numero: String(receipt.id),
        detalles: receipt.detalles.map((detail) => {
          const item = cart.find((entry) => String(entry.id) === String(detail.productoId));
          return {
            ...detail,
            imagen: item?.image || "",
            talla: item?.size || "Única",
          };
        }),
      };
      const warnings = [];
      try {
        await refreshCollection("productos");
      } catch {
        warnings.push("La boleta se creó, pero no se pudo actualizar el catálogo.");
      }
      try {
        clearCart();
      } catch {
        warnings.push("No se pudo vaciar el carrito guardado en este navegador.");
      }
      navigate(`/tienda/pago-correcto?id=${receipt.id}`, { replace: true, state: { order, cleanupWarning: warnings.join(" ") } });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "No se pudo crear la boleta.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="page-shell">
      <span className="eyebrow">Checkout</span>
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
            <p className="saved-data">Boleta para {user?.nombre} · {user?.correo}</p>
            <p>El backend volverá a calcular los precios y verificará el stock disponible antes de confirmar.</p>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="store-button" type="submit" disabled={busy}>
              {busy ? "Creando boleta..." : "Confirmar compra"}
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
