package com.saked.tienda.security;

import com.saked.tienda.entity.Role;
import com.saked.tienda.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;

public final class JwtIdentity {
    private JwtIdentity() {
    }

    public static Long userId(Jwt jwt) {
        Object claim = jwt.getClaim("uid");
        if (claim instanceof Number number && number.longValue() > 0) {
            return number.longValue();
        }
        throw new ApiException(HttpStatus.UNAUTHORIZED, "El token no contiene un usuario válido.");
    }

    public static Role role(Jwt jwt) {
        try {
            return Role.valueOf(jwt.getClaimAsString("role"));
        } catch (IllegalArgumentException | NullPointerException exception) {
            throw new ApiException(HttpStatus.FORBIDDEN, "El rol del token no es válido.");
        }
    }
}
