package com.saked.tienda.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record ProductoRequest(
        @NotBlank @Size(max = 30) String sku,
        @NotBlank @Size(max = 160) String nombre,
        @Size(max = 1200) String descripcion,
        @NotNull @DecimalMin("0.01") BigDecimal precio,
        @NotNull @PositiveOrZero Integer stock,
        @NotBlank @Size(max = 255) String imagenPrincipal,
        List<@NotBlank @Size(max = 255) String> galeria,
        List<@NotBlank @Size(max = 30) String> tallas,
        @Size(max = 80) String color,
        @NotNull Long categoriaId
) {
}
