package com.business.stock.repository;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.entity.Payment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    @Modifying
    @Query("DELETE FROM Payment p WHERE p.referenceType = 'CUSTOMER_BALANCE' AND p.referenceId = :customerId")
    void deleteCustomerBalancePayments(@Param("customerId") Long customerId);

    @Modifying
    @Query("DELETE FROM Payment p WHERE p.referenceType = 'SALE' AND p.referenceId IN :saleIds")
    void deleteSalePayments(@Param("saleIds") Collection<Long> saleIds);

    @Modifying
    @Query("DELETE FROM Payment p WHERE p.referenceType = 'SUPPLIER_BALANCE' AND p.referenceId = :supplierId")
    void deleteSupplierBalancePayments(@Param("supplierId") Long supplierId);

    @Modifying
    @Query("DELETE FROM Payment p WHERE p.referenceType = 'PURCHASE' AND p.referenceId IN :purchaseIds")
    void deletePurchasePayments(@Param("purchaseIds") Collection<Long> purchaseIds);

    Optional<Payment> findByPaymentNumber(String paymentNumber);

    boolean existsByPaymentNumber(String paymentNumber);

    Page<Payment> findByReferenceTypeAndReferenceId(String referenceType, Long referenceId, Pageable pageable);

    List<Payment> findByReferenceTypeAndReferenceIdAndActiveTrue(String referenceType, Long referenceId);

    Page<Payment> findByPaymentMethod(PaymentMethod paymentMethod, Pageable pageable);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p " +
           "WHERE p.referenceType = :referenceType AND p.referenceId = :referenceId AND p.status <> 'REFUNDED' AND p.active = true")
    BigDecimal calculateTotalPaidForReference(
            @Param("referenceType") String referenceType,
            @Param("referenceId") Long referenceId);

    @Query("SELECT p.referenceId, COALESCE(SUM(p.amount), 0) FROM Payment p " +
           "WHERE p.referenceType = :referenceType AND p.referenceId IN :referenceIds AND p.status <> 'REFUNDED' AND p.active = true " +
           "GROUP BY p.referenceId")
    List<Object[]> calculateTotalPaidForReferenceIds(
            @Param("referenceType") String referenceType,
            @Param("referenceIds") java.util.Collection<Long> referenceIds);

    @Query("SELECT p FROM Payment p WHERE " +
           "(:referenceType IS NULL OR p.referenceType = :referenceType) AND " +
           "(:referenceId IS NULL OR p.referenceId = :referenceId) AND " +
           "(:paymentMethod IS NULL OR p.paymentMethod = :paymentMethod) AND " +
           "(:status IS NULL OR p.status = :status) AND " +
           "(:active IS NULL OR p.active = :active) AND " +
           "(:startDate IS NULL OR p.paymentDate >= :startDate) AND " +
           "(:endDate IS NULL OR p.paymentDate <= :endDate) AND " +
           "(:search IS NULL OR " +
           " LOWER(p.paymentNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(p.transactionId) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(p.notes) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(p.createdBy) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Payment> searchPayments(
            @Param("referenceType") String referenceType,
            @Param("referenceId") Long referenceId,
            @Param("paymentMethod") PaymentMethod paymentMethod,
            @Param("status") PaymentStatus status,
            @Param("active") Boolean active,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("search") String search,
            Pageable pageable);

    @Query("SELECT p.paymentMethod, COALESCE(SUM(p.amount), 0) FROM Payment p " +
           "WHERE p.referenceType = 'SALE' AND p.status <> 'REFUNDED' AND p.active = true " +
           "AND (:startDate IS NULL OR p.paymentDate >= :startDate) " +
           "AND (:endDate IS NULL OR p.paymentDate <= :endDate) " +
           "GROUP BY p.paymentMethod")
    List<Object[]> aggregateSalesPaymentMethods(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);
}
