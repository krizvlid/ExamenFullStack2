package com.saked.tienda.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank @Size(max = 180) String correo,
        @NotBlank @Size(max = 72) String password
) {
}
