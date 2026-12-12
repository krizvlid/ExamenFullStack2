package com.saked.tienda.dto;

import com.saked.tienda.entity.Producto;

import java.math.BigDecimal;
import java.util.List;

public record ProductoResponse(
        Long id,
        String sku,
        String nombre,
        String descripcion,
        BigDecimal precio,
        Integer stock,
        String imagenPrincipal,
        List<String> galeria,
        List<String> tallas,
        String color,
        Long categoriaId,
        String categoriaNombre
) {
    public static ProductoResponse from(Producto producto) {
        return new ProductoResponse(
                producto.getId(), producto.getSku(), producto.getNombre(), producto.getDescripcion(),
                producto.getPrecio(), producto.getStock(), producto.getImagenPrincipal(),
                List.copyOf(producto.getGaleria()), List.copyOf(producto.getTallas()), producto.getColor(),
                producto.getCategoria().getId(), producto.getCategoria().getNombre()
        );
    }
}
