import { Link } from "react-router-dom";
import CategoryCard from "../componentes/escaparate/TarjetaCategoria.jsx";
import { categories, isStorefrontCategory, useStoreData } from "../datos/DatosTienda.js";

const fragranceFamilies = [
  { number: "01", name: "Florales", notes: "Pétalos, luz suave y una elegancia que permanece." },
  { number: "02", name: "Amaderados", notes: "Maderas cálidas, piel y profundidad envolvente." },
  { number: "03", name: "Frescos", notes: "Cítricos luminosos para empezar de nuevo." },
];

export default function HomePage() {
  useStoreData();
  const storefrontCategories = categories.filter(isStorefrontCategory);
  return (
    <div className="perfume-home">
      <section className="perfume-hero" aria-labelledby="hero-title">
        <div className="perfume-hero__copy">
          <span className="perfume-kicker">CASA NÉROLI · PERFUMERÍA DE AUTOR</span>
          <h1 id="hero-title">El arte de<br /><em>dejar huella.</em></h1>
          <p>Fragancias que hablan de ti antes de que digas una palabra. Encuentra esa nota que se siente como propia.</p>
          <span className="perfume-hero__footnote">ESENCIAS PARA TODOS LOS DÍAS, RECUERDOS PARA SIEMPRE.</span>
        </div>
        <div className="perfume-hero__still-life">
          <img
            className="perfume-hero__image"
            src="/Imagenes/hero-casa-neroli.jpeg"
            alt="Frasco CASA NÉROLI Eau de Parfum sobre una superficie de piedra clara."
          />
          <span className="perfume-hero__caption">01 / ESENCIA</span>
        </div>
      </section>

      <section className="perfume-promise" aria-label="Nuestra selección">
        <span>Una selección curada</span><i aria-hidden="true">✳</i>
        <span>Envíos a todo Chile</span><i aria-hidden="true">✳</i>
        <span>Tu próxima esencia favorita</span>
      </section>

      {storefrontCategories.length > 0 && (
        <section className="perfume-families" aria-labelledby="catalog-categories-title">
          <header className="perfume-section-heading">
            <div><span className="perfume-kicker">ELIGE TU COLECCIÓN</span><h2 id="catalog-categories-title">Descubre un aroma para ti.</h2></div>
          </header>
          <div className="category-grid home-category-grid">
            {storefrontCategories.map((category) => <CategoryCard key={category.id} category={category} />)}
          </div>
        </section>
      )}

      <section className="perfume-families" aria-labelledby="families-title">
        <header className="perfume-section-heading">
          <div><span className="perfume-kicker">ENCUENTRA TU NOTA</span><h2 id="families-title">Un aroma para cada versión de ti.</h2></div>
        </header>
        <div className="perfume-family-grid">
          {fragranceFamilies.map((family, index) => (
            <article className={`perfume-family perfume-family--${index + 1}`} key={family.number}>
              <span className="perfume-family__number">{family.number}</span>
              <span className="perfume-family__content"><strong>{family.name}</strong><span>{family.notes}</span></span>
            </article>
          ))}
        </div>
      </section>

      <section className="perfume-story">
        <div className="perfume-story__art" aria-hidden="true"><span className="perfume-story__orbit" /><span className="perfume-story__flower">✳</span></div>
        <div className="perfume-story__copy">
          <span className="perfume-kicker">UN RITUAL, NO UNA RUTINA</span>
          <h2>Hay cosas que no se ven.<br /><em>Y lo cambian todo.</em></h2>
          <p>Creemos en los pequeños gestos que hacen tuyo un día. Una gota en la piel, una nota que vuelve, una esencia que se convierte en parte de tu historia.</p>
          <Link className="perfume-text-link" to="/tienda/nosotros">Conoce lo hecho en casa <span aria-hidden="true">↗</span></Link>
        </div>
      </section>

      <section className="perfume-cta">
        <span className="perfume-kicker">TU PRÓXIMO FAVORITO TE ESTÁ ESPERANDO</span>
        <h2>Déjate encontrar.</h2>
      </section>
    </div>
  );
}
