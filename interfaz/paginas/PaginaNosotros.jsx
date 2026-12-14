import PremiumFragranceCard from "../components/storefront/PremiumFragranceCard.jsx";
import { products, useStoreData } from "../data/storefrontData.js";

const houseCreations = [
  {
    sku: "SKU-029",
    name: "Atelier Néroli",
    image: "house-atelier-neroli.jpeg",
    description: "Un ritual luminoso, inspirado en la frescura tranquila de una mañana nueva.",
    notes: "FLOR DE AZAHAR · PETITGRAIN · ALMIZCLE",
  },
  {
    sku: "SKU-030",
    name: "L'Essence de Casa",
    image: "house-essence-de-casa.jpeg",
    description: "La calidez de un hogar contada a través de notas suaves y envolventes.",
    notes: "BERGAMOTA · CEDRO · VAINILLA",
  },
];

export default function AboutPage() {
  const { loading, error } = useStoreData();
  const availableCreations = houseCreations
    .map((creation) => ({ ...creation, product: products.find((product) => product.sku === creation.sku) }))
    .filter((creation) => creation.product);

  return (
    <section className="page-shell">
      <header className="intro">
        <span className="eyebrow">Nuestra casa</span>
        <h1>Una esencia. Una historia. La tuya.</h1>
        <p className="lead">CASA NÉROLI nace para acercarte fragancias que despiertan recuerdos, acompañan tus rituales y expresan algo único de ti.</p>
      </header>
      <div className="split-grid">
        <section><span className="eyebrow">Nuestra mirada</span><h2>Elegir con los sentidos</h2><p>Curamos una selección de aromas con carácter, pensada para acompañar diferentes momentos y formas de ser.</p></section>
        <section><span className="eyebrow">Nuestro propósito</span><h2>Un recuerdo en la piel</h2><p>Queremos que encontrar tu fragancia sea una experiencia cercana: descubrir notas, probar sin prisa y elegir aquello que se siente propio.</p></section>
      </div>
      <section className="premium-collection">
        <header className="premium-collection__heading">
          <div>
            <span className="eyebrow">HECHAS EN CASA · ATELIER 01—02</span>
            <h2>Creaciones de la casa.</h2>
          </div>
          <p>Fragancias creadas en casa, con notas propias y listas para acompañar tus rituales.</p>
        </header>
        <div className="premium-fragrance-grid premium-fragrance-grid--two">
          {availableCreations.map((creation, index) => (
            <PremiumFragranceCard
              key={creation.sku}
              product={{ ...creation.product, ...creation, description: creation.description }}
              index={index}
              collection="HECHA EN CASA"
            />
          ))}
        </div>
        {loading && availableCreations.length === 0 && <p role="status">Cargando las fragancias de la casa…</p>}
        {error && availableCreations.length === 0 && <p className="form-error" role="alert">{error}</p>}
        {!loading && !error && availableCreations.length === 0 && <p>Pronto estarán disponibles nuestras fragancias hechas en casa.</p>}
      </section>
    </section>
  );
}
