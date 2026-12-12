package com.saked.tienda.controller;

import com.saked.tienda.dto.BoletaRequest;
import com.saked.tienda.dto.BoletaResponse;
import com.saked.tienda.entity.Role;
import com.saked.tienda.exception.ApiException;
import com.saked.tienda.security.JwtIdentity;
import com.saked.tienda.service.BoletaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/boletas")
@Tag(name = "Boletas", description = "Emisión y administración de boletas. El total se calcula en el servidor.")
public class BoletaController {
    private final BoletaService service;

    public BoletaController(BoletaService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','VENDEDOR','CLIENTE')")
    @Operation(summary = "Listar boletas", description = "ADMIN y VENDEDOR ven todas; CLIENTE solo ve las propias.")
    public List<BoletaResponse> listar(@AuthenticationPrincipal Jwt jwt) {
        return service.listar(JwtIdentity.role(jwt), JwtIdentity.userId(jwt));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','VENDEDOR','CLIENTE')")
    @Operation(summary = "Obtener boleta", description = "CLIENTE solo puede consultar una boleta propia.")
    public BoletaResponse obtener(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return service.obtener(id, JwtIdentity.role(jwt), JwtIdentity.userId(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN','CLIENTE')")
    @Operation(summary = "Crear boleta", description = "En el detalle solo se envían productoId y cantidad; precios y total se obtienen de la base de datos.")
    public BoletaResponse crear(@Valid @RequestBody BoletaRequest request, @AuthenticationPrincipal Jwt jwt) {
        if (JwtIdentity.role(jwt) == Role.CLIENTE && !request.usuarioId().equals(JwtIdentity.userId(jwt))) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Un cliente solo puede crear boletas para su propia cuenta.");
        }
        return service.crear(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Actualizar boleta", description = "Devuelve el stock anterior y calcula de nuevo los precios y el stock dentro de una transacción.")
    public BoletaResponse actualizar(@PathVariable Long id, @Valid @RequestBody BoletaRequest request) {
        return service.actualizar(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Eliminar boleta", description = "Restaura el stock asociado antes de eliminar la boleta.")
    public void eliminar(@PathVariable Long id) {
        service.eliminar(id);
    }

}
