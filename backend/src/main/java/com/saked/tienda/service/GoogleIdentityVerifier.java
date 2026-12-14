package com.saked.tienda.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.saked.tienda.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.List;

@Service
public class GoogleIdentityVerifier {
    private final String clientId;
    private final GoogleIdTokenVerifier verifier;

    public GoogleIdentityVerifier(@Value("${app.google.client-id:}") String clientId) {
        this.clientId = clientId.trim();
        this.verifier = this.clientId.isEmpty() ? null
                : new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), GsonFactory.getDefaultInstance())
                        .setAudience(List.of(this.clientId))
                        .build();
    }

    public GoogleIdentity verify(String credential) {
        if (verifier == null) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "El inicio de sesión con Google no está configurado.");
        }
        try {
            GoogleIdToken token = verifier.verify(credential);
            if (token == null) {
                throw invalidCredential();
            }
            GoogleIdToken.Payload payload = token.getPayload();
            String email = payload.getEmail();
            String name = payload.get("name") instanceof String value ? value : "";
            if (!Boolean.TRUE.equals(payload.getEmailVerified()) || email == null || email.isBlank()
                    || email.length() > 180 || payload.getSubject() == null || payload.getSubject().isBlank()) {
                throw invalidCredential();
            }
            if (name.isBlank()) {
                name = email.substring(0, email.indexOf('@'));
            }
            return new GoogleIdentity(name, email);
        } catch (IOException | GeneralSecurityException | IllegalArgumentException exception) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "No se pudo verificar la cuenta de Google.");
        }
    }

    private ApiException invalidCredential() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "La credencial de Google no es válida o el correo no está verificado.");
    }

    public record GoogleIdentity(String name, String email) {
    }
}
