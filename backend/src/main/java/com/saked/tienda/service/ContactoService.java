package com.saked.tienda.service;

import com.saked.tienda.dto.ContactoRequest;
import com.saked.tienda.dto.MensajeContactoResponse;
import com.saked.tienda.entity.MensajeContacto;
import com.saked.tienda.repository.MensajeContactoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class ContactoService {
    private final MensajeContactoRepository repository;

    public ContactoService(MensajeContactoRepository repository) {
        this.repository = repository;
    }

    public MensajeContactoResponse crear(ContactoRequest request) {
        MensajeContacto mensaje = new MensajeContacto();
        mensaje.setNombre(request.nombre().trim());
        mensaje.setCorreo(request.correo().trim());
        mensaje.setComentario(request.comentario().trim());
        return MensajeContactoResponse.from(repository.save(mensaje));
    }

    @Transactional(readOnly = true)
    public List<MensajeContactoResponse> listar() {
        return repository.findAllByOrderByCreadoEnDesc().stream()
                .map(MensajeContactoResponse::from)
                .toList();
    }
}
