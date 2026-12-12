package com.saked.tienda.controller;

import com.saked.tienda.config.SecurityConfig;
import com.saked.tienda.dto.UsuarioResponse;
import com.saked.tienda.security.JsonAccessDeniedHandler;
import com.saked.tienda.security.JsonAuthenticationEntryPoint;
import com.saked.tienda.service.UsuarioService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(UsuarioController.class)
@Import({SecurityConfig.class, JsonAuthenticationEntryPoint.class, JsonAccessDeniedHandler.class})
class UsuarioControllerSecurityTest {
    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UsuarioService usuarioService;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    void rejectsUnauthenticatedRequestWith401() throws Exception {
        mockMvc.perform(get("/api/v1/usuarios"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(usuarioService);
    }

    @Test
    @WithMockUser(roles = "VENDEDOR")
    void rejectsSellerRequestWith403() throws Exception {
        mockMvc.perform(get("/api/v1/usuarios"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(usuarioService);
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void allowsAdminRequest() throws Exception {
        when(usuarioService.listar()).thenReturn(List.of(
                new UsuarioResponse(1L, "Admin", "admin@sake.test", null, "ADMIN", null)));

        mockMvc.perform(get("/api/v1/usuarios"))
                .andExpect(status().isOk());

        verify(usuarioService).listar();
    }
}
