package com.saked.tienda.service;

import com.saked.tienda.exception.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class GoogleIdentityVerifierTest {
    @Test
    void rejectsMalformedCredentialsAsUnauthorized() {
        GoogleIdentityVerifier verifier = new GoogleIdentityVerifier("google-client-id");

        ApiException error = assertThrows(ApiException.class, () -> verifier.verify("invalid-preview-token"));

        assertEquals(HttpStatus.UNAUTHORIZED, error.getStatus());
    }
}
