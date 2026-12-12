import PerfumeArtwork from "./PerfumeArtwork.jsx";
import { imageUrl } from "../../data/storefrontData.js";

export default function PremiumFragranceCard({ product, index, collection }) {
  const reference = String(index + 1).padStart(2, "0");

  return (
    <article className="premium-fragrance-card">
      <div className="premium-fragrance-card__art">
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
        <span className="premium-fragrance-card__status">Concepto temporal · Próximamente</span>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <span className="premium-fragrance-card__notes">{product.notes}</span>
      </div>
    </article>
  );
}
