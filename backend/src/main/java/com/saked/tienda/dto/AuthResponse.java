package com.saked.tienda.dto;

public record AuthResponse(
        String tokenType,
        String accessToken,
        long expiresIn,
        String refreshToken,
        long refreshExpiresIn,
        UsuarioResponse usuario
) {
}
