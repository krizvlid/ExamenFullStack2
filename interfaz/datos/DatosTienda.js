import { useEffect, useState, useSyncExternalStore } from "react";
import { api } from "../servicioApi.js";

const publicCollections = ["productos", "categorias"];
const endpoints = {
  productos: "/api/v1/productos",
  categorias: "/api/v1/categorias",
  ordenes: "/api/v1/boletas",
  usuarios: "/api/v1/usuarios",
};
const records = {
  productos: [],
  categorias: [],
  ordenes: [],
  usuarios: [],
};
const pendingRequests = new Map();
const listeners = new Set();
let version = 0;

export const defaultProductDescription = "Una composición creada para acompañarte de cerca. Cada nota evoluciona sobre la piel y deja una estela única.";
export const defaultProductMaterials = "Familia olfativa y notas de la fragancia. Conservar en un lugar fresco, seco y alejado de la luz directa.";

function slugify(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function publish() {
  version += 1;
  listeners.forEach((listener) => listener());
}

function mapCategory(category) {
  return {
    id: Number(category.id),
    slug: slugify(category.nombre),
    name: category.nombre,
    image: category.imagen || "",
    description: category.descripcion || "",
  };
}

function mapProduct(product) {
  const image = product.imagenPrincipal || "";
  const images = Array.isArray(product.galeria) && product.galeria.length
    ? [...product.galeria]
    : image ? [image] : [];
  const name = product.nombre || "";
  const sku = product.sku || "";
  return {
    id: Number(product.id),
    sku,
    code: sku,
    name,
    stockName: name.toUpperCase(),
    category: Number(product.categoriaId),
    categorySlug: slugify(product.categoriaNombre),
    categoryId: Number(product.categoriaId),
    categoryName: product.categoriaNombre || "",
    price: Number(product.precio),
    stock: Number(product.stock),
    description: product.descripcion || "",
    materials: "",
    image,
    thumbImage: image,
    images,
    catalogImages: images,
    sizes: Array.isArray(product.tallas) ? [...product.tallas] : [],
    color: product.color || "Único",
  };
}

function mapUser(user) {
  return {
    id: Number(user.id),
    nombre: user.nombre,
    email: user.correo,
    correo: user.correo,
    telefono: user.telefono || "",
    rol: user.rol,
    role: user.rol,
    creadoEn: user.creadoEn,
  };
}

function mapReceipt(receipt) {
  const items = (receipt.detalles || []).map((detail) => ({
    id: detail.productoId,
    productId: detail.productoId,
    sku: detail.sku,
    name: detail.nombreProducto,
    quantity: Number(detail.cantidad),
    price: Number(detail.precioUnitario),
    subtotal: Number(detail.subtotal),
  }));
  return {
    id: Number(receipt.id),
    numero: String(receipt.id),
    usuarioId: Number(receipt.usuarioId),
    correo: receipt.correoUsuario,
    creadoEn: receipt.fecha,
    estado: receipt.estado,
    total: Number(receipt.total),
    items,
  };
}

function mapCollection(collection, response) {
  const mapper = {
    productos: mapProduct,
    categorias: mapCategory,
    ordenes: mapReceipt,
    usuarios: mapUser,
  }[collection];
  if (!mapper) throw new Error(`Colección no reconocida: ${collection}`);
  if (!Array.isArray(response)) throw new TypeError(`El servidor devolvió una lista inválida para ${collection}.`);
  return response.map(mapper);
}

async function loadCollection(collection) {
  if (!endpoints[collection]) throw new Error(`Colección no reconocida: ${collection}`);
  if (!pendingRequests.has(collection)) {
    const request = api.get(endpoints[collection])
      .then((response) => {
        records[collection] = mapCollection(collection, response);
        publish();
        return records[collection];
      })
      .finally(() => pendingRequests.delete(collection));
    pendingRequests.set(collection, request);
  }
  return pendingRequests.get(collection);
}

export function refreshCollection(collection) {
  return loadCollection(collection);
}

export function useStoreData(collections = publicCollections) {
  const collectionKey = [...new Set(collections)].sort().join("|");
  const currentVersion = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => version,
    () => version,
  );
  const [status, setStatus] = useState({ loading: true, error: "" });

  useEffect(() => {
    let active = true;
    const requestedCollections = collectionKey ? collectionKey.split("|") : [];
    setStatus({ loading: requestedCollections.length > 0, error: "" });
    Promise.all(requestedCollections.map(loadCollection))
      .then(() => {
        if (active) setStatus({ loading: false, error: "" });
      })
      .catch((error) => {
        const message = error instanceof Error ? error.message : "No se pudieron cargar los datos.";
        if (active) setStatus({ loading: false, error: message });
        window.dispatchEvent(new CustomEvent("sake:data-error", { detail: message }));
      });
    return () => { active = false; };
  }, [collectionKey]);

  return { ...status, version: currentVersion };
}

export function listRecords(collection) {
  if (!records[collection]) throw new Error(`Colección no reconocida: ${collection}`);
  return structuredClone(records[collection]);
}

export function getRecord(collection, id) {
  if (!records[collection]) throw new Error(`Colección no reconocida: ${collection}`);
  const record = records[collection].find((item) => String(item.id) === String(id));
  return record ? structuredClone(record) : null;
}

function toApiRequest(collection, record) {
  if (collection === "categorias") {
    return {
      nombre: record.name,
      imagen: record.image,
      descripcion: record.description || "",
    };
  }
  if (collection === "productos") {
    return {
      sku: record.sku,
      nombre: record.name,
      descripcion: record.description || "",
      precio: Number(record.price),
      stock: Number(record.stock),
      imagenPrincipal: record.image,
      galeria: record.images?.length ? record.images : [record.image],
      tallas: record.sizes?.length ? record.sizes : ["Única"],
      color: record.color || "Único",
      categoriaId: Number(record.categoryId ?? record.category),
    };
  }
  if (collection === "usuarios") {
    return {
      nombre: record.nombre,
      correo: record.correo || record.email,
      ...(record.password ? { password: record.password } : {}),
      telefono: record.telefono || "",
      rol: record.rol,
    };
  }
  throw new Error(`La colección ${collection} no permite esta operación.`);
}

function addOrReplace(collection, record) {
  const index = records[collection].findIndex((item) => String(item.id) === String(record.id));
  records[collection] = index < 0
    ? [...records[collection], record]
    : records[collection].map((item, itemIndex) => itemIndex === index ? record : item);
  publish();
}

export async function createRecord(collection, record) {
  const response = await api.post(endpoints[collection], toApiRequest(collection, record));
  const mapper = { productos: mapProduct, categorias: mapCategory, usuarios: mapUser }[collection];
  if (!mapper) throw new Error(`La colección ${collection} no permite esta operación.`);
  const created = mapper(response);
  addOrReplace(collection, created);
  return structuredClone(created);
}

export async function updateRecord(collection, id, changes) {
  const current = getRecord(collection, id);
  if (!current) throw new Error(`No existe el registro "${id}".`);
  const response = await api.put(`${endpoints[collection]}/${id}`, toApiRequest(collection, { ...current, ...changes }));
  const mapper = { productos: mapProduct, categorias: mapCategory, usuarios: mapUser }[collection];
  if (!mapper) throw new Error(`La colección ${collection} no permite esta operación.`);
  const updated = mapper(response);
  addOrReplace(collection, updated);
  return structuredClone(updated);
}

export async function deleteRecord(collection, id) {
  await api.delete(`${endpoints[collection]}/${id}`);
  records[collection] = records[collection].filter((item) => String(item.id) !== String(id));
  publish();
}

export let categories = records.categorias;
export let products = records.productos;
listeners.add(() => {
  categories = records.categorias;
  products = records.productos;
});

export const articles = [
  {
    id: "ifra-science-first",
    category: "Ciencia y seguridad",
    title: "IFRA lanza nueve videos sobre sus estándares de seguridad",
    summary: "La serie #ScienceFirst explica cómo se crean los estándares y cómo se aplican a ingredientes y productos perfumados.",
    publishedAt: "2026-12-08",
    publishedLabel: "8 de diciembre de 2026",
    source: "IFRA",
    sourceUrl: "https://ifrafragrance.org/latest-updates/ifra-news/sciencefirst-nine-short-films-on-how-the-ifra-standards-work",
    image: "/Imagenes/ifra-blog-sciencefirst.jpg",
    imageAlt: "Campaña #ScienceFirst de IFRA sobre sus estándares de seguridad.",
    paragraphs: [
      "El 8 de diciembre de 2026, la Asociación Internacional de Fragancias (IFRA) presentó #ScienceFirst, una serie de nueve videos breves dedicados a explicar cómo funcionan sus estándares de uso.",
      "Según IFRA, estos estándares se apoyan en evaluaciones científicas independientes y pueden prohibir un ingrediente, limitar su concentración o establecer condiciones para utilizarlo. La serie también aborda dudas sobre materiales naturales y certificados de conformidad.",
      "La iniciativa busca hacer más comprensible el papel de la ciencia en la seguridad de las fragancias. IFRA anunció que publicaría un video semanal hasta el 16 de febrero de 2027.",
    ],
  },
  {
    id: "beijing-fragrance-safety",
    category: "Industria",
    title: "Expertos se reúnen en Beijing para hablar sobre seguridad de fragancias",
    summary: "Más de cien especialistas participaron en un seminario organizado por IFRA y CAFFCI sobre ciencia y regulación.",
    publishedAt: "2026-12-07",
    publishedLabel: "7 de diciembre de 2026",
    source: "IFRA",
    sourceUrl: "https://ifrafragrance.org/latest-updates/ifra-news/ifra-and-caffci-hold-fragrance-safety-seminar-in-beijing",
    image: "/Imagenes/ifra-blog-beijing.jpg",
    imageAlt: "Seminario de seguridad de fragancias de IFRA y CAFFCI en Beijing.",
    paragraphs: [
      "El 3 de diciembre de 2026, IFRA y la Asociación China de Industrias de Fragancias, Sabores y Cosméticos (CAFFCI) realizaron en Beijing un seminario internacional sobre seguridad de fragancias y sabores.",
      "De acuerdo con IFRA, asistieron más de cien especialistas en regulación, toxicología e industria. Las sesiones trataron la ciencia de seguridad y los estándares de IFRA, con aportes de instituciones y empresas del sector.",
      "El encuentro forma parte del trabajo conjunto de ambas organizaciones para promover enfoques científicos y coordinación regulatoria en China.",
    ],
  },
  {
    id: "twelve-notes-calendar",
    category: "Ingredientes",
    title: "IFRA propone descubrir doce notas aromáticas en su calendario de diciembre",
    summary: "La iniciativa presenta ingredientes, su origen y su función en un acorde, desde las notas cítricas hasta las maderas.",
    publishedAt: "2026-12-01",
    publishedLabel: "1 de diciembre de 2026",
    source: "IFRA",
    sourceUrl: "https://ifrafragrance.org/latest-updates/ifra-news/twelve-notes-of-christmas-build-a-festive-fragrance-accord-with-ifra",
    image: "/Imagenes/ifra-blog-christmas.jpg",
    imageAlt: "Calendario Twelve Notes of Christmas de IFRA.",
    paragraphs: [
      "El 1 de diciembre de 2026, IFRA abrió su calendario “Twelve notes of Christmas”. Cada día hábil hasta el 16 de diciembre, la organización presenta un ingrediente utilizado en perfumería.",
      "La publicación describe de dónde procede cada material, a qué huele y qué papel puede tener en una composición. El recorrido comienza con notas de salida como naranja dulce y jengibre, pasa por especias y termina con maderas como el cedro, además de vainilla y resinas.",
      "La propuesta invita a observar cómo se combinan ingredientes distintos para construir un acorde aromático.",
    ],
  },
];

export function imageUrl(fileName) {
  if (!fileName) return "";
  let imageName = String(fileName).replace(/\\/g, "/").replace(/^\/+/, "");
  while (/^imagenes\//i.test(imageName)) imageName = imageName.replace(/^imagenes\//i, "");
  return `/Imagenes/${imageName}`;
}

export function getStorefrontImage(product) {
  const image = product?.image || "";
  if (!image) return "";

  if (["hombre", "mujer", "ninos"].includes(product.categorySlug)) {
    const filename = String(image).split(/[\\/]/).pop();
    const prefix = { hombre: "h", mujer: "m", ninos: "n" }[product.categorySlug];
    const lastImage = product.categorySlug === "ninos" ? 4 : 6;
    return new RegExp(`^${prefix}[1-${lastImage}]\\.jpeg$`, "i").test(filename) ? image : "";
  }
  if (["mujer", "nino", "ninos"].includes(product.categorySlug)) return "";
  return image;
}

export function getProductSizeStock(product) {
  return Number(product.stock) || 0;
}

export function getProductStockCode(product) {
  return product.sku || product.code || String(product.id);
}

export function limitCategoryProducts(categorySlug, categoryProducts) {
  return categorySlug === "mujer" || categorySlug === "hombre"
    ? categoryProducts.slice(0, 6)
    : categoryProducts;
}

export function isStorefrontCategory(category) {
  return category.slug !== "accesorios";
}

export function isStorefrontProduct(product) {
  return product.categorySlug !== "accesorios";
}

export function usesPerSizeStock() {
  return false;
}

export function formatPrice(price) {
  return `${new Intl.NumberFormat("es-CL").format(Number(price) || 0)} CLP`;
}
