package com.business.stock.repository;

import com.business.stock.common.enums.ReturnStatus;
import com.business.stock.entity.PurchaseReturn;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface PurchaseReturnRepository extends JpaRepository<PurchaseReturn, Long> {

    Optional<PurchaseReturn> findByReturnNumber(String returnNumber);

    boolean existsByReturnNumber(String returnNumber);

    Page<PurchaseReturn> findByPurchaseId(Long purchaseId, Pageable pageable);

    Page<PurchaseReturn> findBySupplierId(Long supplierId, Pageable pageable);

    List<PurchaseReturn> findBySupplierId(Long supplierId);

    List<PurchaseReturn> findByPurchaseIdIn(java.util.Collection<Long> purchaseIds);

    List<PurchaseReturn> findByPurchaseIdAndStatus(Long purchaseId, ReturnStatus status);

    @Query("SELECT COALESCE(SUM(pri.quantity), 0) FROM PurchaseReturnItem pri " +
           "WHERE pri.purchaseReturn.purchase.id = :purchaseId AND pri.product.id = :productId AND pri.purchaseReturn.status <> 'REJECTED'")
    BigDecimal calculateReturnedQuantityForProduct(@Param("purchaseId") Long purchaseId, @Param("productId") Long productId);

    @Query("SELECT pr FROM PurchaseReturn pr WHERE " +
           "(:search IS NULL OR " +
           " LOWER(pr.returnNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(pr.purchase.invoiceNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(pr.supplier.name) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "(:purchaseId IS NULL OR pr.purchase.id = :purchaseId) AND " +
           "(:supplierId IS NULL OR pr.supplier.id = :supplierId) AND " +
           "(:status IS NULL OR pr.status = :status) AND " +
           "(:startDate IS NULL OR pr.returnDate >= :startDate) AND " +
           "(:endDate IS NULL OR pr.returnDate <= :endDate)")
    Page<PurchaseReturn> searchPurchaseReturns(
            @Param("search") String search,
            @Param("purchaseId") Long purchaseId,
            @Param("supplierId") Long supplierId,
            @Param("status") ReturnStatus status,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            Pageable pageable);
}
