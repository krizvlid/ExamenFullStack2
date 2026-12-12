import { Link } from "react-router-dom";

export default function PaymentErrorPage() {
  return (
    <section className="page-shell payment-result">
      <span className="eyebrow">Compra no confirmada</span>
      <h1 className="store-page-title">No se pudo completar la compra.</h1>
      <p>La boleta no se creó. Revisa tu carrito e inténtalo nuevamente.</p>
      <Link className="store-button payment-result__button" to="/tienda/checkout">Volver al checkout</Link>
    </section>
  );
}
