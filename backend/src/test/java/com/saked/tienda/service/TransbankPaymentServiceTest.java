package com.saked.tienda.service;

import cl.transbank.webpay.webpayplus.WebpayPlus;
import cl.transbank.webpay.webpayplus.responses.WebpayPlusTransactionCreateResponse;
import cl.transbank.webpay.webpayplus.responses.WebpayPlusTransactionStatusResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.saked.tienda.dto.TransbankPaymentRequest;
import com.saked.tienda.entity.Producto;
import com.saked.tienda.entity.TransbankPayment;
import com.saked.tienda.exception.ApiException;
import com.saked.tienda.repository.ProductoRepository;
import com.saked.tienda.repository.TransbankPaymentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.context.ApplicationEventPublisher;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TransbankPaymentServiceTest {
    @Mock
    private WebpayPlus.Transaction webpayTransaction;
    @Mock
    private ProductoRepository productoRepository;
    @Mock
    private TransbankPaymentRepository paymentRepository;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    private TransbankPaymentService service;
    private Producto product;

    @BeforeEach
    void setUp() {
        service = new TransbankPaymentService(webpayTransaction, productoRepository, paymentRepository,
                new ObjectMapper(), eventPublisher, "http://localhost:8081/api/v1/pagos/transbank/retorno");
        product = mock(Producto.class);
    }

    @Test
    void startsPaymentUsingDatabasePriceAndReservesStock() throws Exception {
        WebpayPlusTransactionCreateResponse transbankResponse = new WebpayPlusTransactionCreateResponse();
        transbankResponse.setToken("transbank-token");
        transbankResponse.setUrl("https://webpay.example/transaction");
        when(productoRepository.findByIdForUpdate(12L)).thenReturn(Optional.of(product));
        when(product.getId()).thenReturn(12L);
        when(product.getSku()).thenReturn("SKU-12");
        when(product.getNombre()).thenReturn("Perfume");
        when(product.getPrecio()).thenReturn(new BigDecimal("12990.00"));
        when(product.getStock()).thenReturn(8);
        when(webpayTransaction.create(anyString(), anyString(), anyDouble(), anyString())).thenReturn(transbankResponse);

        var response = service.iniciar(new TransbankPaymentRequest("Cliente", "cliente@example.com", "Calle 1",
                List.of(new TransbankPaymentRequest.Item(12L, 2))));

        assertEquals("https://webpay.example/transaction", response.url());
        assertEquals("transbank-token", response.token());
        verify(webpayTransaction).create(anyString(), anyString(), eq(25980.0), anyString());
        verify(product).setStock(6);

        ArgumentCaptor<TransbankPayment> paymentCaptor = ArgumentCaptor.forClass(TransbankPayment.class);
        verify(paymentRepository).save(paymentCaptor.capture());
        TransbankPayment savedPayment = paymentCaptor.getValue();
        assertEquals(25980L, savedPayment.getTotal());
        assertEquals("PENDIENTE", savedPayment.getEstado());
        assertTrue(savedPayment.getItemsJson().contains("\"productoId\":12"));
        assertFalse(savedPayment.getTokenHash().contains("transbank-token"));
    }

    @Test
    void rejectsPaymentWhenDatabaseStockIsInsufficient() {
        when(productoRepository.findByIdForUpdate(12L)).thenReturn(Optional.of(product));
        when(product.getStock()).thenReturn(1);
        when(product.getNombre()).thenReturn("Perfume");

        ApiException error = assertThrows(ApiException.class, () -> service.iniciar(
                new TransbankPaymentRequest("Cliente", "cliente@example.com", "Calle 1",
                        List.of(new TransbankPaymentRequest.Item(12L, 2)))));

        assertEquals(HttpStatus.CONFLICT, error.getStatus());
        verifyNoInteractions(webpayTransaction);
        verifyNoInteractions(paymentRepository);
        verify(product, never()).setStock(anyInt());
    }

    @Test
    void publishesPurchaseDetailsOnlyAfterAuthorizedPayment() throws Exception {
        String token = "approved-token";
        TransbankPayment payment = new TransbankPayment();
        payment.setBuyOrder("SDB-ORDER");
        payment.setSessionId("session-id");
        payment.setTokenHash(hash(token));
        payment.setEstado("PENDIENTE");
        payment.setNombre("Cliente");
        payment.setCorreo("cliente@example.com");
        payment.setDireccion("Calle 1");
        payment.setTotal(25980);
        payment.setItemsJson("[{\"productoId\":12,\"sku\":\"SKU-12\",\"nombre\":\"Perfume\","
                + "\"cantidad\":2,\"precioUnitario\":12990,\"subtotal\":25980}]");
        payment.setExpiraEn(LocalDateTime.now().plusMinutes(5));

        WebpayPlusTransactionStatusResponse transactionStatus = new WebpayPlusTransactionStatusResponse();
        transactionStatus.setStatus("AUTHORIZED");
        transactionStatus.setResponseCode((byte) 0);
        transactionStatus.setBuyOrder("SDB-ORDER");
        transactionStatus.setSessionId("session-id");
        transactionStatus.setAmount(25980);
        when(paymentRepository.findByTokenHashForUpdate(hash(token))).thenReturn(Optional.of(payment));
        when(webpayTransaction.status(token)).thenReturn(transactionStatus);

        var result = service.confirmar(token);

        assertTrue(result.paid());
        assertEquals("PAGADO", payment.getEstado());
        verify(eventPublisher).publishEvent(argThat((Object event) -> event instanceof PurchasePaidEvent purchase
                && purchase.buyOrder().equals("SDB-ORDER")
                && purchase.customerEmail().equals("cliente@example.com")
                && purchase.items().get(0).name().equals("Perfume")));
    }

    private String hash(String token) throws Exception {
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
        return HexFormat.of().formatHex(digest);
    }
}
