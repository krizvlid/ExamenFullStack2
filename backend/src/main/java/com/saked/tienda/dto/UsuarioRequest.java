package com.saked.tienda.dto;

import com.saked.tienda.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UsuarioRequest(
        @NotBlank @Size(max = 120) String nombre,
        @NotBlank @Email @Size(max = 180) String correo,
        @Size(min = 8, max = 72) String password,
        @Size(max = 30) String telefono,
        Role rol
) {
}
