export default function PerfumeArtwork({ name = "Esencia", variant = 1 }) {
  const tone = (Math.abs(Number(variant) || 0) % 3) + 1;
  return (
    <span className={`perfume-artwork perfume-artwork--${tone}`} role="img" aria-label={`Ilustración temporal para ${name}`}>
      <span className="perfume-artwork__glow" />
      <span className="perfume-artwork__bottle">
        <span className="perfume-artwork__cap" />
        <span className="perfume-artwork__neck" />
        <span className="perfume-artwork__glass">
          <span className="perfume-artwork__label"><small>CASA</small><strong>NÉROLI</strong></span>
        </span>
      </span>
      <span className="perfume-artwork__wordmark">EAU DE PARFUM</span>
    </span>
  );
}
