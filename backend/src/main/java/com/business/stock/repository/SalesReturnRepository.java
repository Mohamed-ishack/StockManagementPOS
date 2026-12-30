package com.business.stock.repository;

import com.business.stock.common.enums.ReturnStatus;
import com.business.stock.entity.SalesReturn;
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
public interface SalesReturnRepository extends JpaRepository<SalesReturn, Long> {

    Optional<SalesReturn> findByReturnNumber(String returnNumber);

    boolean existsByReturnNumber(String returnNumber);

    Page<SalesReturn> findBySaleId(Long saleId, Pageable pageable);

    Page<SalesReturn> findByCustomerId(Long customerId, Pageable pageable);

    List<SalesReturn> findByCustomerId(Long customerId);

    List<SalesReturn> findBySaleIdIn(java.util.Collection<Long> saleIds);

    List<SalesReturn> findBySaleIdAndStatus(Long saleId, ReturnStatus status);

    @Query("SELECT COALESCE(SUM(sri.quantity), 0) FROM SalesReturnItem sri " +
           "WHERE sri.salesReturn.sale.id = :saleId AND sri.product.id = :productId AND sri.salesReturn.status <> 'REJECTED'")
    BigDecimal calculateReturnedQuantityForProduct(@Param("saleId") Long saleId, @Param("productId") Long productId);

    @Query("SELECT sr FROM SalesReturn sr WHERE " +
           "(:search IS NULL OR " +
           " LOWER(sr.returnNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(sr.sale.invoiceNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(sr.customer.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(sr.reason) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "(:saleId IS NULL OR sr.sale.id = :saleId) AND " +
           "(:customerId IS NULL OR sr.customer.id = :customerId) AND " +
           "(:status IS NULL OR sr.status = :status) AND " +
           "(:startDate IS NULL OR sr.returnDate >= :startDate) AND " +
           "(:endDate IS NULL OR sr.returnDate <= :endDate)")
    Page<SalesReturn> searchSalesReturns(
            @Param("search") String search,
            @Param("saleId") Long saleId,
            @Param("customerId") Long customerId,
            @Param("status") ReturnStatus status,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            Pageable pageable);
}
