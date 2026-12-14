import { Link } from "react-router-dom";
import { articles } from "../data/storefrontData.js";

export default function BlogsPage() {
  return (
    <section className="page-shell">
      <header className="intro">
        <span className="eyebrow">BLOGS / ACTUALIDAD</span>
        <h1>Noticias del mundo del perfume.</h1>
        <p className="lead">Actualidad, ciencia e ideas del sector de las fragancias, resumidas y con sus fuentes.</p>
      </header>
      <div className="blog-grid">
        {articles.map((article) => (
          <article className="blog-card" key={article.id}>
            <Link className="blog-card__visual" to={`/tienda/blogs/${article.id}`}>
              <img src={article.image} alt={article.imageAlt} loading="lazy" decoding="async" />
            </Link>
            <div className="blog-card-content">
              <p className="blog-card__image-credit">
                Imagen: <a href={article.sourceUrl} target="_blank" rel="noreferrer">{article.source}</a>
              </p>
              <span className="eyebrow">{article.category}</span>
              <time className="blog-card__date" dateTime={article.publishedAt}>{article.publishedLabel}</time>
              <h2>{article.title}</h2>
              <p>{article.summary}</p>
              <Link className="text-link" to={`/tienda/blogs/${article.id}`}>Leer noticia</Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
