package com.business.stock.repository;

import com.business.stock.common.enums.AttendanceStatus;
import com.business.stock.entity.EmployeeAttendance;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface EmployeeAttendanceRepository extends JpaRepository<EmployeeAttendance, Long> {

    Optional<EmployeeAttendance> findByEmployeeIdAndAttendanceDate(Long employeeId, LocalDate attendanceDate);

    boolean existsByEmployeeId(Long employeeId);

    List<EmployeeAttendance> findAllByAttendanceDate(LocalDate attendanceDate);

    List<EmployeeAttendance> findAllByEmployeeIdAndAttendanceDateBetweenOrderByAttendanceDateDesc(
            Long employeeId, LocalDate startDate, LocalDate endDate);

    @Query("SELECT a FROM EmployeeAttendance a JOIN FETCH a.employee e WHERE " +
           "(:employeeId IS NULL OR e.id = :employeeId) AND " +
           "(:department IS NULL OR LOWER(e.department) = LOWER(:department)) AND " +
           "(:status IS NULL OR a.status = :status) AND " +
           "(:startDate IS NULL OR a.attendanceDate >= :startDate) AND " +
           "(:endDate IS NULL OR a.attendanceDate <= :endDate) AND " +
           "(:search IS NULL OR " +
           " LOWER(e.employeeCode) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(e.firstName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(e.lastName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(CONCAT(e.firstName, ' ', e.lastName)) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           " LOWER(a.notes) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<EmployeeAttendance> searchAttendance(
            @Param("employeeId") Long employeeId,
            @Param("department") String department,
            @Param("status") AttendanceStatus status,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("search") String search,
            Pageable pageable);

    @Query("SELECT a FROM EmployeeAttendance a JOIN FETCH a.employee e WHERE " +
           "a.attendanceDate >= :startDate AND a.attendanceDate <= :endDate AND " +
           "(:employeeId IS NULL OR e.id = :employeeId) AND " +
           "(:department IS NULL OR LOWER(e.department) = LOWER(:department)) " +
           "ORDER BY e.firstName ASC, e.lastName ASC, a.attendanceDate ASC")
    List<EmployeeAttendance> findForSummary(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("employeeId") Long employeeId,
            @Param("department") String department);
}
