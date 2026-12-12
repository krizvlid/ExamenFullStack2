import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { formatPrice } from "../data/storefrontData.js";
import PerfumeArtwork from "../components/storefront/PerfumeArtwork.jsx";

export default function PaymentSuccessPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const receiptId = searchParams.get("id");
  const [order, setOrder] = useState(location.state?.order ?? null);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState(location.state?.cleanupWarning ?? "");

  useEffect(() => {
    if (order || !receiptId) return undefined;
    let active = true;
    api.get(`/api/v1/boletas/${receiptId}`)
      .then((receipt) => {
        if (active) setOrder(receipt);
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "No se pudo cargar la boleta.");
      });
    return () => { active = false; };
  }, [order, receiptId]);

  if (error) {
    return <section className="page-shell"><p className="form-error" role="alert">{error}</p><Link className="store-text-link" to="/">Volver al inicio</Link></section>;
  }
  if (!order) {
    return <section className="page-shell">{receiptId ? "Cargando boleta…" : <><h1>No hay una boleta para mostrar.</h1><Link className="store-text-link" to="/">Volver al inicio</Link></>}</section>;
  }

  const details = order.detalles || [];
  return (
    <section className="page-shell payment-result">
      <span className="eyebrow">Compra confirmada</span>
      <h1 className="store-page-title">Gracias por tu compra.</h1>
      {warning && <p className="form-error" role="alert">{warning}</p>}
      <p className="payment-result__order">Número de boleta: <strong>{order.numero || order.id}</strong></p>
      <p>Estado: <strong>{String(order.estado).replace(/_/g, " ")}</strong></p>
      <p>{order.correoUsuario}</p>
      <div className="payment-result__items">
        {details.map((item, index) => (
          <div className="checkout-summary__item" key={`${item.productoId}-${index}`}>
            <PerfumeArtwork name={item.nombreProducto} variant={item.productoId} />
            <span>{item.nombreProducto} · {item.talla || "Única"} × {item.cantidad}</span>
            <strong>{formatPrice(item.subtotal)}</strong>
          </div>
        ))}
      </div>
      <p className="payment-result__total">Total <strong>{formatPrice(order.total)}</strong></p>
      <Link className="store-button payment-result__button" to="/">Volver a la tienda</Link>
    </section>
  );
}
