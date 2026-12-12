package com.saked.tienda.service;

import com.saked.tienda.dto.UsuarioRequest;
import com.saked.tienda.dto.UsuarioResponse;
import com.saked.tienda.entity.Role;
import com.saked.tienda.entity.Usuario;
import com.saked.tienda.exception.ApiException;
import com.saked.tienda.repository.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
@Transactional
public class UsuarioService {
    private final UsuarioRepository repository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(UsuarioRepository repository, PasswordEncoder passwordEncoder) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UsuarioResponse> listar() {
        return repository.findAll().stream().map(UsuarioResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public UsuarioResponse obtener(Long id) {
        return UsuarioResponse.from(buscar(id));
    }

    public UsuarioResponse crear(UsuarioRequest request) {
        String correo = normalizeEmail(request.correo());
        if (repository.existsByCorreoIgnoreCase(correo)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe un usuario registrado con ese correo.");
        }
        if (request.password() == null || request.password().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "La contraseña es obligatoria al crear un usuario.");
        }
        Usuario usuario = new Usuario();
        usuario.setCorreo(correo);
        usuario.setPassword(passwordEncoder.encode(request.password()));
        usuario.setRol(request.rol() == null ? Role.CLIENTE : request.rol());
        aplicar(usuario, request);
        return UsuarioResponse.from(repository.save(usuario));
    }

    public UsuarioResponse actualizar(Long id, UsuarioRequest request) {
        Usuario usuario = buscar(id);
        String correo = normalizeEmail(request.correo());
        if (!usuario.getCorreo().equalsIgnoreCase(correo) && repository.existsByCorreoIgnoreCase(correo)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe un usuario registrado con ese correo.");
        }
        usuario.setCorreo(correo);
        boolean passwordChanged = request.password() != null && !request.password().isBlank();
        boolean roleChanged = request.rol() != null && request.rol() != usuario.getRol();
        if (passwordChanged) {
            usuario.setPassword(passwordEncoder.encode(request.password()));
        }
        if (request.rol() != null) {
            usuario.setRol(request.rol());
        }
        if (passwordChanged || roleChanged) {
            usuario.setRefreshTokenHash(null);
            usuario.setRefreshTokenExpiresAt(null);
        }
        aplicar(usuario, request);
        return UsuarioResponse.from(repository.save(usuario));
    }

    public void eliminar(Long id) {
        repository.delete(buscar(id));
    }

    private Usuario buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No se encontró el usuario " + id + "."));
    }

    private void aplicar(Usuario usuario, UsuarioRequest request) {
        usuario.setNombre(request.nombre().trim());
        usuario.setTelefono(request.telefono());
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
