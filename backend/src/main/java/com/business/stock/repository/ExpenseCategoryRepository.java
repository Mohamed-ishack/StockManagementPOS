package com.business.stock.repository;

import com.business.stock.entity.ExpenseCategory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ExpenseCategoryRepository extends JpaRepository<ExpenseCategory, Long> {

    Optional<ExpenseCategory> findByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCase(String name);

    Page<ExpenseCategory> findByActiveTrue(Pageable pageable);

    List<ExpenseCategory> findAllByActiveTrueOrderByNameAsc();

    @Query("SELECT CASE WHEN EXISTS (SELECT 1 FROM Expense e WHERE e.category.id = :categoryId) THEN true ELSE false END")
    boolean hasExpenses(@Param("categoryId") Long categoryId);
}
