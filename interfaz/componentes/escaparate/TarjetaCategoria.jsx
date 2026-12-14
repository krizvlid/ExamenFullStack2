import { Link } from "react-router-dom";
import PerfumeArtwork from "./IlustracionPerfume.jsx";

export default function CategoryCard({ category }) {
  return (
    <Link className="category-card" to={`/tienda/categoria/${category.slug}`}>
      <PerfumeArtwork name={category.name} variant={category.id} />
      <span className="category-card__content">
        <strong>{category.name}</strong>
        <span>{category.description}</span>
        <span className="store-text-link">Explorar colección</span>
      </span>
    </Link>
  );
}
