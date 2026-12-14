package com.saked.tienda.service;

import jakarta.mail.Session;
import jakarta.mail.Multipart;
import jakarta.mail.Part;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;

import java.util.List;
import java.util.Properties;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.*;

class PurchaseEmailListenerTest {
    @Test
    void sendsReceiptEmailWithOrderAndProductDetails() throws Exception {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        @SuppressWarnings("unchecked")
        ObjectProvider<JavaMailSender> senderProvider = mock(ObjectProvider.class);
        MimeMessage mimeMessage = new MimeMessage(Session.getInstance(new Properties()));
        when(senderProvider.getIfAvailable()).thenReturn(mailSender);
        when(mailSender.createMimeMessage()).thenReturn(mimeMessage);

        PurchaseEmailListener listener = new PurchaseEmailListener(senderProvider, "sales@example.com");
        listener.sendPurchaseConfirmation(new PurchasePaidEvent(
                "SDB123", "María Cliente", "maria@example.com", "Calle 123", 25980,
                List.of(new PurchasePaidEvent.Item("SKU-12", "Perfume Néroli", 2, 12990, 25980))));

        verify(mailSender).send(mimeMessage);
        Object content = mimeMessage.getContent();
        StringBuilder body = new StringBuilder();
        appendText(content, body);
        assertTrue(body.toString().contains("SDB123"));
        assertTrue(body.toString().contains("Perfume Néroli"));
        assertTrue(body.toString().contains("2"));
        assertTrue(body.toString().contains("$25.980 CLP"));
    }

    private void appendText(Object content, StringBuilder body) throws Exception {
        if (content instanceof String text) {
            body.append(text);
        } else if (content instanceof Multipart multipart) {
            for (int index = 0; index < multipart.getCount(); index++) {
                appendText(multipart.getBodyPart(index).getContent(), body);
            }
        } else if (content instanceof Part part) {
            appendText(part.getContent(), body);
        }
    }
}
