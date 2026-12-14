import { Link, useSearchParams } from "react-router-dom";

export default function PaymentErrorPage() {
  const [searchParams] = useSearchParams();
  const status = searchParams.get("payment");
  const message = status === "cancelled"
    ? "Cancelaste el pago en Transbank. Tu carrito sigue disponible."
    : status === "rejected"
      ? "Transbank no aprobó el pago. Tu carrito sigue disponible para intentarlo nuevamente."
      : status === "verification"
        ? "No pudimos confirmar el resultado con Transbank. Revisa tu comprobante antes de volver a pagar."
        : status === "timeout"
          ? "El tiempo para completar el pago venció. Tu carrito sigue disponible para intentarlo nuevamente."
          : "La compra no se confirmó. Revisa tu carrito e inténtalo nuevamente.";

  return (
    <section className="page-shell payment-result">
      <span className="eyebrow">Compra no confirmada</span>
      <h1 className="store-page-title">No se pudo completar la compra.</h1>
      <p>{message}</p>
      <Link className="store-button payment-result__button" to="/tienda/checkout">Volver a finalizar la compra</Link>
    </section>
  );
}
