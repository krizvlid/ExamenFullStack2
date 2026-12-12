import { useEffect, useState, useSyncExternalStore } from "react";
import { api } from "../api.js";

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

export const defaultProductDescription = "Prenda confeccionada con tejidos seleccionados de alta calidad. Diseño de la colección actual de SAKE D. BINKS.";
export const defaultProductMaterials = "100% materiales de primera selección. Lavar a mano o ciclo delicado en agua fría.";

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
  if (!Array.isArray(response)) throw new TypeError(`El backend devolvió una lista inválida para ${collection}.`);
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
    id: "silueta",
    category: "Moda",
    title: "Adidas presenta un adelanto de su colaboración con la estrella del K-pop Jennie",
    summary: "mientras el gigante de la ropa deportiva continúa aprovechando las colaboraciones con celebridades para impulsar su crecimiento.",
    image: "Noticia1.avif",
    paragraphs: [
      "Jennie asume el papel de codiseñadora con una colección que une la funcionalidad deportiva y una estética inspirada en el ballet.",
      "La propuesta incluye prendas y complementos que reinterpretan siluetas clásicas con una energía actual, cuidando los detalles y las proporciones.",
    ],
  },
  {
    id: "texturas",
    category: "Colección",
    title: "Nueva York abraza el renacimiento de las marcas emblemáticas estadounidenses",
    summary: "La Semana de la Moda de Nueva York comenzará la próxima semana con una selección de marcas de legado estadounidense que han logrado atraer a los compradores más jóvenes de la generación Z, pese a las dificultades más amplias que atraviesa el sector del lujo a escala mundial.",
    image: "Noticia2.avif",
    paragraphs: [
      "La Semana de la Moda de Nueva York vuelve a poner en conversación a las casas de tradición estadounidense y a una nueva generación de diseñadores.",
      "Materiales reconocibles, prendas versátiles y una mirada renovada son parte de las claves que mantienen vigente este legado.",
    ],
  },
  {
    id: "armario",
    category: "Moda",
    title: "Sake D Binks New York elige a Kendall Jenner como imagen de su campaña para este otoño",
    summary: "Sake D Binks New York ha fichado a Kendall Jenner para su campaña de otoño 2026.",
    image: "NoticiaK1.png",
    paragraphs: [
      "Sake D Binks New York ha fichado a Kendall Jenner para su campaña de otoño 2026. Fotografiada por Mert Alas, Jenner debuta como imagen de la marca en enclaves emblemáticos de Nueva York.",
    ],
  },
];

export function imageUrl(fileName) {
  if (!fileName) return "";
  let imageName = String(fileName).replace(/\\/g, "/").replace(/^\/+/, "");
  while (/^imagenes\//i.test(imageName)) imageName = imageName.replace(/^imagenes\//i, "");
  return `/Imagenes/${imageName}`;
}

export function getProductSizes(product) {
  return product.sizes?.length ? product.sizes : ["Única"];
}

export function getProductSizeStock(product) {
  return Number(product.stock) || 0;
}

export function getProductStockCode(product) {
  return product.sku || product.code || String(product.id);
}

export function usesPerSizeStock() {
  return false;
}

export function formatPrice(price) {
  return `${new Intl.NumberFormat("es-CL").format(Number(price) || 0)} CLP`;
}
