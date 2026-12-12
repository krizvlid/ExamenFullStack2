import { Link } from "react-router-dom";
import { formatPrice } from "../../data/storefrontData.js";
import PerfumeArtwork from "./PerfumeArtwork.jsx";

export default function ProductCard({ product }) {
  return (
    <article className="product-card">
      <Link className="product-card__image" to={`/tienda/detalle/${product.id}`}>
        <PerfumeArtwork name={product.name} variant={product.id} />
      </Link>
      <div className="product-card__info">
        <span>{product.name}</span>
        <strong>{formatPrice(product.price)}</strong>
      </div>
    </article>
  );
}
