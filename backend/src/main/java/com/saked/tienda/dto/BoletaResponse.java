package com.saked.tienda.dto;

import com.saked.tienda.entity.Boleta;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record BoletaResponse(
        Long id,
        Long usuarioId,
        String correoUsuario,
        LocalDateTime fecha,
        BigDecimal total,
        String estado,
        List<DetalleBoletaResponse> detalles
) {
    public static BoletaResponse from(Boleta boleta) {
        List<DetalleBoletaResponse> details = boleta.getDetalles().stream()
                .map(detail -> new DetalleBoletaResponse(
                        detail.getId(), detail.getProducto().getId(), detail.getProducto().getSku(),
                        detail.getProducto().getNombre(), detail.getCantidad(), detail.getPrecioUnitario(), detail.getSubtotal()))
                .toList();
        return new BoletaResponse(boleta.getId(), boleta.getUsuario().getId(), boleta.getUsuario().getCorreo(),
                boleta.getFecha(), boleta.getTotal(), boleta.getEstado().name(), details);
    }

    public record DetalleBoletaResponse(Long id, Long productoId, String sku, String nombreProducto,
                                        Integer cantidad, BigDecimal precioUnitario, BigDecimal subtotal) {
    }
}
