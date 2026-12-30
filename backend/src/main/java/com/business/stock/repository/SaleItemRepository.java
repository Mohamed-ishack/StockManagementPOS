package com.business.stock.repository;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.entity.SaleItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface SaleItemRepository extends JpaRepository<SaleItem, Long> {

    @Query("SELECT si FROM SaleItem si JOIN si.sale s " +
           "WHERE (:startDate IS NULL OR s.saleDate >= :startDate) " +
           "  AND (:endDate IS NULL OR s.saleDate <= :endDate) " +
           "  AND (:productId IS NULL OR si.product.id = :productId) " +
           "  AND (:categoryId IS NULL OR si.product.category.id = :categoryId) " +
           "  AND (:customerId IS NULL OR s.customer.id = :customerId) " +
           "  AND (:paymentMethod IS NULL OR EXISTS (" +
           "       SELECT p FROM Payment p WHERE p.referenceType = 'SALE' AND p.referenceId = s.id AND p.paymentMethod = :paymentMethod" +
           "  )) " +
           "  AND s.status != 'VOID' " +
           "ORDER BY s.saleDate DESC, s.id DESC")
    Page<SaleItem> searchSalesReport(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("productId") Long productId,
            @Param("categoryId") Long categoryId,
            @Param("customerId") Long customerId,
            @Param("paymentMethod") PaymentMethod paymentMethod,
            Pageable pageable);

    @Query("SELECT si FROM SaleItem si JOIN si.sale s " +
           "WHERE (:startDate IS NULL OR s.saleDate >= :startDate) " +
           "  AND (:endDate IS NULL OR s.saleDate <= :endDate) " +
           "  AND (:productId IS NULL OR si.product.id = :productId) " +
           "  AND (:categoryId IS NULL OR si.product.category.id = :categoryId) " +
           "  AND (:customerId IS NULL OR s.customer.id = :customerId) " +
           "  AND (:paymentMethod IS NULL OR EXISTS (" +
           "       SELECT p FROM Payment p WHERE p.referenceType = 'SALE' AND p.referenceId = s.id AND p.paymentMethod = :paymentMethod" +
           "  )) " +
           "  AND s.status != 'VOID' " +
           "ORDER BY s.saleDate DESC, s.id DESC")
    List<SaleItem> findAllSalesReport(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("productId") Long productId,
            @Param("categoryId") Long categoryId,
            @Param("customerId") Long customerId,
            @Param("paymentMethod") PaymentMethod paymentMethod);
}
