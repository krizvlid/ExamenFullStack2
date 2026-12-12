package com.saked.tienda.dto;

import com.saked.tienda.entity.Categoria;

public record CategoriaResponse(Long id, String nombre, String descripcion, String imagen) {
    public static CategoriaResponse from(Categoria categoria) {
        return new CategoriaResponse(categoria.getId(), categoria.getNombre(), categoria.getDescripcion(), categoria.getImagen());
    }
}
