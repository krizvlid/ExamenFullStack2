import PremiumFragranceCard from "../componentes/escaparate/TarjetaPerfumePremium.jsx";

const limitedEditions = [
  {
    name: "Néroli de Nuit",
    image: "limited-neroli-de-nuit.jpeg",
    description: "La última luz del jardín, convertida en una estela cálida y serena.",
    notes: "NÉROLI · ÁMBAR SUAVE · MADERAS",
  },
  {
    name: "Bois d'Ambre",
    image: "limited-bois-dambre.jpeg",
    description: "Un acorde profundo que envuelve los sentidos con elegancia.",
    notes: "CEDRO · INCIENSO · ÁMBAR",
  },
  {
    name: "Rose Velours",
    image: "limited-rose-velours.jpeg",
    description: "Una interpretación íntima de la rosa, suave y llena de carácter.",
    notes: "ROSA · PIMIENTA ROSA · SÁNDALO",
  },
];

export default function OffersPage() {
  return (
    <section className="page-shell premium-page">
      <header className="store-intro">
        <span className="eyebrow">CASA NÉROLI / EDICIONES LIMITADAS</span>
        <h1>Ediciones Limitadas</h1>
        <p className="lead">Piezas de autor concebidas para dejar una huella irrepetible.</p>
      </header>
      <div className="premium-collection__heading">
        <div>
          <span className="eyebrow">COLECCIÓN CONCEPTUAL · 01—03</span>
          <h2>Tres piezas, una firma.</h2>
        </div>
        <p>Imágenes de presentación disponibles; los precios y datos comerciales definitivos se añadirán más adelante.</p>
      </div>
      <div className="premium-fragrance-grid">
        {limitedEditions.map((product, index) => (
          <PremiumFragranceCard key={product.name} product={product} index={index} collection="EDICIÓN LIMITADA" />
        ))}
      </div>
    </section>
  );
}
