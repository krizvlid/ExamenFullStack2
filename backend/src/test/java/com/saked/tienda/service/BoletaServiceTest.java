package com.saked.tienda.service;

import com.saked.tienda.dto.BoletaRequest;
import com.saked.tienda.dto.DetalleBoletaRequest;
import com.saked.tienda.entity.Producto;
import com.saked.tienda.entity.Role;
import com.saked.tienda.entity.Usuario;
import com.saked.tienda.exception.ApiException;
import com.saked.tienda.repository.BoletaRepository;
import com.saked.tienda.repository.ProductoRepository;
import com.saked.tienda.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BoletaServiceTest {
    @Mock
    private BoletaRepository boletaRepository;
    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private ProductoRepository productoRepository;
    @InjectMocks
    private BoletaService boletaService;

    private Usuario customer;
    private Producto product;

    @BeforeEach
    void setUp() {
        customer = new Usuario();
        customer.setId(7L);
        customer.setNombre("Cliente");
        customer.setCorreo("cliente@sake.test");
        customer.setPassword("hash");
        customer.setRol(Role.CLIENTE);

        product = new Producto();
        product.setSku("SKU-1");
        product.setNombre("Polera");
        product.setPrecio(new BigDecimal("12990.00"));
        product.setStock(8);
        product.setImagenPrincipal("polera.jpg");
        product.setCategoria(new com.saked.tienda.entity.Categoria());
    }

    @Test
    void createsReceiptUsingDatabasePricesAndDecrementsStock() {
        when(usuarioRepository.findById(7L)).thenReturn(Optional.of(customer));
        when(productoRepository.findByIdForUpdate(12L)).thenReturn(Optional.of(product));
        when(boletaRepository.save(any())).thenAnswer(invocation -> {
            var receipt = invocation.getArgument(0, com.saked.tienda.entity.Boleta.class);
            return receipt;
        });

        var response = boletaService.crear(new BoletaRequest(7L, List.of(
                new DetalleBoletaRequest(12L, 2),
                new DetalleBoletaRequest(12L, 1)
        )));

        assertEquals(new BigDecimal("38970.00"), response.total());
        assertEquals(1, response.detalles().size());
        assertEquals(3, response.detalles().get(0).cantidad());
        assertEquals(new BigDecimal("12990.00"), response.detalles().get(0).precioUnitario());
        assertEquals(5, product.getStock());
        verify(boletaRepository).save(any());
    }

    @Test
    void rejectsReceiptWhenRequestedQuantityExceedsStock() {
        product.setStock(2);
        when(usuarioRepository.findById(7L)).thenReturn(Optional.of(customer));
        when(productoRepository.findByIdForUpdate(12L)).thenReturn(Optional.of(product));

        ApiException error = assertThrows(ApiException.class, () -> boletaService.crear(
                new BoletaRequest(7L, List.of(new DetalleBoletaRequest(12L, 3)))));

        assertEquals(HttpStatus.CONFLICT, error.getStatus());
        assertEquals(2, product.getStock());
        verify(boletaRepository, never()).save(any());
    }

    @Test
    void returnsNotFoundWhenRequestedProductDoesNotExist() {
        when(usuarioRepository.findById(7L)).thenReturn(Optional.of(customer));
        when(productoRepository.findByIdForUpdate(12L)).thenReturn(Optional.empty());

        ApiException error = assertThrows(ApiException.class, () -> boletaService.crear(
                new BoletaRequest(7L, List.of(new DetalleBoletaRequest(12L, 1)))));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatus());
        verify(boletaRepository, never()).save(any());
    }
}
