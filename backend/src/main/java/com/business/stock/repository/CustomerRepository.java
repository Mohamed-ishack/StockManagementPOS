package com.business.stock.repository;

import com.business.stock.entity.Customer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.Optional;

@Repository
public interface CustomerRepository extends JpaRepository<Customer, Long> {

    Optional<Customer> findByPhone(String phone);

    Optional<Customer> findByGstNumber(String gstNumber);

    boolean existsByPhone(String phone);

    boolean existsByGstNumber(String gstNumber);

    @Query("SELECT c FROM Customer c WHERE " +
           "(:search IS NULL OR " +
           " LOWER(c.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(c.phone) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(c.gstNumber) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "(:active IS NULL OR c.active = :active)")
    Page<Customer> searchCustomers(@Param("search") String search, @Param("active") Boolean active, Pageable pageable);

    @Query("SELECT COUNT(s) FROM Sale s WHERE s.customer.id = :customerId")
    long countSalesByCustomerId(@Param("customerId") Long customerId);

    @Query("SELECT COALESCE(SUM(s.grandTotal), 0) FROM Sale s WHERE s.customer.id = :customerId AND s.status != 'VOID'")
    BigDecimal calculateTotalSales(@Param("customerId") Long customerId);

    @Query("SELECT COALESCE(SUM(pay.amount), 0) FROM Payment pay WHERE " +
           "((pay.referenceType = 'SALE' AND pay.referenceId IN (SELECT s.id FROM Sale s WHERE s.customer.id = :customerId)) OR " +
           " (pay.referenceType = 'CUSTOMER_BALANCE' AND pay.referenceId = :customerId)) AND " +
           "pay.status <> com.business.stock.common.enums.PaymentStatus.REFUNDED AND pay.active = true")
    BigDecimal calculateTotalPayments(@Param("customerId") Long customerId);

    @Query("SELECT COALESCE(SUM(sr.totalAmount), 0) FROM SalesReturn sr WHERE sr.customer.id = :customerId AND sr.status = 'COMPLETED'")
    BigDecimal calculateTotalReturns(@Param("customerId") Long customerId);

    @Query("SELECT COUNT(sr) FROM SalesReturn sr WHERE sr.customer.id = :customerId")
    long countReturnsByCustomerId(@Param("customerId") Long customerId);

    @Query("SELECT COUNT(pay) FROM Payment pay WHERE " +
           "((pay.referenceType = 'SALE' AND pay.referenceId IN (SELECT s.id FROM Sale s WHERE s.customer.id = :customerId)) OR " +
           " (pay.referenceType = 'CUSTOMER_BALANCE' AND pay.referenceId = :customerId))")
    long countPaymentsByCustomerId(@Param("customerId") Long customerId);

    @Query("SELECT COALESCE(SUM(c.currentBalance), 0) FROM Customer c WHERE c.active = true")
    BigDecimal calculateTotalOutstanding();

    @Query("SELECT c FROM Customer c WHERE " +
           "(:customerId IS NULL OR c.id = :customerId) AND " +
           "c.active = true " +
           "ORDER BY c.currentBalance DESC, c.name ASC")
    Page<Customer> searchCustomerOutstanding(
            @Param("customerId") Long customerId,
            Pageable pageable);

    @Query("SELECT c FROM Customer c WHERE " +
           "(:customerId IS NULL OR c.id = :customerId) AND " +
           "c.active = true " +
           "ORDER BY c.currentBalance DESC, c.name ASC")
    java.util.List<Customer> findAllCustomerOutstanding(
            @Param("customerId") Long customerId);
}
