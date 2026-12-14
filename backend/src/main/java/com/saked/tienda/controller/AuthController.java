package com.saked.tienda.controller;

import com.saked.tienda.dto.AuthResponse;
import com.saked.tienda.dto.GoogleLoginRequest;
import com.saked.tienda.dto.LoginRequest;
import com.saked.tienda.dto.RefreshRequest;
import com.saked.tienda.dto.RegistroRequest;
import com.saked.tienda.dto.UsuarioResponse;
import com.saked.tienda.security.JwtIdentity;
import com.saked.tienda.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Autenticación", description = "Registro, inicio de sesión y rotación de tokens.")
public class AuthController {
    private final AuthService service;

    public AuthController(AuthService service) {
        this.service = service;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @SecurityRequirements
    @Operation(summary = "Registrar cliente", description = "El rol siempre se asigna como CLIENTE; el cliente no puede enviar otro rol.")
    public UsuarioResponse registrar(@Valid @RequestBody RegistroRequest request) {
        return service.registrar(request);
    }

    @PostMapping("/login")
    @SecurityRequirements
    @Operation(summary = "Iniciar sesión")
    public AuthResponse iniciarSesion(@Valid @RequestBody LoginRequest request) {
        return service.iniciarSesion(request);
    }

    @PostMapping("/google")
    @SecurityRequirements
    @Operation(summary = "Registrarse o iniciar sesión con Google")
    public AuthResponse iniciarConGoogle(@Valid @RequestBody GoogleLoginRequest request) {
        return service.iniciarConGoogle(request.credential());
    }

    @PostMapping("/refresh")
    @SecurityRequirements
    @Operation(summary = "Renovar tokens", description = "El refresh token anterior queda invalidado al emitir uno nuevo.")
    public AuthResponse renovar(@Valid @RequestBody RefreshRequest request) {
        return service.renovar(request);
    }

    @PostMapping("/logout")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Cerrar sesión", description = "Revoca el refresh token guardado para el usuario autenticado.")
    public void cerrarSesion(@AuthenticationPrincipal Jwt jwt) {
        service.cerrarSesion(JwtIdentity.userId(jwt));
    }
}
