import { Link, useSearchParams } from "react-router-dom";
import ProductCard from "../componentes/escaparate/TarjetaProducto.jsx";
import PerfumeArtwork from "../componentes/escaparate/IlustracionPerfume.jsx";
import { categories, isStorefrontCategory, isStorefrontProduct, limitCategoryProducts, products, useStoreData } from "../datos/DatosTienda.js";

export default function ProductsPage() {
  useStoreData();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get("categoria") ?? "todas";
  const storefrontCategories = categories.filter(isStorefrontCategory);
  const storefrontProducts = products.filter(isStorefrontProduct);
  const categoryProducts = activeCategory === "todas"
    ? storefrontProducts
    : storefrontProducts.filter((product) => product.categorySlug === activeCategory);
  const visibleProducts = limitCategoryProducts(activeCategory, categoryProducts);
  const activeName = storefrontCategories.find((category) => category.slug === activeCategory)?.name;

  return (
    <section className="page-shell">
      <header className="store-intro">
        <span className="eyebrow">CASA NÉROLI / PERFUMERÍA</span>
        <h1>{activeName ?? "Fragancias"}</h1>
        <p className="lead">Esencias elegidas para acompañarte de cerca y dejar una huella propia.</p>
      </header>
      <nav className="filter-row" aria-label="Filtrar productos por categoría">
        <button className={activeCategory === "todas" ? "is-active" : ""} onClick={() => setSearchParams({})}>Todo</button>
        {storefrontCategories.map((category) => (
          <button
            className={activeCategory === category.slug ? "is-active" : ""}
            key={category.id}
            onClick={() => setSearchParams({ categoria: category.slug })}
          >
            {category.name}
          </button>
        ))}
      </nav>
      <div className="product-grid">
        {visibleProducts.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
      {visibleProducts.length === 0 && (
        <div className="perfume-empty-state">
          <PerfumeArtwork name="Próximamente" variant={1} />
          <div><span className="perfume-kicker">PRÓXIMAMENTE</span><h2>Estamos preparando nuestra primera selección.</h2><p>Muy pronto podrás descubrir las fragancias de CASA NÉROLI. Mientras tanto, cuéntanos qué aromas te gustan.</p><Link className="perfume-text-link" to="/tienda/contacto">Escríbenos <span aria-hidden="true">↗</span></Link></div>
        </div>
      )}
    </section>
  );
}
