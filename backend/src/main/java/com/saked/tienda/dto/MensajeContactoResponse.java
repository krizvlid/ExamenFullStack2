package com.saked.tienda.dto;

import com.saked.tienda.entity.MensajeContacto;

import java.time.LocalDateTime;

public record MensajeContactoResponse(
        Long id,
        String nombre,
        String correo,
        String comentario,
        LocalDateTime creadoEn
) {
    public static MensajeContactoResponse from(MensajeContacto mensaje) {
        return new MensajeContactoResponse(
                mensaje.getId(),
                mensaje.getNombre(),
                mensaje.getCorreo(),
                mensaje.getComentario(),
                mensaje.getCreadoEn()
        );
    }
}
