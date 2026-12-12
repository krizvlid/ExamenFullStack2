import { useStoreData } from "../data/storefrontData.js";

export default function OffersPage() {
  const { error } = useStoreData();

  return (
    <section className="page-shell">
      <header className="store-intro">
        <span className="eyebrow">SAKE D. BINKS / SELECCIÓN ESPECIAL</span>
        <h1>Ofertas</h1>
        <p className="lead">Una selección de piezas esenciales para descubrir esta temporada.</p>
      </header>
      {error
        ? <p className="form-error" role="alert">{error}</p>
        : <p className="empty-state">No hay ofertas activas en este momento.</p>}
    </section>
  );
}
