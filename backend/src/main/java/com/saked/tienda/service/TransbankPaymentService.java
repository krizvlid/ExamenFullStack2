package com.saked.tienda.service;

import cl.transbank.webpay.exception.TransactionCommitException;
import cl.transbank.webpay.exception.TransactionCreateException;
import cl.transbank.webpay.exception.TransactionStatusException;
import cl.transbank.webpay.webpayplus.WebpayPlus;
import cl.transbank.webpay.webpayplus.responses.WebpayPlusTransactionCreateResponse;
import cl.transbank.webpay.webpayplus.responses.WebpayPlusTransactionStatusResponse;
import com.saked.tienda.entity.Boleta;
import com.saked.tienda.entity.DetalleBoleta;
import com.saked.tienda.entity.EstadoBoleta;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.saked.tienda.dto.TransbankPaymentRequest;
import com.saked.tienda.dto.TransbankPaymentResponse;
import com.saked.tienda.dto.TransbankPaymentStatusResponse;
import com.saked.tienda.entity.Producto;
import com.saked.tienda.entity.Role;
import com.saked.tienda.entity.TransbankPayment;
import com.saked.tienda.entity.Usuario;
import com.saked.tienda.exception.ApiException;
import com.saked.tienda.repository.BoletaRepository;
import com.saked.tienda.repository.ProductoRepository;
import com.saked.tienda.repository.TransbankPaymentRepository;
import com.saked.tienda.repository.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class TransbankPaymentService {
    private static final Logger LOGGER = LoggerFactory.getLogger(TransbankPaymentService.class);
    private static final long MAX_TRANSACTION_AMOUNT = 999_999_999L;
    private static final int PAYMENT_EXPIRATION_MINUTES = 15;
    private static final TypeReference<List<PaymentLine>> PAYMENT_LINES_TYPE = new TypeReference<>() { };

    private final WebpayPlus.Transaction webpayTransaction;
    private final BoletaRepository boletaRepository;
    private final ProductoRepository productoRepository;
    private final TransbankPaymentRepository paymentRepository;
    private final UsuarioRepository usuarioRepository;
    private final ObjectMapper objectMapper;
    private final ApplicationEventPublisher eventPublisher;
    private final String returnUrl;

    public TransbankPaymentService(
            WebpayPlus.Transaction webpayTransaction,
            BoletaRepository boletaRepository,
            ProductoRepository productoRepository,
            TransbankPaymentRepository paymentRepository,
            UsuarioRepository usuarioRepository,
            ObjectMapper objectMapper,
            ApplicationEventPublisher eventPublisher,
            @Value("${app.transbank.return-url}") String returnUrl) {
        this.webpayTransaction = webpayTransaction;
        this.boletaRepository = boletaRepository;
        this.productoRepository = productoRepository;
        this.paymentRepository = paymentRepository;
        this.usuarioRepository = usuarioRepository;
        this.objectMapper = objectMapper;
        this.eventPublisher = eventPublisher;
        this.returnUrl = returnUrl;
    }

    @Transactional
    public TransbankPaymentResponse iniciar(TransbankPaymentRequest request, Long usuarioId) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .filter(account -> account.getRol() == Role.CLIENTE)
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN,
                        "La compra requiere una cuenta de cliente válida."));
        Map<Long, Integer> quantitiesByProduct = new LinkedHashMap<>();
        for (TransbankPaymentRequest.Item item : request.items()) {
            try {
                quantitiesByProduct.merge(item.productoId(), item.cantidad(), Math::addExact);
            } catch (ArithmeticException exception) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "La cantidad solicitada no es válida.");
            }
        }

        List<Producto> products = new ArrayList<>();
        List<PaymentLine> lines = new ArrayList<>();
        long total = 0;
        for (Map.Entry<Long, Integer> entry : quantitiesByProduct.entrySet()) {
            Producto product = productoRepository.findByIdForUpdate(entry.getKey())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND,
                            "No se encontró el producto " + entry.getKey() + "."));
            int quantity = entry.getValue();
            if (product.getStock() < quantity) {
                throw new ApiException(HttpStatus.CONFLICT,
                        "Stock insuficiente para \"" + product.getNombre() + "\". Disponible: " + product.getStock() + ".");
            }
            long unitPrice;
            try {
                unitPrice = product.getPrecio().stripTrailingZeros().longValueExact();
            } catch (ArithmeticException exception) {
                throw new ApiException(HttpStatus.CONFLICT, "El precio del catálogo no es válido para pagar en CLP.");
            }
            long subtotal;
            try {
                subtotal = Math.multiplyExact(unitPrice, quantity);
                total = Math.addExact(total, subtotal);
            } catch (ArithmeticException exception) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "El total del pedido excede el máximo permitido.");
            }
            products.add(product);
            lines.add(new PaymentLine(product.getId(), product.getSku(), product.getNombre(),
                    quantity, unitPrice, subtotal));
        }
        if (total <= 0 || total > MAX_TRANSACTION_AMOUNT) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "El total del pedido está fuera del rango permitido por Transbank.");
        }

        String buyOrder = "SDB" + UUID.randomUUID().toString().replace("-", "").substring(0, 23);
        String sessionId = UUID.randomUUID().toString().replace("-", "");
        WebpayPlusTransactionCreateResponse response;
        try {
            response = webpayTransaction.create(buyOrder, sessionId, total, returnUrl);
        } catch (IOException | TransactionCreateException exception) {
            LOGGER.error("Transbank no pudo iniciar el pago para la orden {}.", buyOrder, exception);
            throw new ApiException(HttpStatus.BAD_GATEWAY, "No se pudo iniciar el pago con Transbank. Inténtalo nuevamente.");
        }
        if (response.getToken() == null || response.getToken().isBlank()
                || response.getUrl() == null || response.getUrl().isBlank()) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Transbank devolvió una respuesta de pago incompleta.");
        }

        for (Producto product : products) {
            product.setStock(product.getStock() - quantitiesByProduct.get(product.getId()));
        }

        TransbankPayment payment = new TransbankPayment();
        payment.setBuyOrder(buyOrder);
        payment.setSessionId(sessionId);
        payment.setTokenHash(hashToken(response.getToken()));
        payment.setUsuario(usuario);
        payment.setNombre(usuario.getNombre());
        payment.setCorreo(usuario.getCorreo().trim().toLowerCase());
        payment.setDireccion(request.direccion().trim());
        payment.setTotal(total);
        payment.setItemsJson(serializeLines(lines));
        payment.setExpiraEn(LocalDateTime.now().plusMinutes(PAYMENT_EXPIRATION_MINUTES));
        paymentRepository.save(payment);

        return new TransbankPaymentResponse(response.getUrl(), response.getToken(), buyOrder);
    }

    @Transactional
    public PaymentResult confirmar(String token) {
        TransbankPayment payment = buscarPorToken(token);
        if ("PAGADO".equals(payment.getEstado())) {
            return new PaymentResult(payment.getBuyOrder(), true);
        }
        if (!"PENDIENTE".equals(payment.getEstado())) {
            return new PaymentResult(payment.getBuyOrder(), false);
        }
        if (payment.getExpiraEn().isBefore(LocalDateTime.now())) {
            liberarStock(payment);
            payment.setEstado("EXPIRADO");
            return new PaymentResult(payment.getBuyOrder(), false);
        }

        WebpayPlusTransactionStatusResponse transactionStatus;
        try {
            transactionStatus = webpayTransaction.status(token);
            if ("INITIALIZED".equalsIgnoreCase(transactionStatus.getStatus())) {
                transactionStatus = webpayTransaction.commit(token);
            }
        } catch (IOException | TransactionStatusException | TransactionCommitException exception) {
            LOGGER.error("No se pudo confirmar con Transbank la orden {}.", payment.getBuyOrder(), exception);
            throw new ApiException(HttpStatus.BAD_GATEWAY,
                    "No se pudo confirmar el pago con Transbank. Conserva el comprobante e inténtalo nuevamente.");
        }

        if (!"AUTHORIZED".equalsIgnoreCase(transactionStatus.getStatus())
                || transactionStatus.getResponseCode() != 0) {
            liberarStock(payment);
            payment.setEstado("RECHAZADO");
            return new PaymentResult(payment.getBuyOrder(), false);
        }
        if (!payment.getBuyOrder().equals(transactionStatus.getBuyOrder())
                || !payment.getSessionId().equals(transactionStatus.getSessionId())
                || Double.compare(transactionStatus.getAmount(), payment.getTotal()) != 0) {
            LOGGER.error("Los datos confirmados por Transbank no coinciden con la orden {}.", payment.getBuyOrder());
            throw new ApiException(HttpStatus.BAD_GATEWAY, "No se pudo validar la respuesta del pago.");
        }

        Usuario usuario = payment.getUsuario();
        if (usuario == null) {
            usuario = usuarioRepository.findByCorreoIgnoreCase(payment.getCorreo())
                    .filter(account -> account.getRol() == Role.CLIENTE)
                    .orElseThrow(() -> new ApiException(HttpStatus.CONFLICT,
                            "No se encontró la cuenta asociada a esta compra."));
        }
        if (!guardarBoleta(payment, usuario)) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "El pago fue autorizado, pero no se pudo generar la boleta. Conserva el comprobante y contacta a soporte.");
        }
        payment.setUsuario(usuario);
        payment.setEstado("PAGADO");
        List<PurchasePaidEvent.Item> purchasedItems = deserializeLines(payment.getItemsJson()).stream()
                .map(line -> new PurchasePaidEvent.Item(
                        line.sku(), line.nombre(), line.cantidad(), line.precioUnitario(), line.subtotal()))
                .toList();
        eventPublisher.publishEvent(new PurchasePaidEvent(
                payment.getBuyOrder(), payment.getNombre(), payment.getCorreo(),
                payment.getDireccion(), payment.getTotal(), purchasedItems));
        return new PaymentResult(payment.getBuyOrder(), true);
    }

    @Transactional
    public PaymentResult cancelar(String token) {
        TransbankPayment payment = buscarPorToken(token);
        if ("PENDIENTE".equals(payment.getEstado())) {
            liberarStock(payment);
            payment.setEstado("CANCELADO");
        }
        return new PaymentResult(payment.getBuyOrder(), "PAGADO".equals(payment.getEstado()));
    }

    @Transactional(readOnly = true)
    public TransbankPaymentStatusResponse consultarEstado(String buyOrder) {
        TransbankPayment payment = paymentRepository.findByBuyOrder(buyOrder)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No se encontró la orden de pago."));
        return new TransbankPaymentStatusResponse(payment.getBuyOrder(), payment.getEstado(), payment.getTotal());
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void recuperarComprasPagadasAnteriores() {
        List<TransbankPayment> paidWithoutUser =
                paymentRepository.findAllByEstadoAndUsuarioIsNull("PAGADO");
        int recovered = 0;
        for (TransbankPayment payment : paidWithoutUser) {
            Usuario usuario = usuarioRepository.findByCorreoIgnoreCase(payment.getCorreo())
                    .filter(account -> account.getRol() == Role.CLIENTE)
                    .orElse(null);
            if (usuario == null) {
                LOGGER.warn("No se pudo asociar la orden pagada {} a una cuenta de cliente.", payment.getBuyOrder());
                continue;
            }
            if (guardarBoleta(payment, usuario)) {
                payment.setUsuario(usuario);
                recovered++;
            }
        }
        if (recovered > 0) {
            LOGGER.info("Se recuperaron {} compras pagadas para el historial de clientes.", recovered);
        }
    }

    @Scheduled(fixedDelay = 60_000)
    @Transactional
    public void expirarPagosPendientes() {
        List<TransbankPayment> expired = paymentRepository
                .findAllByEstadoAndExpiraEnBefore("PENDIENTE", LocalDateTime.now());
        for (TransbankPayment candidate : expired) {
            TransbankPayment payment = paymentRepository.findByTokenHashForUpdate(candidate.getTokenHash())
                    .orElseThrow(() -> new IllegalStateException("Desapareció una orden de pago pendiente."));
            if ("PENDIENTE".equals(payment.getEstado())
                    && payment.getExpiraEn().isBefore(LocalDateTime.now())) {
                liberarStock(payment);
                payment.setEstado("EXPIRADO");
            }
        }
    }

    private TransbankPayment buscarPorToken(String token) {
        if (token == null || token.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Transbank no devolvió el identificador de pago.");
        }
        return paymentRepository.findByTokenHashForUpdate(hashToken(token))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No se encontró la orden de pago."));
    }

    private void liberarStock(TransbankPayment payment) {
        for (PaymentLine line : deserializeLines(payment.getItemsJson())) {
            Producto product = productoRepository.findByIdForUpdate(line.productoId())
                    .orElseThrow(() -> new ApiException(HttpStatus.CONFLICT,
                            "No se puede restaurar stock de un producto eliminado."));
            product.setStock(Math.addExact(product.getStock(), line.cantidad()));
        }
    }

    private boolean guardarBoleta(TransbankPayment payment, Usuario usuario) {
        if (boletaRepository.existsByNumeroPago(payment.getBuyOrder())) {
            return true;
        }

        List<PaymentLine> lines = deserializeLines(payment.getItemsJson());
        List<DetalleBoleta> details = new ArrayList<>();
        for (PaymentLine line : lines) {
            Producto product = productoRepository.findById(line.productoId()).orElse(null);
            if (product == null) {
                LOGGER.error("No se pudo crear la boleta de la orden {}: no existe el producto {}.",
                        payment.getBuyOrder(), line.productoId());
                return false;
            }
            DetalleBoleta detail = new DetalleBoleta();
            detail.setProducto(product);
            detail.setCantidad(line.cantidad());
            detail.setPrecioUnitario(BigDecimal.valueOf(line.precioUnitario()));
            detail.setSubtotal(BigDecimal.valueOf(line.subtotal()));
            details.add(detail);
        }

        Boleta boleta = new Boleta();
        boleta.setUsuario(usuario);
        boleta.setNumeroPago(payment.getBuyOrder());
        boleta.setTotal(BigDecimal.valueOf(payment.getTotal()));
        boleta.setEstado(EstadoBoleta.EMITIDA);
        boleta.reemplazarDetalles(details);
        boletaRepository.save(boleta);
        return true;
    }

    private String serializeLines(List<PaymentLine> lines) {
        try {
            return objectMapper.writeValueAsString(lines);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("No se pudieron guardar los productos de la orden.", exception);
        }
    }

    private List<PaymentLine> deserializeLines(String json) {
        try {
            return objectMapper.readValue(json, PAYMENT_LINES_TYPE);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("No se pudieron leer los productos reservados de la orden.", exception);
        }
    }

    private static String hashToken(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("La JVM no dispone de SHA-256.", exception);
        }
    }

    public record PaymentResult(String buyOrder, boolean paid) {
    }

    private record PaymentLine(Long productoId, String sku, String nombre, int cantidad, long precioUnitario, long subtotal) {
    }
}
