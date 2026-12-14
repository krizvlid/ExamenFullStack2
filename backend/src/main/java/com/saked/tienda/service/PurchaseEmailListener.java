package com.saked.tienda.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.util.HtmlUtils;

import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.util.Locale;
import java.util.stream.Collectors;

@Component
public class PurchaseEmailListener {
    private static final Logger LOGGER = LoggerFactory.getLogger(PurchaseEmailListener.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final String senderAddress;

    public PurchaseEmailListener(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${app.mail.from:no-reply@casaneroli.cl}") String senderAddress) {
        this.mailSenderProvider = mailSenderProvider;
        this.senderAddress = senderAddress;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void sendPurchaseConfirmation(PurchasePaidEvent purchase) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            LOGGER.error("Pago {} aprobado, pero el correo de confirmación no se envió porque SMTP no está configurado.",
                    purchase.buyOrder());
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(senderAddress);
            helper.setTo(purchase.customerEmail());
            helper.setSubject("Compra confirmada · Casa Néroli · " + purchase.buyOrder());
            helper.setText(plainText(purchase), htmlBody(purchase));
            mailSender.send(message);
        } catch (MessagingException | MailException exception) {
            LOGGER.error("Pago {} aprobado, pero falló el envío del correo a {}.",
                    purchase.buyOrder(), purchase.customerEmail(), exception);
        }
    }

    private String plainText(PurchasePaidEvent purchase) {
        String lines = purchase.items().stream()
                .map(item -> String.format(Locale.ROOT, "%s (%s) x%d — %s",
                        item.name(), item.sku(), item.quantity(), money(item.subtotal())))
                .collect(Collectors.joining("\n"));
        return "Hola " + purchase.customerName() + ",\n\n"
                + "Tu pago fue aprobado. Este es el detalle de tu compra:\n\n"
                + lines + "\n\n"
                + "Total pagado: " + money(purchase.total()) + "\n"
                + "Dirección de entrega: " + purchase.shippingAddress() + "\n"
                + "Número de orden: " + purchase.buyOrder() + "\n\n"
                + "Gracias por comprar en Casa Néroli.";
    }

    private String htmlBody(PurchasePaidEvent purchase) {
        String rows = purchase.items().stream()
                .map(item -> "<tr><td style=\"padding:10px;border-bottom:1px solid #eee\">"
                        + HtmlUtils.htmlEscape(item.name()) + "<br><small>SKU: "
                        + HtmlUtils.htmlEscape(item.sku()) + "</small></td><td style=\"padding:10px;border-bottom:1px solid #eee\">"
                        + item.quantity() + "</td><td style=\"padding:10px;border-bottom:1px solid #eee\">"
                        + money(item.unitPrice()) + "</td><td style=\"padding:10px;border-bottom:1px solid #eee\">"
                        + money(item.subtotal()) + "</td></tr>")
                .collect(Collectors.joining());
        return "<div style=\"font-family:Arial,sans-serif;color:#222;max-width:680px;margin:auto\">"
                + "<h1 style=\"font-weight:400\">Casa Néroli</h1><h2>¡Gracias por tu compra, "
                + HtmlUtils.htmlEscape(purchase.customerName()) + "!</h2>"
                + "<p>Tu pago fue aprobado. Aquí tienes el detalle de tu pedido:</p>"
                + "<table style=\"width:100%;border-collapse:collapse;text-align:left\"><thead><tr>"
                + "<th style=\"padding:10px;border-bottom:1px solid #ccc\">Producto</th>"
                + "<th style=\"padding:10px;border-bottom:1px solid #ccc\">Cantidad</th>"
                + "<th style=\"padding:10px;border-bottom:1px solid #ccc\">Precio</th>"
                + "<th style=\"padding:10px;border-bottom:1px solid #ccc\">Subtotal</th>"
                + "</tr></thead><tbody>" + rows + "</tbody></table>"
                + "<p><strong>Total pagado: " + money(purchase.total()) + "</strong></p>"
                + "<p>Dirección de entrega: " + HtmlUtils.htmlEscape(purchase.shippingAddress()) + "</p>"
                + "<p>Número de orden: " + HtmlUtils.htmlEscape(purchase.buyOrder()) + "</p>"
                + "<p>Gracias por comprar en Casa Néroli.</p></div>";
    }

    private String money(long amount) {
        return "$" + NumberFormat.getIntegerInstance(Locale.forLanguageTag("es-CL")).format(amount) + " CLP";
    }
}
