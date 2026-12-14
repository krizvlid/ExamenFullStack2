import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { cpSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const copyStoreImages = {
  name: "copy-store-images",
  apply: "build",
  closeBundle() {
    const source = resolve(process.cwd(), "Imagenes");
    if (!existsSync(source)) throw new Error(`No se encontró la carpeta de imágenes: ${source}`);
    cpSync(source, resolve(process.cwd(), "dist", "Imagenes"), { recursive: true });
  },
};

export default defineConfig({
  plugins: [react(), copyStoreImages],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8081",
        changeOrigin: true,
      },
    },
  },
});
