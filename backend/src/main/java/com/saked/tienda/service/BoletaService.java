package com.saked.tienda.service;

import com.saked.tienda.dto.BoletaRequest;
import com.saked.tienda.dto.BoletaResponse;
import com.saked.tienda.dto.DetalleBoletaRequest;
import com.saked.tienda.entity.Boleta;
import com.saked.tienda.entity.DetalleBoleta;
import com.saked.tienda.entity.EstadoBoleta;
import com.saked.tienda.entity.Producto;
import com.saked.tienda.entity.Role;
import com.saked.tienda.entity.Usuario;
import com.saked.tienda.exception.ApiException;
import com.saked.tienda.repository.BoletaRepository;
import com.saked.tienda.repository.ProductoRepository;
import com.saked.tienda.repository.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class BoletaService {
    private final BoletaRepository repository;
    private final UsuarioRepository usuarioRepository;
    private final ProductoRepository productoRepository;

    public BoletaService(BoletaRepository repository, UsuarioRepository usuarioRepository, ProductoRepository productoRepository) {
        this.repository = repository;
        this.usuarioRepository = usuarioRepository;
        this.productoRepository = productoRepository;
    }

    @Transactional(readOnly = true)
    public List<BoletaResponse> listar(Role role, Long usuarioId) {
        List<Boleta> boletas = role == Role.CLIENTE
                ? repository.findAllByUsuario_Id(usuarioId)
                : repository.findAll();
        return boletas.stream().map(BoletaResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public BoletaResponse obtener(Long id, Role role, Long usuarioId) {
        Boleta boleta = buscar(id);
        if (role == Role.CLIENTE && !boleta.getUsuario().getId().equals(usuarioId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "No tienes permiso para consultar esta boleta.");
        }
        return BoletaResponse.from(boleta);
    }

    public BoletaResponse crear(BoletaRequest request) {
        Usuario usuario = usuarioRepository.findById(request.usuarioId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No se encontró el usuario " + request.usuarioId() + "."));
        Boleta boleta = new Boleta();
        boleta.setUsuario(usuario);
        actualizarDetalleYStock(boleta, request.detalles());
        return BoletaResponse.from(repository.save(boleta));
    }

    public BoletaResponse actualizar(Long id, BoletaRequest request) {
        Boleta boleta = buscar(id);
        if (boleta.getEstado() != EstadoBoleta.EMITIDA) {
            throw new ApiException(HttpStatus.CONFLICT, "Solo se pueden modificar boletas emitidas.");
        }
        Usuario usuario = usuarioRepository.findById(request.usuarioId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No se encontró el usuario " + request.usuarioId() + "."));
        devolverStock(boleta);
        boleta.setUsuario(usuario);
        actualizarDetalleYStock(boleta, request.detalles());
        return BoletaResponse.from(repository.save(boleta));
    }

    public void eliminar(Long id) {
        Boleta boleta = buscar(id);
        if (boleta.getEstado() == EstadoBoleta.EMITIDA) {
            devolverStock(boleta);
        }
        repository.delete(boleta);
    }

    private void actualizarDetalleYStock(Boleta boleta, List<DetalleBoletaRequest> requestedDetails) {
        Map<Long, Integer> quantitiesByProduct = new LinkedHashMap<>();
        for (DetalleBoletaRequest detail : requestedDetails) {
            quantitiesByProduct.merge(detail.productoId(), detail.cantidad(), Math::addExact);
        }
        if (quantitiesByProduct.values().stream().anyMatch(quantity -> quantity <= 0)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "La cantidad solicitada no es válida.");
        }

        BigDecimal total = BigDecimal.ZERO;
        List<DetalleBoleta> details = new java.util.ArrayList<>();
        for (Map.Entry<Long, Integer> entry : quantitiesByProduct.entrySet()) {
            Producto producto = productoRepository.findByIdForUpdate(entry.getKey())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No se encontró el producto " + entry.getKey() + "."));
            int quantity = entry.getValue();
            if (producto.getStock() < quantity) {
                throw new ApiException(HttpStatus.CONFLICT,
                        "Stock insuficiente para \"" + producto.getNombre() + "\". Disponible: " + producto.getStock() + ".");
            }
            producto.setStock(producto.getStock() - quantity);
            BigDecimal subtotal = producto.getPrecio().multiply(BigDecimal.valueOf(quantity));
            total = total.add(subtotal);
            DetalleBoleta detail = new DetalleBoleta();
            detail.setProducto(producto);
            detail.setCantidad(quantity);
            detail.setPrecioUnitario(producto.getPrecio());
            detail.setSubtotal(subtotal);
            details.add(detail);
        }
        boleta.reemplazarDetalles(details);
        boleta.setTotal(total);
    }

    private void devolverStock(Boleta boleta) {
        for (DetalleBoleta detalle : boleta.getDetalles()) {
            Producto producto = productoRepository.findByIdForUpdate(detalle.getProducto().getId())
                    .orElseThrow(() -> new ApiException(HttpStatus.CONFLICT, "No se puede devolver stock de un producto eliminado."));
            producto.setStock(Math.addExact(producto.getStock(), detalle.getCantidad()));
        }
    }

    private Boleta buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No se encontró la boleta " + id + "."));
    }
}
