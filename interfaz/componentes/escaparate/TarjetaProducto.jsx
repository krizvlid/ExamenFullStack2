import { Link } from "react-router-dom";
import { formatPrice, getStorefrontImage, imageUrl } from "../../datos/DatosTienda.js";
import PerfumeArtwork from "./IlustracionPerfume.jsx";

export default function ProductCard({ product }) {
  const image = getStorefrontImage(product);

  return (
    <article className="product-card">
      <Link className="product-card__image" to={`/tienda/detalle/${product.id}`}>
        {image
          ? <img src={imageUrl(image)} alt={`Perfume ${product.name}`} />
          : <PerfumeArtwork name={product.name} variant={product.id} />}
      </Link>
      <div className="product-card__info">
        <span>{product.name}</span>
        <strong>{formatPrice(product.price)}</strong>
      </div>
    </article>
  );
}
