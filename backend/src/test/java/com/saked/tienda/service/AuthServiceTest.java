package com.saked.tienda.service;

import com.saked.tienda.dto.LoginRequest;
import com.saked.tienda.dto.RefreshRequest;
import com.saked.tienda.dto.RegistroRequest;
import com.saked.tienda.entity.Role;
import com.saked.tienda.entity.Usuario;
import com.saked.tienda.exception.ApiException;
import com.saked.tienda.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {
    @Mock
    private UsuarioRepository usuarioRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtService jwtService;
    @Mock
    private GoogleIdentityVerifier googleIdentityVerifier;
    @InjectMocks
    private AuthService authService;

    @Test
    void publicRegistrationAlwaysCreatesAClientAndReturnsNoPassword() {
        when(usuarioRepository.existsByCorreoIgnoreCase("new@sake.test")).thenReturn(false);
        when(passwordEncoder.encode("Passw0rd!")).thenReturn("bcrypt-hash");
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(invocation -> {
            Usuario user = invocation.getArgument(0);
            user.setId(7L);
            return user;
        });

        var response = authService.registrar(new RegistroRequest("New User", "new@sake.test", "Passw0rd!", null));

        assertEquals(7L, response.id());
        assertEquals("CLIENTE", response.rol());
        verify(usuarioRepository).save(argThat(user -> user.getRol() == Role.CLIENTE
                && user.getPassword().equals("bcrypt-hash")));
    }

    @Test
    void refreshRotatesTokenAndRejectsReplay() throws Exception {
        Usuario user = new Usuario();
        user.setId(9L);
        user.setNombre("Customer");
        user.setCorreo("customer@sake.test");
        user.setPassword("bcrypt-hash");
        user.setRol(Role.CLIENTE);
        when(usuarioRepository.findByCorreoForUpdate("customer@sake.test")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("Passw0rd!", "bcrypt-hash")).thenReturn(true);
        when(jwtService.createAccessToken(user)).thenReturn("access-one", "access-two");
        when(usuarioRepository.findByRefreshTokenHashForUpdate(anyString())).thenAnswer(invocation ->
                invocation.getArgument(0).equals(user.getRefreshTokenHash()) ? Optional.of(user) : Optional.empty());

        var login = authService.iniciarSesion(new LoginRequest("customer@sake.test", "Passw0rd!"));
        String oldToken = login.refreshToken();
        String oldHash = hash(oldToken);
        assertEquals(oldHash, user.getRefreshTokenHash());
        assertEquals(900, login.expiresIn());
        assertEquals(604800, login.refreshExpiresIn());

        var refreshed = authService.renovar(new RefreshRequest(oldToken));

        assertNotEquals(oldToken, refreshed.refreshToken());
        assertNotEquals(oldHash, user.getRefreshTokenHash());
        ApiException replay = assertThrows(ApiException.class,
                () -> authService.renovar(new RefreshRequest(oldToken)));
        assertEquals(HttpStatus.UNAUTHORIZED, replay.getStatus());
    }

    @Test
    void registrationRejectsDuplicateEmailWithConflict() {
        when(usuarioRepository.existsByCorreoIgnoreCase("new@sake.test")).thenReturn(true);

        ApiException error = assertThrows(ApiException.class, () -> authService.registrar(
                new RegistroRequest("New User", "NEW@sake.test", "Passw0rd!", null)));

        assertEquals(HttpStatus.CONFLICT, error.getStatus());
        verify(passwordEncoder, never()).encode(anyString());
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    void googleSignInCreatesClientAccountAndIssuesTokens() {
        when(googleIdentityVerifier.verify("google-credential"))
                .thenReturn(new GoogleIdentityVerifier.GoogleIdentity("Google Customer", "New@Example.com"));
        when(usuarioRepository.findByCorreoForUpdate("new@example.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode(anyString())).thenReturn("random-password-hash");
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(invocation -> {
            Usuario user = invocation.getArgument(0);
            user.setId(11L);
            return user;
        });
        when(jwtService.createAccessToken(any(Usuario.class))).thenReturn("google-access-token");

        var response = authService.iniciarConGoogle("google-credential");

        assertEquals("google-access-token", response.accessToken());
        assertEquals("new@example.com", response.usuario().correo());
        assertEquals("CLIENTE", response.usuario().rol());
        verify(usuarioRepository).save(argThat(user -> user.getCorreo().equals("new@example.com")
                && user.getRol() == Role.CLIENTE
                && user.getPassword().equals("random-password-hash")));
    }

    @Test
    void googleSignInReusesAnExistingClientAccount() {
        Usuario existingUser = user();
        when(googleIdentityVerifier.verify("google-credential"))
                .thenReturn(new GoogleIdentityVerifier.GoogleIdentity("Customer", "CUSTOMER@SAKE.TEST"));
        when(usuarioRepository.findByCorreoForUpdate("customer@sake.test")).thenReturn(Optional.of(existingUser));
        when(jwtService.createAccessToken(existingUser)).thenReturn("existing-account-token");

        var response = authService.iniciarConGoogle("google-credential");

        assertEquals("existing-account-token", response.accessToken());
        assertEquals(9L, response.usuario().id());
        verify(usuarioRepository, never()).save(any());
        verify(passwordEncoder, never()).encode(anyString());
    }

    @Test
    void loginIssuesTokensForValidCredentialsWithoutExposingPassword() {
        Usuario user = user();
        when(usuarioRepository.findByCorreoForUpdate("customer@sake.test")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("Passw0rd!", "bcrypt-hash")).thenReturn(true);
        when(jwtService.createAccessToken(user)).thenReturn("access-token");

        var response = authService.iniciarSesion(new LoginRequest(" CUSTOMER@SAKE.TEST ", "Passw0rd!"));

        assertEquals("access-token", response.accessToken());
        assertEquals(Role.CLIENTE.name(), response.usuario().rol());
        assertEquals(900, response.expiresIn());
        assertNotNull(user.getRefreshTokenHash());
        assertTrue(java.util.Arrays.stream(response.usuario().getClass().getRecordComponents())
                .noneMatch(component -> component.getName().equalsIgnoreCase("password")));
    }

    @Test
    void loginRejectsWrongPasswordWithUnauthorized() {
        Usuario user = user();
        when(usuarioRepository.findByCorreoForUpdate("customer@sake.test")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong", "bcrypt-hash")).thenReturn(false);

        ApiException error = assertThrows(ApiException.class, () -> authService.iniciarSesion(
                new LoginRequest("customer@sake.test", "wrong")));

        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatus());
        verify(jwtService, never()).createAccessToken(any());
    }

    @Test
    void loginRejectsUnknownEmailWithUnauthorized() {
        when(usuarioRepository.findByCorreoForUpdate("missing@sake.test")).thenReturn(Optional.empty());

        ApiException error = assertThrows(ApiException.class, () -> authService.iniciarSesion(
                new LoginRequest("missing@sake.test", "Passw0rd!")));

        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatus());
        verify(passwordEncoder, never()).matches(anyString(), anyString());
    }

    @Test
    void refreshRejectsExpiredTokenWithUnauthorized() throws Exception {
        String oldToken = "expired-refresh";
        Usuario user = user();
        user.setRefreshTokenHash(hash(oldToken));
        user.setRefreshTokenExpiresAt(LocalDateTime.now(ZoneOffset.UTC).minusSeconds(1));
        when(usuarioRepository.findByRefreshTokenHashForUpdate(hash(oldToken))).thenReturn(Optional.of(user));

        ApiException error = assertThrows(ApiException.class,
                () -> authService.renovar(new RefreshRequest(oldToken)));

        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatus());
        verify(jwtService, never()).createAccessToken(any());
    }

    @Test
    void refreshRejectsUnknownTokenWithUnauthorized() throws Exception {
        String token = "unknown-refresh";
        when(usuarioRepository.findByRefreshTokenHashForUpdate(hash(token))).thenReturn(Optional.empty());

        ApiException error = assertThrows(ApiException.class,
                () -> authService.renovar(new RefreshRequest(token)));

        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatus());
    }

    private Usuario user() {
        Usuario user = new Usuario();
        user.setId(9L);
        user.setNombre("Customer");
        user.setCorreo("customer@sake.test");
        user.setPassword("bcrypt-hash");
        user.setRol(Role.CLIENTE);
        return user;
    }

    private String hash(String token) throws Exception {
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
        return HexFormat.of().formatHex(digest);
    }
}
