package com.saked.tienda.service;

import com.saked.tienda.dto.ContactoRequest;
import com.saked.tienda.entity.MensajeContacto;
import com.saked.tienda.repository.MensajeContactoRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ContactoServiceTest {
    @Mock
    private MensajeContactoRepository repository;

    @InjectMocks
    private ContactoService contactoService;

    @Test
    void storesTrimmedContactMessage() {
        when(repository.save(any(MensajeContacto.class))).thenAnswer(invocation -> {
            MensajeContacto mensaje = invocation.getArgument(0);
            mensaje.setNombre(mensaje.getNombre());
            return mensaje;
        });

        var saved = contactoService.crear(new ContactoRequest(
                "  Ana Pérez ",
                "  ana@example.cl ",
                "  Quiero conocer sus fragancias.  "
        ));

        assertEquals("Ana Pérez", saved.nombre());
        assertEquals("ana@example.cl", saved.correo());
        assertEquals("Quiero conocer sus fragancias.", saved.comentario());
        verify(repository).save(any(MensajeContacto.class));
    }
}
