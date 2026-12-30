package com.business.stock.repository;

import com.business.stock.entity.Employee;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByUserId(Long userId);

    Optional<Employee> findByEmployeeCodeIgnoreCase(String employeeCode);

    Optional<Employee> findByUserId(Long userId);

    Optional<Employee> findByUserUsernameIgnoreCase(String username);

    List<Employee> findAllByActiveTrueOrderByFirstNameAscLastNameAsc();

    long countByActiveTrue();

    @Query("SELECT COUNT(e) FROM Employee e WHERE e.user.id = :userId AND (:excludeId IS NULL OR e.id <> :excludeId)")
    long countByUserIdExcluding(@Param("userId") Long userId, @Param("excludeId") Long excludeId);

    @Query("SELECT DISTINCT e.department FROM Employee e WHERE e.department IS NOT NULL AND TRIM(e.department) <> '' ORDER BY e.department ASC")
    List<String> findDistinctDepartments();

    @Query("SELECT e FROM Employee e LEFT JOIN FETCH e.user u WHERE " +
           "(:department IS NULL OR LOWER(e.department) = LOWER(:department)) AND " +
           "(:active IS NULL OR e.active = :active) AND " +
           "(:search IS NULL OR " +
           " LOWER(e.employeeCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(e.firstName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(e.lastName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(CONCAT(e.firstName, ' ', e.lastName)) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(e.phone) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(e.email) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(e.designation) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Employee> searchEmployees(
            @Param("department") String department,
            @Param("active") Boolean active,
            @Param("search") String search,
            Pageable pageable);

    @Query("SELECT e FROM Employee e WHERE e.active = true AND " +
           "(:department IS NULL OR LOWER(e.department) = LOWER(:department)) AND " +
           "(:search IS NULL OR " +
           " LOWER(e.employeeCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(e.firstName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(e.lastName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(CONCAT(e.firstName, ' ', e.lastName)) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(e.designation) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY e.firstName ASC, e.lastName ASC")
    List<Employee> findActiveForRoster(
            @Param("department") String department,
            @Param("search") String search);
}
