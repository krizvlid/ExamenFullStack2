package com.saked.tienda.config;

import com.saked.tienda.entity.Categoria;
import com.saked.tienda.entity.Producto;
import com.saked.tienda.repository.CategoriaRepository;
import com.saked.tienda.repository.ProductoRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

@Configuration
public class DemoCatalogConfig {
    @Bean
    ApplicationRunner demoCatalogRunner(
            CategoriaRepository categoriaRepository,
            ProductoRepository productoRepository,
            ResourceLoader resourceLoader,
            @Value("${app.demo-catalog-enabled:false}") boolean enabled,
            @Value("${app.demo-catalog-image-directory:../Imagenes}") String imageDirectory) {
        return args -> {
            if (!enabled) {
                return;
            }

            Path imageRoot = resolveImageDirectory(resourceLoader, imageDirectory);
            List<CategorySeed> categories = List.of(
                    new CategorySeed("Mujer", "Fragancias florales y envolventes para expresar tu esencia.", "NoticiaK1.png"),
                    new CategorySeed("Hombre", "Aguas de perfume elegantes y profundas para cada día.", "taylor-grote-rnH5ITofDAM-unsplash.jpg"),
                    new CategorySeed("Niños", "Fragancias suaves y alegres para las nuevas aventuras.", "edi-libedinsky-1bhp9zBPHVE-unsplash.jpg"),
                    new CategorySeed("Hechas en casa", "Creaciones propias de CASA NÉROLI, elaboradas para acompañar tus rituales.", "house-atelier-neroli.jpeg"),
                    new CategorySeed("Accesorios", "Complementos y rituales que acompañan tu perfume.", "trung-nhan-tran-BfSTSfEVWfA-unsplash.jpg")
            );
            Map<String, Categoria> savedCategories = new java.util.HashMap<>();
            for (CategorySeed seed : categories) {
                requireImage(imageRoot, seed.image());
                Categoria categoria = categoriaRepository.findAll().stream()
                        .filter(item -> seed.name().equalsIgnoreCase(item.getNombre()))
                        .findFirst()
                        .orElseGet(Categoria::new);
                categoria.setNombre(seed.name());
                categoria.setDescripcion(seed.description());
                categoria.setImagen(seed.image());
                savedCategories.put(seed.name(), categoriaRepository.save(categoria));
            }

            List<ProductSeed> products = demoProducts();
            for (ProductSeed seed : products) {
                requireImage(imageRoot, seed.image());
                seed.gallery().forEach(image -> requireImage(imageRoot, image));
                Producto producto = productoRepository.findAll().stream()
                        .filter(item -> seed.sku().equalsIgnoreCase(item.getSku()))
                        .findFirst()
                        .orElseGet(Producto::new);
                boolean newProduct = producto.getId() == null;
                boolean priceChanged = producto.getPrecio() == null
                        || producto.getPrecio().compareTo(BigDecimal.valueOf(seed.price())) != 0;
                producto.setSku(seed.sku());
                producto.setNombre(seed.name());
                producto.setDescripcion(seed.description());
                producto.setPrecio(BigDecimal.valueOf(seed.price()));
                if (newProduct || priceChanged) {
                    producto.setStock(20);
                }
                producto.setImagenPrincipal(seed.image());
                producto.setGaleria(seed.gallery());
                producto.setTallas(seed.sizes());
                producto.setColor(seed.color());
                producto.setCategoria(savedCategories.get(seed.category()));
                productoRepository.save(producto);
            }
        };
    }

    private static Path resolveImageDirectory(ResourceLoader resourceLoader, String configuredPath) throws Exception {
        Resource resource = resourceLoader.getResource("file:" + configuredPath);
        Path path = resource.getFile().toPath().toAbsolutePath().normalize();
        if (!Files.isDirectory(path)) {
            throw new IllegalStateException("No se encontró la carpeta de imágenes: " + path);
        }
        return path;
    }

    private static void requireImage(Path imageRoot, String filename) {
        if (filename.contains("/") || filename.contains("\\") || !Files.isRegularFile(imageRoot.resolve(filename))) {
            throw new IllegalStateException("No existe la imagen del catálogo: " + imageRoot.resolve(filename));
        }
    }

    private static List<ProductSeed> demoProducts() {
        List<String> volumes = List.of("100 ml", "200 ml");
        List<String> unique = List.of("Única");
        return List.of(
                new ProductSeed("SKU-001", "Brisa de Nerolí", "Hombre", 1, "h1.jpeg", List.of("h1.jpeg"), volumes, "Cítrica aromática", "bergamota, nerolí, sal marina y cedro"),
                new ProductSeed("SKU-002", "Cedro de Medianoche", "Hombre", 1, "h2.jpeg", List.of("h2.jpeg"), volumes, "Amaderada", "pimienta rosa, lavanda, cedro y vetiver"),
                new ProductSeed("SKU-003", "Vino y Sándalo", "Hombre", 1, "h3.jpeg", List.of("h3.jpeg"), volumes, "Ambarada", "ciruela negra, canela, sándalo y haba tonka"),
                new ProductSeed("SKU-004", "Bosque Especiado", "Hombre", 1, "h4.jpeg", List.of("h4.jpeg"), volumes, "Amaderada especiada", "cardamomo, nuez moscada, pachulí y vetiver"),
                new ProductSeed("SKU-005", "Vetiver bajo la Lluvia", "Hombre", 1, "h5.jpeg", List.of("h5.jpeg"), volumes, "Verde aromática", "hojas de violeta, salvia, vetiver y musgo"),
                new ProductSeed("SKU-006", "Ámbar de la Ciudad", "Hombre", 1, "h6.jpeg", List.of("h6.jpeg"), volumes, "Ambarada", "mandarina, cardamomo, ámbar y haba tonka"),
                new ProductSeed("SKU-007", "Plata y Cedro", "Hombre", 1, "AbrigoH1.jpg", List.of("AbrigoH1.jpg", "AbrigoH2.jpg"), volumes, "Fresca amaderada", "limón, enebro, cedro y almizcle"),
                new ProductSeed("SKU-008", "Niebla de Salvia", "Hombre", 1, "Polera1.webp", List.of("Polera1.webp", "Polera2.webp"), volumes, "Aromática", "menta, salvia, té verde y almizcle blanco"),
                new ProductSeed("SKU-009", "Lino y Lavanda", "Hombre", 1, "CamisaB1.webp", List.of("CamisaB1.webp", "CamisaB2.webp"), volumes, "Aromática", "lavanda, petitgrain, iris y maderas claras"),
                new ProductSeed("SKU-010", "Cuero al Sol", "Hombre", 1, "ZapatosH1.webp", List.of("ZapatosH1.webp", "ZapatosH2.webp"), volumes, "Cuero amaderada", "bergamota, gamuza, ámbar y cedro"),
                new ProductSeed("SKU-011", "Roble después del Anochecer", "Hombre", 1, "ZapatosH3L.webp", List.of("ZapatosH3L.webp", "ZapatosH4.png"), volumes, "Amaderada especiada", "pimienta negra, incienso, roble y vainilla"),
                new ProductSeed("SKU-012", "Marea de Azahar", "Mujer", 1, "m1.jpeg", List.of("m1.jpeg"), volumes, "Floral cítrica", "mandarina, nerolí, flor de azahar y almizcle"),
                new ProductSeed("SKU-013", "Sol de Azahar", "Mujer", 1, "m2.jpeg", List.of("m2.jpeg"), volumes, "Floral", "naranja dulce, jazmín, azahar y miel"),
                new ProductSeed("SKU-014", "Jazmín de Luna", "Mujer", 1, "m3.jpeg", List.of("m3.jpeg"), volumes, "Floral blanca", "pera, jazmín sambac, magnolia y sándalo"),
                new ProductSeed("SKU-015", "Rosa de Abril", "Mujer", 1, "m4.jpeg", List.of("m4.jpeg"), volumes, "Floral", "frambuesa, rosa de mayo, peonía y almizcle"),
                new ProductSeed("SKU-016", "Bergamota en Flor", "Mujer", 1, "m5.jpeg", List.of("m5.jpeg"), volumes, "Floral cítrica", "bergamota, mandarina, flor de naranjo y cedro"),
                new ProductSeed("SKU-017", "Peonía de Cristal", "Mujer", 1, "m6.jpeg", List.of("m6.jpeg"), volumes, "Floral fresca", "lichi, peonía, pétalos de rosa y almizcle"),
                new ProductSeed("SKU-018", "Vainilla de Medianoche", "Mujer", 1, "04391810800-a1.jpg", List.of("04391810800-a1.jpg", "04391810800-p.jpg"), volumes, "Oriental gourmand", "ciruela, cacao, vainilla bourbon y benjuí"),
                new ProductSeed("SKU-019", "Iris de Seda", "Mujer", 1, "02569210400-p.jpg", List.of("02569210400-p.jpg", "02569210400-a1.jpg", "02569210400-a5.jpg"), volumes, "Floral empolvada", "violeta, iris, heliotropo y sándalo"),
                new ProductSeed("SKU-020", "Ámbar en Flor", "Mujer", 1, "13595610709-p.jpg", List.of("13595610709-p.jpg"), volumes, "Floral ambarada", "azafrán, rosa, ámbar y pachulí"),
                new ProductSeed("SKU-021", "Manzana de Colores", "Niños", 1, "n1.jpeg", List.of("n1.jpeg"), volumes, "Frutal", "manzana roja, pera, frutilla y vainilla suave"),
                new ProductSeed("SKU-022", "Nube de Algodón", "Niños", 1, "n2.jpeg", List.of("n2.jpeg"), volumes, "Floral almizclada", "mandarina, flor de algodón, jazmín y almizcle"),
                new ProductSeed("SKU-023", "Lavanda de Cuento", "Niños", 1, "n3.jpeg", List.of("n3.jpeg"), volumes, "Aromática suave", "lavanda, manzanilla, flor de azahar y vainilla"),
                new ProductSeed("SKU-024", "Mandarina Aventurera", "Niños", 1, "n4.jpeg", List.of("n4.jpeg"), volumes, "Cítrica frutal", "mandarina, durazno, frambuesa y almizcle suave"),
                new ProductSeed("SKU-025", "Bolso Ritual Néroli", "Accesorios", 1, "bolsoverded.jpg", List.of("bolsoverded.jpg"), unique, "Negro"),
                new ProductSeed("SKU-026", "Pulsera Ámbar Dorado", "Accesorios", 1, "collares.jpg", List.of("collares.jpg", "collares2.jpg"), unique, "Oro"),
                new ProductSeed("SKU-027", "Estuche Retro Noir", "Accesorios", 1, "trung-nhan-tran-BfSTSfEVWfA-unsplash.jpg", List.of("trung-nhan-tran-BfSTSfEVWfA-unsplash.jpg"), unique, "Negro"),
                new ProductSeed("SKU-028", "Bolsa Algodón Aroma", "Accesorios", 1, "guantes.jpg", List.of("guantes.jpg", "guantespuestos.jpg"), unique, "Negro"),
                new ProductSeed("SKU-029", "Atelier Néroli", "Hechas en casa", 1, "house-atelier-neroli.jpeg", List.of("house-atelier-neroli.jpeg"), volumes, "Floral cítrica", "flor de azahar, petitgrain y almizcle"),
                new ProductSeed("SKU-030", "L'Essence de Casa", "Hechas en casa", 1, "house-essence-de-casa.jpeg", List.of("house-essence-de-casa.jpeg"), volumes, "Amaderada gourmand", "bergamota, cedro y vainilla")
        );
    }

    private record CategorySeed(String name, String description, String image) {
    }

    private record ProductSeed(String sku, String name, String category, int price, String image,
                              List<String> gallery, List<String> sizes, String color, String notes) {
        private ProductSeed(String sku, String name, String category, int price, String image,
                            List<String> gallery, List<String> sizes, String color) {
            this(sku, name, category, price, image, gallery, sizes, color, null);
        }

        private String description() {
            String description = "Eau de parfum de CASA NÉROLI. Familia olfativa: " + color + ".";
            return notes == null ? description : description + " Notas principales: " + notes + ".";
        }
    }
}
