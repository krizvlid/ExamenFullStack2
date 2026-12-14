package com.saked.tienda.service;

import com.saked.tienda.dto.AuthResponse;
import com.saked.tienda.dto.LoginRequest;
import com.saked.tienda.dto.RefreshRequest;
import com.saked.tienda.dto.RegistroRequest;
import com.saked.tienda.dto.UsuarioResponse;
import com.saked.tienda.entity.Role;
import com.saked.tienda.entity.Usuario;
import com.saked.tienda.exception.ApiException;
import com.saked.tienda.repository.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.Locale;

@Service
@Transactional
public class AuthService {
    public static final Duration REFRESH_TOKEN_LIFETIME = Duration.ofDays(7);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final GoogleIdentityVerifier googleIdentityVerifier;

    public AuthService(
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            GoogleIdentityVerifier googleIdentityVerifier) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.googleIdentityVerifier = googleIdentityVerifier;
    }

    public UsuarioResponse registrar(RegistroRequest request) {
        String correo = normalizeEmail(request.correo());
        if (usuarioRepository.existsByCorreoIgnoreCase(correo)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe un usuario registrado con ese correo.");
        }
        Usuario usuario = new Usuario();
        usuario.setNombre(request.nombre().trim());
        usuario.setCorreo(correo);
        usuario.setPassword(passwordEncoder.encode(request.password()));
        usuario.setTelefono(request.telefono());
        usuario.setRol(Role.CLIENTE);
        return UsuarioResponse.from(usuarioRepository.save(usuario));
    }

    public AuthResponse iniciarSesion(LoginRequest request) {
        Usuario usuario = usuarioRepository.findByCorreoForUpdate(resolveLoginEmail(request.correo()))
                .orElseThrow(this::invalidCredentials);
        if (!passwordEncoder.matches(request.password(), usuario.getPassword())) {
            throw invalidCredentials();
        }
        return emitirTokens(usuario);
    }

    public AuthResponse iniciarConGoogle(String credential) {
        GoogleIdentityVerifier.GoogleIdentity identity = googleIdentityVerifier.verify(credential);
        String correo = normalizeEmail(identity.email());
        Usuario usuario = usuarioRepository.findByCorreoForUpdate(correo).orElseGet(() -> {
            Usuario newUser = new Usuario();
            newUser.setNombre(identity.name().trim().substring(0, Math.min(identity.name().trim().length(), 120)));
            newUser.setCorreo(correo);
            newUser.setPassword(passwordEncoder.encode(generateRefreshToken()));
            newUser.setRol(Role.CLIENTE);
            return usuarioRepository.save(newUser);
        });
        if (usuario.getRol() != Role.CLIENTE) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Google solo puede iniciar sesión en cuentas de cliente.");
        }
        return emitirTokens(usuario);
    }

    public AuthResponse renovar(RefreshRequest request) {
        String tokenHash = hashRefreshToken(request.refreshToken());
        Usuario usuario = usuarioRepository.findByRefreshTokenHashForUpdate(tokenHash)
                .orElseThrow(this::invalidRefreshToken);
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        if (usuario.getRefreshTokenExpiresAt() == null || !usuario.getRefreshTokenExpiresAt().isAfter(now)) {
            throw invalidRefreshToken();
        }
        return emitirTokens(usuario);
    }

    public void cerrarSesion(Long usuarioId) {
        Usuario usuario = usuarioRepository.findByIdForUpdate(usuarioId)
                .orElseThrow(this::invalidRefreshToken);
        usuario.setRefreshTokenHash(null);
        usuario.setRefreshTokenExpiresAt(null);
    }

    private AuthResponse emitirTokens(Usuario usuario) {
        String refreshToken = generateRefreshToken();
        LocalDateTime refreshExpiry = LocalDateTime.now(ZoneOffset.UTC).plus(REFRESH_TOKEN_LIFETIME);
        usuario.setRefreshTokenHash(hashRefreshToken(refreshToken));
        usuario.setRefreshTokenExpiresAt(refreshExpiry);
        String accessToken = jwtService.createAccessToken(usuario);
        return new AuthResponse("Bearer", accessToken, JwtService.ACCESS_TOKEN_LIFETIME.toSeconds(),
                refreshToken, REFRESH_TOKEN_LIFETIME.toSeconds(), UsuarioResponse.from(usuario));
    }

    private String generateRefreshToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String hashRefreshToken(String refreshToken) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(refreshToken.getBytes(StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 no está disponible en esta instalación de Java.", exception);
        }
    }

    private ApiException invalidCredentials() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos.");
    }

    private ApiException invalidRefreshToken() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "El refresh token no es válido, expiró o ya fue utilizado.");
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String resolveLoginEmail(String login) {
        String normalized = normalizeEmail(login);
        return switch (normalized) {
            case "admin" -> "admin@sake.test";
            case "vendedor" -> "vendedor@sake.test";
            case "cliente", "usuario" -> "cliente@sake.test";
            default -> normalized;
        };
    }
}
