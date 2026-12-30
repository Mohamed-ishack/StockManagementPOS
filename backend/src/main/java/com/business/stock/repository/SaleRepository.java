package com.business.stock.repository;

import com.business.stock.common.enums.PaymentStatus;
import com.business.stock.common.enums.SaleStatus;
import com.business.stock.entity.Sale;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Optional;

@Repository
public interface SaleRepository extends JpaRepository<Sale, Long> {

    Optional<Sale> findByInvoiceNumber(String invoiceNumber);

    boolean existsByInvoiceNumber(String invoiceNumber);

    Page<Sale> findByCustomerId(Long customerId, Pageable pageable);

    java.util.List<Sale> findByCustomerId(Long customerId);

    @Query("SELECT s FROM Sale s WHERE " +
           "(:search IS NULL OR " +
           " LOWER(s.invoiceNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(s.customer.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(s.customer.phone) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "(:customerId IS NULL OR s.customer.id = :customerId) AND " +
           "(:status IS NULL OR s.status = :status) AND " +
           "(:paymentStatus IS NULL OR s.paymentStatus = :paymentStatus) AND " +
           "(:startDate IS NULL OR s.saleDate >= :startDate) AND " +
           "(:endDate IS NULL OR s.saleDate <= :endDate)")
    Page<Sale> searchSales(
            @Param("search") String search,
            @Param("customerId") Long customerId,
            @Param("status") SaleStatus status,
            @Param("paymentStatus") PaymentStatus paymentStatus,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            Pageable pageable);

    @Query("SELECT COALESCE(SUM(s.grandTotal), 0) FROM Sale s WHERE s.saleDate = :date AND s.status != 'VOID'")
    java.math.BigDecimal calculateTotalSalesByDate(@Param("date") LocalDate date);

    @Query("SELECT s.saleDate, COALESCE(SUM(s.grandTotal), 0), COUNT(s.id) " +
           "FROM Sale s " +
           "WHERE s.saleDate >= :startDate AND s.saleDate <= :endDate AND s.status != 'VOID' " +
           "GROUP BY s.saleDate " +
           "ORDER BY s.saleDate ASC")
    java.util.List<Object[]> aggregateSalesByDateRange(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    @Query("SELECT si.product.id, si.product.name, si.product.sku, " +
           "COALESCE(SUM(si.quantity), 0), COALESCE(SUM(si.total), 0) " +
           "FROM SaleItem si " +
           "JOIN si.sale s " +
           "WHERE s.status != 'VOID' " +
           "GROUP BY si.product.id, si.product.name, si.product.sku " +
           "ORDER BY SUM(si.quantity) DESC")
    java.util.List<Object[]> findTopSellingProducts(org.springframework.data.domain.Pageable pageable);

    @Query("SELECT COALESCE(c.name, 'Uncategorized'), COALESCE(SUM(si.total), 0), COALESCE(SUM(si.quantity), 0) " +
           "FROM SaleItem si " +
           "JOIN si.sale s " +
           "JOIN si.product p " +
           "LEFT JOIN p.category c " +
           "WHERE s.status != 'VOID' " +
           "GROUP BY c.name " +
           "ORDER BY SUM(si.total) DESC")
    java.util.List<Object[]> aggregateSalesByCategory();

    @Query("SELECT COALESCE(SUM(si.quantity * si.product.purchasePrice), 0) " +
           "FROM SaleItem si " +
           "JOIN si.sale s " +
           "WHERE s.saleDate = :date AND s.status != 'VOID'")
    java.math.BigDecimal calculateCostOfGoodsSoldByDate(@Param("date") LocalDate date);

    @Query("SELECT s.saleDate, COALESCE(SUM(si.quantity * si.product.purchasePrice), 0) " +
           "FROM SaleItem si " +
           "JOIN si.sale s " +
           "WHERE s.saleDate >= :startDate AND s.saleDate <= :endDate AND s.status != 'VOID' " +
           "GROUP BY s.saleDate " +
           "ORDER BY s.saleDate ASC")
    java.util.List<Object[]> aggregateCogsByDateRange(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    @Query("SELECT COALESCE(SUM(s.grandTotal), 0), COUNT(s.id), COALESCE(SUM(s.discount), 0), COALESCE(SUM(s.taxAmount), 0) " +
           "FROM Sale s WHERE s.status != 'VOID' " +
           "AND (:startDate IS NULL OR s.saleDate >= :startDate) " +
           "AND (:endDate IS NULL OR s.saleDate <= :endDate)")
    java.util.List<Object[]> calculateSalesSummaryTotals(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);
}
