package com.saked.tienda.config;

import cl.transbank.common.IntegrationApiKeys;
import cl.transbank.webpay.webpayplus.WebpayPlus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class TransbankConfig {
    @Bean
    WebpayPlus.Transaction webpayTransaction(
            @Value("${app.transbank.environment}") String environment,
            @Value("${app.transbank.commerce-code}") String commerceCode,
            @Value("${app.transbank.api-key:}") String apiKey) {
        if ("integration".equalsIgnoreCase(environment)) {
            String integrationKey = apiKey.isBlank() ? IntegrationApiKeys.WEBPAY : apiKey;
            return WebpayPlus.Transaction.buildForIntegration(commerceCode, integrationKey);
        }
        if ("production".equalsIgnoreCase(environment)) {
            if (apiKey.isBlank() || commerceCode.isBlank() || "597055555532".equals(commerceCode)) {
                throw new IllegalStateException(
                        "Configura TRANSBANK_COMMERCE_CODE y TRANSBANK_API_KEY para usar Webpay en producción.");
            }
            return WebpayPlus.Transaction.buildForProduction(commerceCode, apiKey);
        }
        throw new IllegalStateException("TRANSBANK_ENVIRONMENT debe ser integration o production.");
    }
}
