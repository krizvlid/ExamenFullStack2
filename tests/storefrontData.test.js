import { imageUrl } from "../src/data/storefrontData.js";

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
