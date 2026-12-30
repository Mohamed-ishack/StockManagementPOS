package com.business.stock.repository;

import com.business.stock.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    Optional<Product> findBySku(String sku);

    Optional<Product> findByBarcode(String barcode);

    boolean existsBySku(String sku);

    boolean existsByBarcode(String barcode);

    Page<Product> findByActiveTrue(Pageable pageable);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdWithPessimisticLock(@Param("id") Long id);

    long countByActiveTrue();

    @Query("SELECT CASE WHEN " +
           "(EXISTS (SELECT 1 FROM PurchaseItem pi WHERE pi.product.id = :productId) OR " +
           " EXISTS (SELECT 1 FROM SaleItem si WHERE si.product.id = :productId) OR " +
           " EXISTS (SELECT 1 FROM SalesReturnItem sri WHERE sri.product.id = :productId) OR " +
           " EXISTS (SELECT 1 FROM PurchaseReturnItem pri WHERE pri.product.id = :productId) OR " +
           " EXISTS (SELECT 1 FROM StockMovement sm WHERE sm.product.id = :productId)) " +
           "THEN true ELSE false END")
    boolean hasTransactionHistory(@Param("productId") Long productId);

    @Query("SELECT COUNT(si) FROM SaleItem si WHERE si.product.id = :productId")
    long countSaleItemsByProductId(@Param("productId") Long productId);

    @Query("SELECT COUNT(pi) FROM PurchaseItem pi WHERE pi.product.id = :productId")
    long countPurchaseItemsByProductId(@Param("productId") Long productId);

    @Query("SELECT COUNT(sri) FROM SalesReturnItem sri WHERE sri.product.id = :productId")
    long countSalesReturnItemsByProductId(@Param("productId") Long productId);

    @Query("SELECT COUNT(pri) FROM PurchaseReturnItem pri WHERE pri.product.id = :productId")
    long countPurchaseReturnItemsByProductId(@Param("productId") Long productId);

    @Query("SELECT COUNT(sm) FROM StockMovement sm WHERE sm.product.id = :productId")
    long countStockMovementsByProductId(@Param("productId") Long productId);

    @Modifying
    @Query("DELETE FROM SalesReturnItem sri WHERE sri.product.id = :productId")
    void deleteSalesReturnItemsByProductId(@Param("productId") Long productId);

    @Modifying
    @Query("DELETE FROM PurchaseReturnItem pri WHERE pri.product.id = :productId")
    void deletePurchaseReturnItemsByProductId(@Param("productId") Long productId);

    @Modifying
    @Query("DELETE FROM SaleItem si WHERE si.product.id = :productId")
    void deleteSaleItemsByProductId(@Param("productId") Long productId);

    @Modifying
    @Query("DELETE FROM PurchaseItem pi WHERE pi.product.id = :productId")
    void deletePurchaseItemsByProductId(@Param("productId") Long productId);

    @Modifying
    @Query("DELETE FROM StockMovement sm WHERE sm.product.id = :productId")
    void deleteStockMovementsByProductId(@Param("productId") Long productId);

    @Query("SELECT p.id, p.purchasePrice, p.minimumStock, COALESCE(SUM(sm.quantity), 0) " +
           "FROM Product p " +
           "LEFT JOIN StockMovement sm ON sm.product.id = p.id " +
           "WHERE p.active = true " +
           "GROUP BY p.id, p.purchasePrice, p.minimumStock")
    java.util.List<Object[]> getProductStockValuationData();

    @Query("SELECT p FROM Product p WHERE " +
           "(:productId IS NULL OR p.id = :productId) AND " +
           "(:categoryId IS NULL OR p.category.id = :categoryId) AND " +
           "(:brandId IS NULL OR p.brand.id = :brandId) AND " +
           "(:search IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(p.sku) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(p.barcode) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "p.active = true " +
           "ORDER BY p.name ASC")
    Page<Product> searchStockReport(
            @Param("productId") Long productId,
            @Param("categoryId") Long categoryId,
            @Param("brandId") Long brandId,
            @Param("search") String search,
            Pageable pageable);

    @Query("SELECT p FROM Product p WHERE " +
           "(:productId IS NULL OR p.id = :productId) AND " +
           "(:categoryId IS NULL OR p.category.id = :categoryId) AND " +
           "(:brandId IS NULL OR p.brand.id = :brandId) AND " +
           "(:search IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(p.sku) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(p.barcode) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "p.active = true " +
           "ORDER BY p.name ASC")
    java.util.List<Product> findAllStockReport(
            @Param("productId") Long productId,
            @Param("categoryId") Long categoryId,
            @Param("brandId") Long brandId,
            @Param("search") String search);
}
