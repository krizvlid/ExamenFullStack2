import { Link, useParams } from "react-router-dom";
import ProductCard from "../componentes/escaparate/TarjetaProducto.jsx";
import { categories, isStorefrontCategory, isStorefrontProduct, limitCategoryProducts, products, useStoreData } from "../datos/DatosTienda.js";

const categoryAliases = {
  ninos: "ninos",
  accesorios: "accesorios",
  mujer: "mujer",
  hombre: "hombre",
};

export default function CategoryCatalogPage({ categoryId: fixedCategoryId }) {
  const { categoryId } = useParams();
  const { loading, error } = useStoreData();
  const requestedCategoryId = fixedCategoryId || categoryId;
  const slug = categoryAliases[requestedCategoryId] || requestedCategoryId;
  const category = categories.filter(isStorefrontCategory).find((item) => item.slug === slug);

  if (loading && categories.length === 0) {
    return <section className="page-shell" aria-live="polite">Cargando categoría…</section>;
  }
  if (error && categories.length === 0) {
    return <section className="page-shell"><p className="form-error" role="alert">{error}</p></section>;
  }
  if (!category) {
    return <section className="page-shell"><h1>Categoría no encontrada</h1><Link className="text-link" to="/">Volver a la tienda</Link></section>;
  }

  const categoryProducts = limitCategoryProducts(
    category.slug,
    products.filter((product) => product.category === category.id && isStorefrontProduct(product)),
  );
  return (
    <section className="page-shell">
      <header className="store-intro">
        <span className="eyebrow">CASA NÉROLI / FAMILIAS</span>
        <h1>{category.name}</h1>
        <p className="lead">{category.description}</p>
      </header>
      <div className="product-grid">
        {categoryProducts.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
      {categoryProducts.length === 0 && <p className="empty-state">Aún no hay productos en esta categoría.</p>}
    </section>
  );
}
