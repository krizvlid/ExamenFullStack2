package com.saked.tienda.repository;

import com.saked.tienda.entity.TransbankPayment;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface TransbankPaymentRepository extends JpaRepository<TransbankPayment, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from TransbankPayment p where p.tokenHash = :tokenHash")
    Optional<TransbankPayment> findByTokenHashForUpdate(@Param("tokenHash") String tokenHash);

    Optional<TransbankPayment> findByBuyOrder(String buyOrder);

    List<TransbankPayment> findAllByEstadoAndUsuarioIsNull(String estado);

    List<TransbankPayment> findAllByEstadoAndExpiraEnBefore(String estado, LocalDateTime now);
}
