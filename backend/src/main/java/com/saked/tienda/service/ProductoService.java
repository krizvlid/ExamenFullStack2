package com.saked.tienda.service;

import com.saked.tienda.dto.ProductoRequest;
import com.saked.tienda.dto.ProductoResponse;
import com.saked.tienda.entity.Categoria;
import com.saked.tienda.entity.Producto;
import com.saked.tienda.exception.ApiException;
import com.saked.tienda.repository.CategoriaRepository;
import com.saked.tienda.repository.ProductoRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class ProductoService {
    private final ProductoRepository repository;
    private final CategoriaRepository categoriaRepository;

    public ProductoService(ProductoRepository repository, CategoriaRepository categoriaRepository) {
        this.repository = repository;
        this.categoriaRepository = categoriaRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductoResponse> listar() {
        return repository.findAll().stream().map(ProductoResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ProductoResponse obtener(Long id) {
        return ProductoResponse.from(buscar(id));
    }

    public ProductoResponse crear(ProductoRequest request) {
        if (repository.existsBySkuIgnoreCase(request.sku().trim())) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe un producto con ese SKU.");
        }
        Producto producto = new Producto();
        aplicar(producto, request);
        return ProductoResponse.from(repository.save(producto));
    }

    public ProductoResponse actualizar(Long id, ProductoRequest request) {
        Producto producto = buscar(id);
        if (repository.existsBySkuIgnoreCaseAndIdNot(request.sku().trim(), id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe un producto con ese SKU.");
        }
        aplicar(producto, request);
        return ProductoResponse.from(repository.save(producto));
    }

    public void eliminar(Long id) {
        repository.delete(buscar(id));
    }

    private Producto buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No se encontró el producto " + id + "."));
    }

    private void aplicar(Producto producto, ProductoRequest request) {
        Categoria categoria = categoriaRepository.findById(request.categoriaId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No se encontró la categoría " + request.categoriaId() + "."));
        producto.setSku(request.sku().trim());
        producto.setNombre(request.nombre().trim());
        producto.setDescripcion(request.descripcion());
        producto.setPrecio(request.precio());
        producto.setStock(request.stock());
        producto.setImagenPrincipal(request.imagenPrincipal().trim());
        producto.setGaleria(request.galeria() == null ? new ArrayList<>() : new ArrayList<>(request.galeria()));
        producto.setTallas(request.tallas() == null ? new ArrayList<>() : new ArrayList<>(request.tallas()));
        producto.setColor(request.color());
        producto.setCategoria(categoria);
    }
}
