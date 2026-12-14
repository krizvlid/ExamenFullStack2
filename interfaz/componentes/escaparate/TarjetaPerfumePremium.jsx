import { Link } from "react-router-dom";
import PerfumeArtwork from "./IlustracionPerfume.jsx";
import { formatPrice, imageUrl } from "../../datos/DatosTienda.js";

export default function PremiumFragranceCard({ product, index, collection }) {
  const reference = String(index + 1).padStart(2, "0");
  const productUrl = product.id ? `/tienda/detalle/${product.id}` : null;

  return (
    <article className="premium-fragrance-card">
      <div className="premium-fragrance-card__art">
        {productUrl && (
          <Link className="premium-fragrance-card__art-link" to={productUrl} aria-label={`Ver ${product.name}`} />
        )}
        {product.image ? (
          <img
            className="premium-fragrance-card__image"
            src={imageUrl(product.image)}
            alt={`Perfume ${product.name} de CASA NÉROLI`}
            loading="lazy"
          />
        ) : (
          <PerfumeArtwork name={product.name} variant={index + 1} />
        )}
        <span className="premium-fragrance-card__collection">{collection}</span>
        {!product.image && <span className="premium-fragrance-card__reference">{reference}</span>}
      </div>
      <div className="premium-fragrance-card__copy">
        <span className="premium-fragrance-card__status">
          {productUrl ? "Disponible para comprar" : "Concepto temporal · Próximamente"}
        </span>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <span className="premium-fragrance-card__notes">{product.notes}</span>
        {productUrl && (
          <>
            <strong className="premium-fragrance-card__price">{formatPrice(product.price)}</strong>
            <Link className="btn-add-cart premium-fragrance-card__buy" to={productUrl}>Ver y comprar</Link>
          </>
        )}
      </div>
    </article>
  );
}
