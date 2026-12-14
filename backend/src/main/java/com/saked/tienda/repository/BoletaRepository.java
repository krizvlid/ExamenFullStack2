package com.saked.tienda.repository;

import com.saked.tienda.entity.Boleta;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BoletaRepository extends JpaRepository<Boleta, Long> {
    boolean existsByNumeroPago(String numeroPago);

    @Override
    @EntityGraph(attributePaths = {"usuario", "detalles", "detalles.producto"})
    List<Boleta> findAll();

    @Override
    @EntityGraph(attributePaths = {"usuario", "detalles", "detalles.producto"})
    Optional<Boleta> findById(Long id);

    @EntityGraph(attributePaths = {"usuario", "detalles", "detalles.producto"})
    List<Boleta> findAllByUsuario_Id(Long usuarioId);
}
