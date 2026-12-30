package com.business.stock.repository;

import com.business.stock.common.enums.StockMovementType;
import com.business.stock.entity.StockMovement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.Optional;

@Repository
public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {

    @Modifying
    @Query("DELETE FROM StockMovement sm WHERE sm.referenceType = 'SALE' AND sm.referenceId IN :saleIds")
    void deleteMovementsForSaleIds(@Param("saleIds") Collection<Long> saleIds);

    @Modifying
    @Query("DELETE FROM StockMovement sm WHERE sm.referenceType = 'SALES_RETURN' AND sm.referenceId IN :returnIds")
    void deleteMovementsForReturnIds(@Param("returnIds") Collection<Long> returnIds);

    @Modifying
    @Query("DELETE FROM StockMovement sm WHERE sm.referenceType = 'PURCHASE' AND sm.referenceId IN :purchaseIds")
    void deleteMovementsForPurchaseIds(@Param("purchaseIds") Collection<Long> purchaseIds);

    @Modifying
    @Query("DELETE FROM StockMovement sm WHERE sm.referenceType = 'PURCHASE_RETURN' AND sm.referenceId IN :returnIds")
    void deleteMovementsForPurchaseReturnIds(@Param("returnIds") Collection<Long> returnIds);

    Page<StockMovement> findByProductId(Long productId, Pageable pageable);

    Page<StockMovement> findByMovementType(StockMovementType movementType, Pageable pageable);

    @Query("SELECT sm FROM StockMovement sm WHERE sm.product.id = :productId ORDER BY sm.id DESC LIMIT 1")
    Optional<StockMovement> findLatestMovementByProductId(@Param("productId") Long productId);

    @Query("SELECT COALESCE(SUM(sm.quantity), 0) FROM StockMovement sm WHERE sm.product.id = :productId")
    BigDecimal calculateCurrentStockByProductId(@Param("productId") Long productId);

    @Query("SELECT sm.product.id, COALESCE(SUM(sm.quantity), 0) FROM StockMovement sm WHERE sm.product.id IN :productIds GROUP BY sm.product.id")
    java.util.List<Object[]> calculateCurrentStockForProductIds(@Param("productIds") java.util.Collection<Long> productIds);

    @Query("SELECT sm FROM StockMovement sm WHERE " +
           "(:productId IS NULL OR sm.product.id = :productId) AND " +
           "(:movementType IS NULL OR sm.movementType = :movementType) AND " +
           "(:referenceType IS NULL OR LOWER(sm.referenceType) = LOWER(:referenceType)) AND " +
           "(:startDate IS NULL OR sm.createdAt >= :startDate) AND " +
           "(:endDate IS NULL OR sm.createdAt <= :endDate) AND " +
           "(:search IS NULL OR " +
           " LOWER(sm.product.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(sm.product.sku) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(sm.remarks) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(sm.createdBy) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<StockMovement> searchMovements(
            @Param("productId") Long productId,
            @Param("movementType") StockMovementType movementType,
            @Param("referenceType") String referenceType,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            @Param("search") String search,
            Pageable pageable);
}
