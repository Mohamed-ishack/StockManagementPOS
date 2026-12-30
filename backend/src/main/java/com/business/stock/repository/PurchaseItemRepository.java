package com.business.stock.repository;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.entity.PurchaseItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface PurchaseItemRepository extends JpaRepository<PurchaseItem, Long> {

    @Query("SELECT pi FROM PurchaseItem pi JOIN pi.purchase p " +
           "WHERE (:startDate IS NULL OR p.purchaseDate >= :startDate) " +
           "  AND (:endDate IS NULL OR p.purchaseDate <= :endDate) " +
           "  AND (:productId IS NULL OR pi.product.id = :productId) " +
           "  AND (:categoryId IS NULL OR pi.product.category.id = :categoryId) " +
           "  AND (:supplierId IS NULL OR p.supplier.id = :supplierId) " +
           "  AND (:paymentMethod IS NULL OR EXISTS (" +
           "       SELECT pay FROM Payment pay WHERE pay.referenceType = 'PURCHASE' AND pay.referenceId = p.id AND pay.paymentMethod = :paymentMethod" +
           "  )) " +
           "  AND p.status != 'CANCELLED' " +
           "ORDER BY p.purchaseDate DESC, p.id DESC")
    Page<PurchaseItem> searchPurchaseReport(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("productId") Long productId,
            @Param("categoryId") Long categoryId,
            @Param("supplierId") Long supplierId,
            @Param("paymentMethod") PaymentMethod paymentMethod,
            Pageable pageable);

    @Query("SELECT pi FROM PurchaseItem pi JOIN pi.purchase p " +
           "WHERE (:startDate IS NULL OR p.purchaseDate >= :startDate) " +
           "  AND (:endDate IS NULL OR p.purchaseDate <= :endDate) " +
           "  AND (:productId IS NULL OR pi.product.id = :productId) " +
           "  AND (:categoryId IS NULL OR pi.product.category.id = :categoryId) " +
           "  AND (:supplierId IS NULL OR p.supplier.id = :supplierId) " +
           "  AND (:paymentMethod IS NULL OR EXISTS (" +
           "       SELECT pay FROM Payment pay WHERE pay.referenceType = 'PURCHASE' AND pay.referenceId = p.id AND pay.paymentMethod = :paymentMethod" +
           "  )) " +
           "  AND p.status != 'CANCELLED' " +
           "ORDER BY p.purchaseDate DESC, p.id DESC")
    List<PurchaseItem> findAllPurchaseReport(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("productId") Long productId,
            @Param("categoryId") Long categoryId,
            @Param("supplierId") Long supplierId,
            @Param("paymentMethod") PaymentMethod paymentMethod);
}
