package com.saked.tienda.service;

import com.saked.tienda.dto.CategoriaRequest;
import com.saked.tienda.dto.CategoriaResponse;
import com.saked.tienda.entity.Categoria;
import com.saked.tienda.exception.ApiException;
import com.saked.tienda.repository.CategoriaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class CategoriaService {
    private final CategoriaRepository repository;

    public CategoriaService(CategoriaRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<CategoriaResponse> listar() {
        return repository.findAll().stream().map(CategoriaResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public CategoriaResponse obtener(Long id) {
        return CategoriaResponse.from(buscar(id));
    }

    public CategoriaResponse crear(CategoriaRequest request) {
        if (repository.existsByNombreIgnoreCase(request.nombre().trim())) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe una categoría con ese nombre.");
        }
        Categoria categoria = new Categoria();
        aplicar(categoria, request);
        return CategoriaResponse.from(repository.save(categoria));
    }

    public CategoriaResponse actualizar(Long id, CategoriaRequest request) {
        Categoria categoria = buscar(id);
        if (repository.existsByNombreIgnoreCaseAndIdNot(request.nombre().trim(), id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe una categoría con ese nombre.");
        }
        aplicar(categoria, request);
        return CategoriaResponse.from(repository.save(categoria));
    }

    public void eliminar(Long id) {
        repository.delete(buscar(id));
    }

    private Categoria buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No se encontró la categoría " + id + "."));
    }

    private void aplicar(Categoria categoria, CategoriaRequest request) {
        categoria.setNombre(request.nombre().trim());
        categoria.setDescripcion(request.descripcion());
        categoria.setImagen(request.imagen());
    }
}
