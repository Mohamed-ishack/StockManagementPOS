package com.business.stock.repository;

import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.entity.Expense;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    @Query("SELECT e FROM Expense e WHERE " +
           "(:categoryId IS NULL OR e.category.id = :categoryId) AND " +
           "(:paymentMethod IS NULL OR e.paymentMethod = :paymentMethod) AND " +
           "(:active IS NULL OR e.active = :active) AND " +
           "(:startDate IS NULL OR e.expenseDate >= :startDate) AND " +
           "(:endDate IS NULL OR e.expenseDate <= :endDate) AND " +
           "(:search IS NULL OR " +
           " LOWER(e.description) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(e.referenceNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(e.category.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(e.createdBy) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Expense> searchExpenses(
            @Param("categoryId") Long categoryId,
            @Param("paymentMethod") PaymentMethod paymentMethod,
            @Param("active") Boolean active,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("search") String search,
            Pageable pageable);

    @Query("SELECT COALESCE(SUM(e.amount), 0) FROM Expense e WHERE e.active = true AND " +
           "(:startDate IS NULL OR e.expenseDate >= :startDate) AND " +
           "(:endDate IS NULL OR e.expenseDate <= :endDate)")
    BigDecimal calculateTotalExpenses(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    @Query("SELECT e.category.name, COALESCE(SUM(e.amount), 0), COUNT(e.id) " +
           "FROM Expense e WHERE e.active = true AND " +
           "(:startDate IS NULL OR e.expenseDate >= :startDate) AND " +
           "(:endDate IS NULL OR e.expenseDate <= :endDate) " +
           "GROUP BY e.category.name " +
           "ORDER BY SUM(e.amount) DESC")
    List<Object[]> aggregateExpensesByCategory(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    @Query("SELECT e.expenseDate, COALESCE(SUM(e.amount), 0), COUNT(e.id) " +
           "FROM Expense e WHERE e.active = true AND " +
           "(:startDate IS NULL OR e.expenseDate >= :startDate) AND " +
           "(:endDate IS NULL OR e.expenseDate <= :endDate) " +
           "GROUP BY e.expenseDate " +
           "ORDER BY e.expenseDate ASC")
    List<Object[]> aggregateExpensesByDate(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    @Query("SELECT e FROM Expense e WHERE " +
           "(:categoryId IS NULL OR e.category.id = :categoryId) AND " +
           "(:paymentMethod IS NULL OR e.paymentMethod = :paymentMethod) AND " +
           "(:active IS NULL OR e.active = :active) AND " +
           "(:startDate IS NULL OR e.expenseDate >= :startDate) AND " +
           "(:endDate IS NULL OR e.expenseDate <= :endDate) " +
           "ORDER BY e.expenseDate DESC, e.id DESC")
    List<Expense> findAllExpenses(
            @Param("categoryId") Long categoryId,
            @Param("paymentMethod") PaymentMethod paymentMethod,
            @Param("active") Boolean active,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);
}
