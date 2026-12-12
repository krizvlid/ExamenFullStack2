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
            if (!enabled || categoriaRepository.count() > 0 || productoRepository.count() > 0) {
                return;
            }

            Path imageRoot = resolveImageDirectory(resourceLoader, imageDirectory);
            List<CategorySeed> categories = List.of(
                    new CategorySeed("Mujer", "Piezas contemporáneas para expresar tu estilo.", "NoticiaK1.png"),
                    new CategorySeed("Hombre", "Diseño y comodidad para todos los días.", "taylor-grote-rnH5ITofDAM-unsplash.jpg"),
                    new CategorySeed("Niños", "Prendas cómodas para cada aventura.", "edi-libedinsky-1bhp9zBPHVE-unsplash.jpg"),
                    new CategorySeed("Accesorios", "Detalles que completan cada look.", "trung-nhan-tran-BfSTSfEVWfA-unsplash.jpg")
            );
            Map<String, Categoria> savedCategories = new java.util.HashMap<>();
            for (CategorySeed seed : categories) {
                requireImage(imageRoot, seed.image());
                Categoria categoria = new Categoria();
                categoria.setNombre(seed.name());
                categoria.setDescripcion(seed.description());
                categoria.setImagen(seed.image());
                savedCategories.put(seed.name(), categoriaRepository.save(categoria));
            }

            List<ProductSeed> products = demoProducts();
            for (ProductSeed seed : products) {
                requireImage(imageRoot, seed.image());
                seed.gallery().forEach(image -> requireImage(imageRoot, image));
                Producto producto = new Producto();
                producto.setSku(seed.sku());
                producto.setNombre(seed.name());
                producto.setDescripcion(seed.description());
                producto.setPrecio(BigDecimal.valueOf(seed.price()));
                producto.setStock(20);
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
        List<String> standard = List.of("XS", "S", "M", "L", "XL");
        List<String> pants = List.of("28/30", "30/30", "32/30", "34/32", "36/32");
        List<String> shoes = List.of("35", "36", "37", "38", "39", "40", "41", "42");
        List<String> kidsShoes = List.of("24", "26", "28", "30", "32", "34");
        List<String> unique = List.of("Única");
        return List.of(
                new ProductSeed("SKU-001", "Polera básica heavyweight", "Hombre", 29990, "Polera1.webp", List.of("Polera1.webp", "Polera2.webp"), standard, "Negro"),
                new ProductSeed("SKU-002", "Polera oversized graphic", "Hombre", 32990, "Polera2.webp", List.of("Polera2.webp", "Polera3.webp"), standard, "Blanco"),
                new ProductSeed("SKU-003", "Pantalón cargo tailored", "Hombre", 59990, "Pantalon5.jpg", List.of("Pantalon5.jpg", "Pantalon6.jpg"), pants, "Camel"),
                new ProductSeed("SKU-004", "Pantalón chino straight", "Hombre", 49990, "Pantalon1.jpg", List.of("Pantalon1.jpg", "Pantalon2.jpg"), pants, "Camel"),
                new ProductSeed("SKU-005", "Chaqueta denim vintage wash", "Hombre", 79990, "Chaqueta1.jpg", List.of("Chaqueta1.jpg", "Chaqueta2.jpg"), standard, "Denim"),
                new ProductSeed("SKU-006", "Bomber jacket minimal", "Hombre", 89990, "Chaqueta2.jpg", List.of("Chaqueta2.jpg", "Chaqueta3.jpg"), standard, "Negro"),
                new ProductSeed("SKU-007", "Polerón hoodie heavy cotton", "Hombre", 45990, "AbrigoH1.jpg", List.of("AbrigoH1.jpg", "AbrigoH2.jpg"), standard, "Gris"),
                new ProductSeed("SKU-008", "Polerón crewneck essential", "Hombre", 39990, "Polera1.webp", List.of("Polera1.webp", "Polera2.webp"), standard, "Negro"),
                new ProductSeed("SKU-009", "Camisa lino essential", "Hombre", 42990, "CamisaB1.webp", List.of("CamisaB1.webp", "CamisaB2.webp"), standard, "Blanco"),
                new ProductSeed("SKU-010", "Zapatillas leather urban", "Hombre", 69990, "ZapatosH1.webp", List.of("ZapatosH1.webp", "ZapatosH2.webp"), shoes, "Negro"),
                new ProductSeed("SKU-011", "Botas leather Chelsea", "Hombre", 89990, "ZapatosH3L.webp", List.of("ZapatosH3L.webp", "ZapatosH4.png"), shoes, "Negro"),
                new ProductSeed("SKU-012", "Vestido boho chic borlas", "Mujer", 79990, "vestidojaponm.jpg", List.of("vestidojaponm.jpg", "mcpeter-5FdfBNJXo3k-unsplash.jpg"), standard, "Estampado"),
                new ProductSeed("SKU-013", "Vestido largo satinado", "Mujer", 69990, "vestidoestampado3.jpg", List.of("vestidoestampado3.jpg", "vestidoestampado.jpg", "vestidoestampado2.jpg"), standard, "Estampado"),
                new ProductSeed("SKU-014", "Camisa oversized lino", "Mujer", 49990, "amin-naderloei-Mg2chTCMzhk-unsplash.jpg", List.of("amin-naderloei-Mg2chTCMzhk-unsplash.jpg", "amin-naderloei-aLHw5V2HTUo-unsplash.jpg", "amin-naderloei-hoczaAFmSf4-unsplash.jpg"), standard, "Natural"),
                new ProductSeed("SKU-015", "Blusa cuello bobo bordado", "Mujer", 45990, "camisanudoderecha.jpg", List.of("camisanudoderecha.jpg", "camisanudo1.jpg", "camisanudoizquierda.jpg"), standard, "Blanco"),
                new ProductSeed("SKU-016", "Top estructurado blanco", "Mujer", 34990, "topbodies.jpg", List.of("topbodies.jpg", "topbodies3.jpg", "topboides2.jpg"), standard, "Blanco"),
                new ProductSeed("SKU-017", "Polera cotton graphic", "Mujer", 25990, "Polera1.jpg", List.of("Polera1.jpg", "Polera2.jpg", "Polera4.webp"), standard, "Blanco"),
                new ProductSeed("SKU-018", "Chaqueta oversized structural", "Mujer", 89990, "04391810800-a1.jpg", List.of("04391810800-a1.jpg", "04391810800-p.jpg"), standard, "Negro"),
                new ProductSeed("SKU-019", "Jeans high waist straight", "Mujer", 54990, "02569210400-p.jpg", List.of("02569210400-p.jpg", "02569210400-a1.jpg", "02569210400-a5.jpg"), pants, "Denim"),
                new ProductSeed("SKU-020", "Mocasines de cuero minimal", "Mujer", 65990, "13595610709-p.jpg", List.of("13595610709-p.jpg"), shoes, "Negro"),
                new ProductSeed("SKU-021", "Polera algodón estampada", "Niños", 19990, "PoleraNino1.webp", List.of("PoleraNino1.webp", "PoleraNino2.webp", "PoleraNino3.webp"), standard, "Rojo"),
                new ProductSeed("SKU-022", "Pantalón felpa", "Niños", 29990, "PantalonNino1.jpg", List.of("PantalonNino1.jpg", "PantalonNino2.jpg", "PantalonNIno3.jpg"), pants, "Gris"),
                new ProductSeed("SKU-023", "Chaqueta denim mini", "Niños", 39990, "ChaquetaNino1.jpg", List.of("ChaquetaNino1.jpg", "ChaquetaNino2.jpg", "ChaquetaNino3.jpg"), standard, "Denim"),
                new ProductSeed("SKU-024", "Zapatillas urbanas kids", "Niños", 34990, "ZapatillaNino1.jpg", List.of("ZapatillaNino1.jpg", "ZapatillaNino2.jpg", "ZapatillaNino3.jpg"), kidsShoes, "Negro"),
                new ProductSeed("SKU-025", "Bolso de cuero minimalist", "Accesorios", 89990, "bolsoverded.jpg", List.of("bolsoverded.jpg"), unique, "Negro"),
                new ProductSeed("SKU-026", "Collar plated gold", "Accesorios", 24990, "collares.jpg", List.of("collares.jpg", "collares2.jpg"), unique, "Oro"),
                new ProductSeed("SKU-027", "Gafas de sol retro black", "Accesorios", 32990, "trung-nhan-tran-BfSTSfEVWfA-unsplash.jpg", List.of("trung-nhan-tran-BfSTSfEVWfA-unsplash.jpg"), unique, "Negro"),
                new ProductSeed("SKU-028", "Bucket hat cotton", "Accesorios", 18990, "guantes.jpg", List.of("guantes.jpg", "guantespuestos.jpg"), unique, "Negro")
        );
    }

    private record CategorySeed(String name, String description, String image) {
    }

    private record ProductSeed(String sku, String name, String category, int price, String image,
                              List<String> gallery, List<String> sizes, String color) {
        private String description() {
            return "Diseño de la colección SAKE D. BINKS. Color: " + color + ".";
        }
    }
}
