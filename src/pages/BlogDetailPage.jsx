import { Link, useParams } from "react-router-dom";
import { articles } from "../data/storefrontData.js";

export default function BlogDetailPage() {
  const { slug } = useParams();
  const article = articles.find((item) => item.id === slug);

  if (!article) {
    return <section className="page-shell"><h1>Artículo no encontrado</h1><Link className="store-text-link" to="/tienda/blogs">Volver a los blogs</Link></section>;
  }

  return (
    <section className="page-shell">
      <article className="article">
        <span className="eyebrow">{article.category}</span>
        <h1>{article.title}</h1>
        <p className="article-meta">
          <time dateTime={article.publishedAt}>{article.publishedLabel}</time>
          <span> · Fuente: {article.source}</span>
        </p>
        <figure className="article-image">
          <img src={article.image} alt={article.imageAlt} />
          <figcaption>
            Imagen: <a href={article.sourceUrl} target="_blank" rel="noreferrer">{article.source}</a>
          </figcaption>
        </figure>
        <div className="article-body">{article.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>
        <p className="article-source">
          Fuente original: <a href={article.sourceUrl} target="_blank" rel="noreferrer">{article.source}</a>
        </p>
        <Link className="text-link" to="/tienda/blogs">Volver a los Blogs</Link>
      </article>
    </section>
  );
}
