package com.business.stock.repository;

import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.common.enums.PurchaseStatus;
import com.business.stock.entity.Purchase;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Optional;

@Repository
public interface PurchaseRepository extends JpaRepository<Purchase, Long> {

    Optional<Purchase> findByInvoiceNumber(String invoiceNumber);

    boolean existsByInvoiceNumber(String invoiceNumber);

    Page<Purchase> findBySupplierId(Long supplierId, Pageable pageable);

    java.util.List<Purchase> findBySupplierId(Long supplierId);

    @Query("SELECT p FROM Purchase p WHERE " +
           "(:search IS NULL OR " +
           " LOWER(p.invoiceNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(p.supplier.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(p.supplier.companyName) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "(:supplierId IS NULL OR p.supplier.id = :supplierId) AND " +
           "(:status IS NULL OR p.status = :status) AND " +
           "(:paymentStatus IS NULL OR p.paymentStatus = :paymentStatus) AND " +
           "(:startDate IS NULL OR p.purchaseDate >= :startDate) AND " +
           "(:endDate IS NULL OR p.purchaseDate <= :endDate)")
    Page<Purchase> searchPurchases(
            @Param("search") String search,
            @Param("supplierId") Long supplierId,
            @Param("status") PurchaseStatus status,
            @Param("paymentStatus") PaymentStatus paymentStatus,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            Pageable pageable);

    @Query("SELECT COALESCE(SUM(p.grandTotal), 0) FROM Purchase p WHERE p.purchaseDate = :date AND p.status != 'CANCELLED'")
    java.math.BigDecimal calculateTotalPurchasesByDate(@Param("date") LocalDate date);

    @Query("SELECT p.purchaseDate, COALESCE(SUM(p.grandTotal), 0), COUNT(p.id) " +
           "FROM Purchase p " +
           "WHERE p.purchaseDate >= :startDate AND p.purchaseDate <= :endDate AND p.status != 'CANCELLED' " +
           "GROUP BY p.purchaseDate " +
           "ORDER BY p.purchaseDate ASC")
    java.util.List<Object[]> aggregatePurchasesByDateRange(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(p.grandTotal), 0), COUNT(p.id) FROM Purchase p " +
           "WHERE p.status != 'CANCELLED' " +
           "AND (:startDate IS NULL OR p.purchaseDate >= :startDate) " +
           "AND (:endDate IS NULL OR p.purchaseDate <= :endDate)")
    java.util.List<Object[]> calculatePurchaseSummaryTotals(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);
}
