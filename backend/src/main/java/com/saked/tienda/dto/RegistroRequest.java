package com.saked.tienda.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegistroRequest(
        @NotBlank @Size(max = 120) String nombre,
        @NotBlank @Email @Size(max = 180) String correo,
        @NotBlank @Size(min = 8, max = 72) String password,
        @Size(max = 30) String telefono
) {
}
