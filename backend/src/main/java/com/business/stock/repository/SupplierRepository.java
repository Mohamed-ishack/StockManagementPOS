package com.business.stock.repository;

import com.business.stock.entity.Supplier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.Optional;

@Repository
public interface SupplierRepository extends JpaRepository<Supplier, Long> {

    Optional<Supplier> findByPhone(String phone);

    Optional<Supplier> findByGstNumber(String gstNumber);

    boolean existsByPhone(String phone);

    boolean existsByGstNumber(String gstNumber);

    @Query("SELECT s FROM Supplier s WHERE " +
           "(:search IS NULL OR " +
           " LOWER(s.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(s.companyName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(s.phone) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(s.gstNumber) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "(:active IS NULL OR s.active = :active)")
    Page<Supplier> searchSuppliers(@Param("search") String search, @Param("active") Boolean active, Pageable pageable);

    @Query("SELECT COUNT(p) FROM Purchase p WHERE p.supplier.id = :supplierId")
    long countPurchasesBySupplierId(@Param("supplierId") Long supplierId);

    @Query("SELECT COALESCE(SUM(p.grandTotal), 0) FROM Purchase p WHERE p.supplier.id = :supplierId AND p.status != 'CANCELLED'")
    BigDecimal calculateTotalPurchases(@Param("supplierId") Long supplierId);

    @Query("SELECT COALESCE(SUM(pay.amount), 0) FROM Payment pay WHERE " +
           "((pay.referenceType = 'PURCHASE' AND pay.referenceId IN (SELECT p.id FROM Purchase p WHERE p.supplier.id = :supplierId)) OR " +
           " (pay.referenceType = 'SUPPLIER_BALANCE' AND pay.referenceId = :supplierId)) AND " +
           "pay.status <> com.business.stock.common.enums.PaymentStatus.REFUNDED AND pay.active = true")
    BigDecimal calculateTotalPayments(@Param("supplierId") Long supplierId);

    @Query("SELECT COALESCE(SUM(pr.totalAmount), 0) FROM PurchaseReturn pr WHERE pr.supplier.id = :supplierId AND pr.status = 'COMPLETED'")
    BigDecimal calculateTotalReturns(@Param("supplierId") Long supplierId);

    @Query("SELECT COUNT(pr) FROM PurchaseReturn pr WHERE pr.supplier.id = :supplierId")
    long countReturnsBySupplierId(@Param("supplierId") Long supplierId);

    @Query("SELECT COUNT(pay) FROM Payment pay WHERE " +
           "((pay.referenceType = 'PURCHASE' AND pay.referenceId IN (SELECT p.id FROM Purchase p WHERE p.supplier.id = :supplierId)) OR " +
           " (pay.referenceType = 'SUPPLIER_BALANCE' AND pay.referenceId = :supplierId))")
    long countPaymentsBySupplierId(@Param("supplierId") Long supplierId);

    @Query("SELECT COALESCE(SUM(s.currentBalance), 0) FROM Supplier s WHERE s.active = true")
    BigDecimal calculateTotalOutstanding();

    @Query("SELECT s FROM Supplier s WHERE " +
           "(:supplierId IS NULL OR s.id = :supplierId) AND " +
           "s.active = true " +
           "ORDER BY s.currentBalance DESC, s.name ASC")
    Page<Supplier> searchSupplierOutstanding(
            @Param("supplierId") Long supplierId,
            Pageable pageable);

    @Query("SELECT s FROM Supplier s WHERE " +
           "(:supplierId IS NULL OR s.id = :supplierId) AND " +
           "s.active = true " +
           "ORDER BY s.currentBalance DESC, s.name ASC")
    java.util.List<Supplier> findAllSupplierOutstanding(
            @Param("supplierId") Long supplierId);
}
