import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../servicioApi.js";
import { formatPrice, refreshCollection } from "../datos/DatosTienda.js";
import { useCart } from "../componentes/carrito/ContextoCarrito.jsx";

export default function PaymentSuccessPage() {
  const [searchParams] = useSearchParams();
  const buyOrder = searchParams.get("order");
  const { clearCart } = useCart();
  const [payment, setPayment] = useState(null);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  useEffect(() => {
    if (!buyOrder) return undefined;
    let active = true;
    api.get(`/api/v1/pagos/transbank/orden/${encodeURIComponent(buyOrder)}`)
      .then((result) => {
        if (result.estado !== "PAGADO") {
          throw new Error("Transbank aún no confirma este pago. Si ya completaste la operación, vuelve a cargar esta página.");
        }
        if (active) {
          setPayment(result);
          try {
            clearCart();
          } catch {
            setError("El pago fue aprobado, pero no se pudo vaciar el carrito guardado.");
          }
          refreshCollection("productos").catch(() => {
            if (active) setWarning("No se pudo actualizar el stock del catálogo.");
          });
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "No se pudo cargar la boleta.");
      });
    return () => { active = false; };
  }, [buyOrder, clearCart]);

  return (
    <section className="page-shell payment-result">
      <span className="eyebrow">{payment ? "Compra confirmada" : "Validando pago"}</span>
      <h1 className="store-page-title">{payment ? "Gracias por tu compra." : "Confirmando tu pago."}</h1>
      {error && <p className="form-error" role="alert">{error}</p>}
      {warning && <p role="status">{warning}</p>}
      {!error && !payment && <p>Estamos verificando la respuesta de Transbank.</p>}
      {payment && (
        <>
          <p className="payment-result__order">Número de orden: <strong>{payment.buyOrder}</strong></p>
          <p>Estado: <strong>{payment.estado}</strong></p>
          <p className="payment-result__total">Total pagado: <strong>{formatPrice(payment.total)}</strong></p>
        </>
      )}
      <Link className="store-button payment-result__button" to="/">Volver a la tienda</Link>
    </section>
  );
}
