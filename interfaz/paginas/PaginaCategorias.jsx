import CategoryCard from "../componentes/escaparate/TarjetaCategoria.jsx";
import { categories, isStorefrontCategory, useStoreData } from "../datos/DatosTienda.js";

export default function CategoriesPage() {
  useStoreData();
  const storefrontCategories = categories.filter(isStorefrontCategory);
  return (
    <section className="page-shell">
      <header className="store-intro">
        <span className="eyebrow">CASA NÉROLI / FAMILIAS</span>
        <h1>Encuentra tu esencia.</h1>
        <p className="lead">Explora la selección y descubre por dónde empezar tu próximo viaje olfativo.</p>
      </header>
      <div className="category-grid">{storefrontCategories.map((category) => <CategoryCard key={category.id} category={category} />)}</div>
      {storefrontCategories.length === 0 && <p className="empty-state">Estamos preparando nuestras familias olfativas. Vuelve pronto para descubrirlas.</p>}
    </section>
  );
}
