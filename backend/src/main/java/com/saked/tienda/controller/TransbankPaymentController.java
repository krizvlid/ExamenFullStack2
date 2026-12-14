package com.saked.tienda.controller;

import com.saked.tienda.dto.TransbankPaymentRequest;
import com.saked.tienda.dto.TransbankPaymentResponse;
import com.saked.tienda.dto.TransbankPaymentStatusResponse;
import com.saked.tienda.exception.ApiException;
import com.saked.tienda.security.JwtIdentity;
import com.saked.tienda.service.TransbankPaymentService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;

@RestController
@RequestMapping("/api/v1/pagos/transbank")
public class TransbankPaymentController {
    private final TransbankPaymentService service;
    private final String frontendUrl;

    public TransbankPaymentController(
            TransbankPaymentService service,
            @Value("${app.frontend-url}") String frontendUrl) {
        this.service = service;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TransbankPaymentResponse iniciar(
            @Valid @RequestBody TransbankPaymentRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return service.iniciar(request, JwtIdentity.userId(jwt));
    }

    @GetMapping("/orden/{buyOrder}")
    public TransbankPaymentStatusResponse consultarEstado(@PathVariable String buyOrder) {
        return service.consultarEstado(buyOrder);
    }

    @RequestMapping(value = "/retorno", method = {RequestMethod.GET, RequestMethod.POST})
    public ResponseEntity<Void> retorno(
            @RequestParam(name = "token_ws", required = false) String token,
            @RequestParam(name = "TBK_TOKEN", required = false) String cancellationToken) {
        if (token != null && !token.isBlank()) {
            try {
                TransbankPaymentService.PaymentResult result = service.confirmar(token);
                return ResponseEntity.status(HttpStatus.SEE_OTHER)
                        .location(resultUrl(result.paid(), result.paid() ? "approved" : "rejected", result.buyOrder()))
                        .build();
            } catch (ApiException exception) {
                return ResponseEntity.status(HttpStatus.SEE_OTHER).location(resultUrl(false, "verification", null)).build();
            }
        }

        if (cancellationToken == null || cancellationToken.isBlank()) {
            return ResponseEntity.status(HttpStatus.SEE_OTHER).location(resultUrl(false, "timeout", null)).build();
        }

        try {
            TransbankPaymentService.PaymentResult result = service.cancelar(cancellationToken);
            return ResponseEntity.status(HttpStatus.SEE_OTHER)
                    .location(resultUrl(result.paid(), result.paid() ? "approved" : "cancelled", result.buyOrder()))
                    .build();
        } catch (ApiException exception) {
            return ResponseEntity.status(HttpStatus.SEE_OTHER).location(resultUrl(false, "error", null)).build();
        }
    }

    private URI resultUrl(boolean paid, String status, String buyOrder) {
        UriComponentsBuilder builder = UriComponentsBuilder.fromUriString(frontendUrl)
                .path(paid ? "/tienda/pago-correcto" : "/tienda/pago-error")
                .queryParam("payment", status);
        if (buyOrder != null) {
            builder.queryParam("order", buyOrder);
        }
        return builder.build().encode().toUri();
    }
}
