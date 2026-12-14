package com.saked.tienda.controller;

import com.saked.tienda.service.TransbankPaymentService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class TransbankPaymentControllerTest {
    @Mock
    private TransbankPaymentService service;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        TransbankPaymentController controller = new TransbankPaymentController(service, "http://localhost:5173");
        mockMvc = MockMvcBuilders.standaloneSetup(controller).build();
    }

    @Test
    void confirmsSuccessfulGetReturnFromTransbank() throws Exception {
        when(service.confirmar("webpay-token"))
                .thenReturn(new TransbankPaymentService.PaymentResult("SDB-ORDER", true));

        mockMvc.perform(get("/api/v1/pagos/transbank/retorno").param("token_ws", "webpay-token"))
                .andExpect(status().isSeeOther())
                .andExpect(header().string("Location",
                        "http://localhost:5173/tienda/pago-correcto?payment=approved&order=SDB-ORDER"));

        verify(service).confirmar("webpay-token");
    }

    @Test
    void cancelsPostReturnFromIntegrationEnvironment() throws Exception {
        when(service.cancelar("webpay-token"))
                .thenReturn(new TransbankPaymentService.PaymentResult("SDB-ORDER", false));

        mockMvc.perform(post("/api/v1/pagos/transbank/retorno").param("TBK_TOKEN", "webpay-token"))
                .andExpect(status().isSeeOther())
                .andExpect(header().string("Location",
                        "http://localhost:5173/tienda/pago-error?payment=cancelled&order=SDB-ORDER"));

        verify(service).cancelar("webpay-token");
    }

    @Test
    void redirectsWhenTransbankReturnsWithoutAToken() throws Exception {
        mockMvc.perform(get("/api/v1/pagos/transbank/retorno").param("TBK_ID_SESION", "session-id"))
                .andExpect(status().isSeeOther())
                .andExpect(header().string("Location",
                        "http://localhost:5173/tienda/pago-error?payment=timeout"));
    }
}
