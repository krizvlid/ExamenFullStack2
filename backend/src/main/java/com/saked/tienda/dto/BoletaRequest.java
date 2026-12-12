package com.saked.tienda.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;

public record BoletaRequest(
        @NotNull @Positive Long usuarioId,
        @NotEmpty @Size(max = 100) List<@Valid DetalleBoletaRequest> detalles
) {
}
