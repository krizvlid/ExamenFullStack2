package com.saked.tienda.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;

public record TransbankPaymentRequest(
        @NotBlank @Size(max = 120) String nombre,
        @NotBlank @Email @Size(max = 180) String correo,
        @NotBlank @Size(max = 500) String direccion,
        @NotEmpty @Size(max = 100) List<@Valid Item> items
) {
    public record Item(@NotNull @Positive Long productoId, @NotNull @Positive Integer cantidad) {
    }
}
