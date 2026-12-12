package com.saked.tienda.dto;

import com.saked.tienda.entity.Usuario;

import java.time.LocalDateTime;

public record UsuarioResponse(Long id, String nombre, String correo, String telefono, String rol, LocalDateTime creadoEn) {
    public static UsuarioResponse from(Usuario usuario) {
        return new UsuarioResponse(usuario.getId(), usuario.getNombre(), usuario.getCorreo(), usuario.getTelefono(),
                usuario.getRol().name(), usuario.getCreadoEn());
    }
}
