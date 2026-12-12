import { imageUrl, isStorefrontCategory, isStorefrontProduct, limitCategoryProducts } from "../src/data/storefrontData.js";

describe("cantidad de productos por familia", () => {
  const products = Array.from({ length: 10 }, (_, index) => ({ id: index + 1 }));

  it("limita mujer y hombre a los primeros seis productos", () => {
    expect(limitCategoryProducts("mujer", products)).toEqual(products.slice(0, 6));
    expect(limitCategoryProducts("hombre", products)).toEqual(products.slice(0, 6));
  });

  it("mantiene todos los productos de niños y accesorios", () => {
    expect(limitCategoryProducts("ninos", products)).toBe(products);
    expect(limitCategoryProducts("accesorios", products)).toBe(products);
  });
});

describe("categorías visibles en la tienda", () => {
  it("oculta Accesorios y sus productos sin alterar otras categorías", () => {
    expect(isStorefrontCategory({ slug: "accesorios" })).toBe(false);
    expect(isStorefrontCategory({ slug: "mujer" })).toBe(true);
    expect(isStorefrontProduct({ categorySlug: "accesorios" })).toBe(false);
    expect(isStorefrontProduct({ categorySlug: "hombre" })).toBe(true);
  });
});

describe("rutas de imágenes", () => {
  it("antepone la carpeta de imágenes al nombre del archivo", () => {
    expect(imageUrl("Polera1.webp")).toBe("/Imagenes/Polera1.webp");
  });

  it("evita prefijos duplicados y normaliza separadores Windows", () => {
    expect(imageUrl("/Imagenes/Imagenes/Polera1.webp")).toBe("/Imagenes/Polera1.webp");
    expect(imageUrl("\\Imagenes\\Polera1.webp")).toBe("/Imagenes/Polera1.webp");
  });

  it("devuelve una ruta vacía si no hay imagen", () => {
    expect(imageUrl("")).toBe("");
    expect(imageUrl(null)).toBe("");
  });
});
