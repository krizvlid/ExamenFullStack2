package com.saked.tienda.controller;

import com.saked.tienda.dto.ContactoRequest;
import com.saked.tienda.dto.MensajeContactoResponse;
import com.saked.tienda.service.ContactoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/contacto")
@Tag(name = "Contacto", description = "Recepción y consulta administrativa de mensajes.")
public class ContactoController {
    private final ContactoService service;

    public ContactoController(ContactoService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirements
    @Operation(summary = "Guardar mensaje de contacto")
    public MensajeContactoResponse crear(@Valid @RequestBody ContactoRequest request) {
        return service.crear(request);
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Listar mensajes de contacto (ADMIN)")
    public List<MensajeContactoResponse> listar() {
        return service.listar();
    }
}
