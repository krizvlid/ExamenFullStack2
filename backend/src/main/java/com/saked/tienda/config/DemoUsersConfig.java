package com.saked.tienda.config;

import com.saked.tienda.entity.Role;
import com.saked.tienda.entity.Usuario;
import com.saked.tienda.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Locale;

@Configuration
public class DemoUsersConfig {
    @Bean
    ApplicationRunner demoUsersRunner(
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.demo-users-enabled:false}") boolean enabled,
            @Value("${DEMO_ADMIN_PASSWORD:123}") String adminPassword,
            @Value("${DEMO_SELLER_PASSWORD:123}") String sellerPassword,
            @Value("${DEMO_CUSTOMER_PASSWORD:123}") String customerPassword) {
        return args -> {
            if (!enabled) {
                return;
            }
            List<DemoUser> users = List.of(
                    new DemoUser("admin@sake.test", "Administrador", Role.ADMIN, adminPassword),
                    new DemoUser("vendedor@sake.test", "Vendedor", Role.VENDEDOR, sellerPassword),
                    new DemoUser("cliente@sake.test", "Usuario", Role.CLIENTE, customerPassword)
            );
            for (DemoUser demoUser : users) {
                if (demoUser.password().isBlank() || demoUser.password().length() > 72) {
                    throw new IllegalStateException("Define la contraseña demo para " + demoUser.email()
                            + " con una longitud de 1 a 72 caracteres.");
                }
            }
            for (DemoUser demoUser : users) {
                String email = demoUser.email().toLowerCase(Locale.ROOT);
                var existing = usuarioRepository.findByCorreoIgnoreCase(email);
                if (existing.isPresent()) {
                    Usuario usuario = existing.get();
                    if (usuario.getRol() != demoUser.role()) {
                        throw new IllegalStateException("El usuario de demostración " + email
                                + " ya existe con otro rol; no se modificaron sus datos.");
                    }
                    usuario.setNombre(demoUser.name());
                    usuario.setPassword(passwordEncoder.encode(demoUser.password()));
                    usuario.setRefreshTokenHash(null);
                    usuario.setRefreshTokenExpiresAt(null);
                    usuarioRepository.save(usuario);
                    continue;
                }
                Usuario usuario = new Usuario();
                usuario.setNombre(demoUser.name());
                usuario.setCorreo(email);
                usuario.setPassword(passwordEncoder.encode(demoUser.password()));
                usuario.setRol(demoUser.role());
                usuarioRepository.save(usuario);
            }
        };
    }

    private record DemoUser(String email, String name, Role role, String password) {
    }
}
