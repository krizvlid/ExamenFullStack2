import { getStorefrontImage, imageUrl, isStorefrontCategory, isStorefrontProduct, limitCategoryProducts } from "../interfaz/datos/DatosTienda.js";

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

describe("fotos de productos en la tienda", () => {
  it("muestra solo las fotos nuevas aprobadas para Hombre, Mujer y Niños", () => {
    expect(getStorefrontImage({ categorySlug: "hombre", image: "h1.jpeg" })).toBe("h1.jpeg");
    expect(getStorefrontImage({ categorySlug: "hombre", image: "h6.jpeg" })).toBe("h6.jpeg");
    expect(getStorefrontImage({ categorySlug: "hombre", image: "Polera1.webp" })).toBe("");
    expect(getStorefrontImage({ categorySlug: "mujer", image: "m1.jpeg" })).toBe("m1.jpeg");
    expect(getStorefrontImage({ categorySlug: "mujer", image: "m6.jpeg" })).toBe("m6.jpeg");
    expect(getStorefrontImage({ categorySlug: "mujer", image: "vestidojaponm.jpg" })).toBe("");
    expect(getStorefrontImage({ categorySlug: "ninos", image: "n1.jpeg" })).toBe("n1.jpeg");
    expect(getStorefrontImage({ categorySlug: "ninos", image: "n4.jpeg" })).toBe("n4.jpeg");
    expect(getStorefrontImage({ categorySlug: "ninos", image: "PoleraNino1.webp" })).toBe("");
  });

  it("sigue ocultando fotos de ropa y conserva las fotos de fragancias propias", () => {
    expect(getStorefrontImage({ categorySlug: "mujer", image: "vestidojaponm.jpg" })).toBe("");
    expect(getStorefrontImage({ categorySlug: "ninos", image: "PoleraNino1.webp" })).toBe("");
    expect(getStorefrontImage({ categorySlug: "hechas-en-casa", image: "house-atelier-neroli.jpeg" }))
      .toBe("house-atelier-neroli.jpeg");
  });
});
