package com.business.stock.service;

import com.business.stock.common.enums.AttendanceStatus;
import com.business.stock.common.enums.AuditAction;
import com.business.stock.dto.AttendanceDto;
import com.business.stock.entity.Employee;
import com.business.stock.entity.EmployeeAttendance;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.repository.EmployeeAttendanceRepository;
import com.business.stock.repository.EmployeeRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
public class AttendanceService {

    private final EmployeeAttendanceRepository attendanceRepository;
    private final EmployeeRepository employeeRepository;
    private final EmployeeService employeeService;
    private final AuditLogService auditLogService;

    public AttendanceService(EmployeeAttendanceRepository attendanceRepository,
                             EmployeeRepository employeeRepository,
                             EmployeeService employeeService,
                             AuditLogService auditLogService) {
        this.attendanceRepository = attendanceRepository;
        this.employeeRepository = employeeRepository;
        this.employeeService = employeeService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public AttendanceDto.Response markAttendance(AttendanceDto.MarkRequest request) {
        Employee employee = getActiveEmployee(request.getEmployeeId());
        EmployeeAttendance saved = upsertAttendance(
                employee,
                request.getAttendanceDate(),
                request.getStatus(),
                request.getCheckInTime(),
                request.getCheckOutTime(),
                request.getNotes()
        );
        return mapToResponse(saved);
    }

    @Transactional
    public AttendanceDto.Response updateAttendance(Long id, AttendanceDto.MarkRequest request) {
        EmployeeAttendance existing = attendanceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("EmployeeAttendance", "id", id));

        Employee employee = getActiveEmployee(request.getEmployeeId());

        if (!existing.getEmployee().getId().equals(employee.getId())
                || !existing.getAttendanceDate().equals(request.getAttendanceDate())) {
            attendanceRepository.findByEmployeeIdAndAttendanceDate(employee.getId(), request.getAttendanceDate())
                    .ifPresent(conflict -> {
                        if (!conflict.getId().equals(id)) {
                            throw new BusinessRuleException(String.format(
                                    "Attendance already exists for %s on %s",
                                    employee.getFullName(), request.getAttendanceDate()));
                        }
                    });
        }

        validateAndApply(existing, employee, request.getAttendanceDate(), request.getStatus(),
                request.getCheckInTime(), request.getCheckOutTime(), request.getNotes());

        EmployeeAttendance saved = attendanceRepository.save(existing);
        auditLogService.log(AuditAction.ATTENDANCE, "EMPLOYEE_ATTENDANCE", saved.getId(), null,
                String.format("Updated %s on %s -> %s", employee.getEmployeeCode(), saved.getAttendanceDate(), saved.getStatus()));
        return mapToResponse(saved);
    }

    @Transactional
    public List<AttendanceDto.Response> bulkMarkAttendance(AttendanceDto.BulkMarkRequest request) {
        LocalDate date = request.getAttendanceDate();
        List<AttendanceDto.Response> results = new ArrayList<>();

        for (AttendanceDto.BulkEntry entry : request.getEntries()) {
            Employee employee = getActiveEmployee(entry.getEmployeeId());
            EmployeeAttendance saved = upsertAttendance(
                    employee,
                    date,
                    entry.getStatus(),
                    entry.getCheckInTime(),
                    entry.getCheckOutTime(),
                    entry.getNotes()
            );
            results.add(mapToResponse(saved));
        }

        log.info("Bulk marked {} attendance entries for date={}", results.size(), date);
        return results;
    }

    @Transactional
    public AttendanceDto.Response checkIn(AttendanceDto.CheckInRequest request) {
        Employee employee = getActiveEmployee(request.getEmployeeId());
        return performCheckIn(employee, request.getAttendanceDate(), request.getCheckInTime(), request.getNotes());
    }

    @Transactional
    public AttendanceDto.Response checkOut(AttendanceDto.CheckOutRequest request) {
        Employee employee = getActiveEmployee(request.getEmployeeId());
        return performCheckOut(employee, request.getAttendanceDate(), request.getCheckOutTime(), request.getNotes());
    }

    @Transactional
    public AttendanceDto.Response selfCheckIn(AttendanceDto.CheckInRequest request) {
        Employee employee = resolveCurrentUserEmployee();
        return performCheckIn(
                employee,
                LocalDate.now(),
                LocalTime.now().withSecond(0).withNano(0),
                request != null ? request.getNotes() : null
        );
    }

    @Transactional
    public AttendanceDto.Response selfCheckOut(AttendanceDto.CheckOutRequest request) {
        Employee employee = resolveCurrentUserEmployee();
        return performCheckOut(
                employee,
                LocalDate.now(),
                LocalTime.now().withSecond(0).withNano(0),
                request != null ? request.getNotes() : null
        );
    }

    @Transactional(readOnly = true)
    public AttendanceDto.MyAttendanceResponse getMyAttendance() {
        String username = getCurrentUsername();
        Optional<Employee> employeeOpt = employeeRepository.findByUserUsernameIgnoreCase(username);
        LocalDate today = LocalDate.now();

        if (employeeOpt.isEmpty()) {
            return AttendanceDto.MyAttendanceResponse.builder()
                    .linked(false)
                    .todayDate(today)
                    .recentRecords(List.of())
                    .hoursThisMonth(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP))
                    .build();
        }

        Employee employee = employeeOpt.get();
        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDate lookbackStart = today.minusDays(30);

        AttendanceDto.Response todayRecord = attendanceRepository
                .findByEmployeeIdAndAttendanceDate(employee.getId(), today)
                .map(this::mapToResponse)
                .orElse(null);

        List<EmployeeAttendance> monthRecords = attendanceRepository
                .findAllByEmployeeIdAndAttendanceDateBetweenOrderByAttendanceDateDesc(employee.getId(), monthStart, today);

        List<EmployeeAttendance> recent = attendanceRepository
                .findAllByEmployeeIdAndAttendanceDateBetweenOrderByAttendanceDateDesc(employee.getId(), lookbackStart, today);

        long present = 0, late = 0, absent = 0, halfDay = 0, onLeave = 0;
        BigDecimal hours = BigDecimal.ZERO;

        for (EmployeeAttendance r : monthRecords) {
            switch (r.getStatus()) {
                case PRESENT -> present++;
                case LATE -> late++;
                case ABSENT -> absent++;
                case HALF_DAY -> halfDay++;
                case ON_LEAVE -> onLeave++;
            }
            if (r.getWorkingHours() != null) {
                hours = hours.add(r.getWorkingHours());
            }
        }

        return AttendanceDto.MyAttendanceResponse.builder()
                .linked(true)
                .employee(employeeService.mapToResponse(employee))
                .todayDate(today)
                .todayRecord(todayRecord)
                .recentRecords(recent.stream().map(this::mapToResponse).toList())
                .presentThisMonth(present)
                .lateThisMonth(late)
                .absentThisMonth(absent)
                .halfDayThisMonth(halfDay)
                .onLeaveThisMonth(onLeave)
                .hoursThisMonth(hours.setScale(2, RoundingMode.HALF_UP))
                .build();
    }

    @Transactional(readOnly = true)
    public AttendanceDto.DailyRosterResponse getDailyRoster(LocalDate date, String department, String search) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        String deptFilter = normalizeOptional(department);
        String searchFilter = normalizeOptional(search);

        List<Employee> employees = employeeRepository.findActiveForRoster(deptFilter, searchFilter);
        Map<Long, EmployeeAttendance> attendanceByEmpId = attendanceRepository.findAllByAttendanceDate(targetDate).stream()
                .collect(Collectors.toMap(a -> a.getEmployee().getId(), Function.identity(), (a, b) -> b));

        List<AttendanceDto.DailyRosterItem> entries = new ArrayList<>();
        long marked = 0, present = 0, absent = 0, late = 0, halfDay = 0, onLeave = 0;

        for (Employee emp : employees) {
            EmployeeAttendance att = attendanceByEmpId.get(emp.getId());
            if (att != null) {
                marked++;
                switch (att.getStatus()) {
                    case PRESENT -> present++;
                    case ABSENT -> absent++;
                    case LATE -> late++;
                    case HALF_DAY -> halfDay++;
                    case ON_LEAVE -> onLeave++;
                }
            }

            entries.add(AttendanceDto.DailyRosterItem.builder()
                    .employeeId(emp.getId())
                    .employeeCode(emp.getEmployeeCode())
                    .employeeName(emp.getFullName())
                    .department(emp.getDepartment())
                    .designation(emp.getDesignation())
                    .attendanceId(att != null ? att.getId() : null)
                    .status(att != null ? att.getStatus() : null)
                    .checkInTime(att != null ? att.getCheckInTime() : null)
                    .checkOutTime(att != null ? att.getCheckOutTime() : null)
                    .workingHours(att != null ? att.getWorkingHours() : null)
                    .notes(att != null ? att.getNotes() : null)
                    .markedBy(att != null ? att.getMarkedBy() : null)
                    .build());
        }

        return AttendanceDto.DailyRosterResponse.builder()
                .date(targetDate)
                .totalEmployees(employees.size())
                .markedCount(marked)
                .unmarkedCount(employees.size() - marked)
                .presentCount(present)
                .absentCount(absent)
                .lateCount(late)
                .halfDayCount(halfDay)
                .onLeaveCount(onLeave)
                .entries(entries)
                .build();
    }

    @Transactional(readOnly = true)
    public Page<AttendanceDto.Response> searchAttendance(
            Long employeeId,
            String department,
            AttendanceStatus status,
            LocalDate startDate,
            LocalDate endDate,
            String search,
            Pageable pageable) {

        Page<EmployeeAttendance> page = attendanceRepository.searchAttendance(
                employeeId,
                normalizeOptional(department),
                status,
                startDate,
                endDate,
                normalizeOptional(search),
                pageable
        );
        return page.map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public AttendanceDto.Response getAttendanceById(Long id) {
        EmployeeAttendance record = attendanceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("EmployeeAttendance", "id", id));
        return mapToResponse(record);
    }

    @Transactional
    public void deleteAttendance(Long id) {
        EmployeeAttendance record = attendanceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("EmployeeAttendance", "id", id));
        String snapshot = String.format("Employee: %s, Date: %s, Status: %s",
                record.getEmployee().getEmployeeCode(), record.getAttendanceDate(), record.getStatus());
        attendanceRepository.delete(record);
        auditLogService.log(AuditAction.DELETE, "EMPLOYEE_ATTENDANCE", id, snapshot, "DELETED");
        log.info("Deleted attendance record id={}", id);
    }

    @Transactional(readOnly = true)
    public AttendanceDto.SummaryResponse getSummary(LocalDate startDate, LocalDate endDate, Long employeeId, String department) {
        LocalDate effectiveStart = startDate != null ? startDate : LocalDate.now().withDayOfMonth(1);
        LocalDate effectiveEnd = endDate != null ? endDate : LocalDate.now();
        if (effectiveEnd.isBefore(effectiveStart)) {
            throw new BusinessRuleException("End date cannot be before start date");
        }

        List<EmployeeAttendance> records = attendanceRepository.findForSummary(
                effectiveStart, effectiveEnd, employeeId, normalizeOptional(department));

        long totalActiveEmployees = employeeRepository.countByActiveTrue();
        long presentCount = 0, absentCount = 0, lateCount = 0, halfDayCount = 0, onLeaveCount = 0;
        BigDecimal totalHours = BigDecimal.ZERO;

        Map<Long, List<EmployeeAttendance>> grouped = new LinkedHashMap<>();
        for (EmployeeAttendance r : records) {
            grouped.computeIfAbsent(r.getEmployee().getId(), k -> new ArrayList<>()).add(r);
            switch (r.getStatus()) {
                case PRESENT -> presentCount++;
                case ABSENT -> absentCount++;
                case LATE -> lateCount++;
                case HALF_DAY -> halfDayCount++;
                case ON_LEAVE -> onLeaveCount++;
            }
            if (r.getWorkingHours() != null) {
                totalHours = totalHours.add(r.getWorkingHours());
            }
        }

        List<AttendanceDto.EmployeeSummaryRow> rows = new ArrayList<>();
        for (List<EmployeeAttendance> empRecords : grouped.values()) {
            Employee emp = empRecords.get(0).getEmployee();
            long p = 0, l = 0, hd = 0, a = 0, lv = 0;
            BigDecimal empHours = BigDecimal.ZERO;

            for (EmployeeAttendance r : empRecords) {
                switch (r.getStatus()) {
                    case PRESENT -> p++;
                    case LATE -> l++;
                    case HALF_DAY -> hd++;
                    case ABSENT -> a++;
                    case ON_LEAVE -> lv++;
                }
                if (r.getWorkingHours() != null) {
                    empHours = empHours.add(r.getWorkingHours());
                }
            }

            BigDecimal pct = calculateAttendancePercentage(p, l, hd, a);
            rows.add(AttendanceDto.EmployeeSummaryRow.builder()
                    .employeeId(emp.getId())
                    .employeeCode(emp.getEmployeeCode())
                    .employeeName(emp.getFullName())
                    .department(emp.getDepartment())
                    .designation(emp.getDesignation())
                    .presentDays(p)
                    .lateDays(l)
                    .halfDays(hd)
                    .absentDays(a)
                    .onLeaveDays(lv)
                    .totalMarkedDays(empRecords.size())
                    .totalWorkingHours(empHours.setScale(2, RoundingMode.HALF_UP))
                    .attendancePercentage(pct)
                    .build());
        }

        BigDecimal avgRate = calculateAttendancePercentage(presentCount, lateCount, halfDayCount, absentCount);

        return AttendanceDto.SummaryResponse.builder()
                .startDate(effectiveStart)
                .endDate(effectiveEnd)
                .totalActiveEmployees(totalActiveEmployees)
                .totalRecords(records.size())
                .presentCount(presentCount)
                .absentCount(absentCount)
                .lateCount(lateCount)
                .halfDayCount(halfDayCount)
                .onLeaveCount(onLeaveCount)
                .totalWorkingHours(totalHours.setScale(2, RoundingMode.HALF_UP))
                .averageAttendanceRate(avgRate)
                .employeeSummaries(rows)
                .build();
    }

    // =========================================================================
    // INTERNAL HELPERS
    // =========================================================================

    private AttendanceDto.Response performCheckIn(Employee employee, LocalDate date, LocalTime time, String notes) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        LocalTime targetTime = time != null ? time.withSecond(0).withNano(0) : LocalTime.now().withSecond(0).withNano(0);

        Optional<EmployeeAttendance> existingOpt = attendanceRepository.findByEmployeeIdAndAttendanceDate(employee.getId(), targetDate);
        if (existingOpt.isPresent()) {
            EmployeeAttendance existing = existingOpt.get();
            if (existing.getCheckInTime() != null) {
                throw new BusinessRuleException(String.format(
                        "%s has already checked in on %s at %s", employee.getFullName(), targetDate, existing.getCheckInTime()));
            }
            existing.setCheckInTime(targetTime);
            if (existing.getStatus() == AttendanceStatus.ABSENT || existing.getStatus() == AttendanceStatus.ON_LEAVE) {
                existing.setStatus(AttendanceStatus.PRESENT);
            }
            existing.setWorkingHours(calculateWorkingHours(existing.getCheckInTime(), existing.getCheckOutTime()));
            if (notes != null && !notes.isBlank()) {
                existing.setNotes(notes.trim());
            }
            existing.setMarkedBy(getCurrentUsername());
            EmployeeAttendance saved = attendanceRepository.save(existing);
            auditLogService.log(AuditAction.ATTENDANCE, "EMPLOYEE_ATTENDANCE", saved.getId(), null,
                    String.format("Check-in %s on %s at %s", employee.getEmployeeCode(), targetDate, targetTime));
            return mapToResponse(saved);
        }

        EmployeeAttendance record = EmployeeAttendance.builder()
                .employee(employee)
                .attendanceDate(targetDate)
                .status(AttendanceStatus.PRESENT)
                .checkInTime(targetTime)
                .workingHours(null)
                .notes(normalizeOptional(notes))
                .markedBy(getCurrentUsername())
                .build();

        EmployeeAttendance saved = attendanceRepository.save(record);
        auditLogService.log(AuditAction.ATTENDANCE, "EMPLOYEE_ATTENDANCE", saved.getId(), null,
                String.format("Check-in %s on %s at %s", employee.getEmployeeCode(), targetDate, targetTime));
        return mapToResponse(saved);
    }

    private AttendanceDto.Response performCheckOut(Employee employee, LocalDate date, LocalTime time, String notes) {
        LocalDate targetDate = date != null ? date : LocalDate.now();
        LocalTime targetTime = time != null ? time.withSecond(0).withNano(0) : LocalTime.now().withSecond(0).withNano(0);

        EmployeeAttendance existing = attendanceRepository.findByEmployeeIdAndAttendanceDate(employee.getId(), targetDate)
                .orElseThrow(() -> new BusinessRuleException(String.format(
                        "Cannot check out: %s has not checked in on %s", employee.getFullName(), targetDate)));

        if (existing.getCheckInTime() == null) {
            throw new BusinessRuleException(String.format(
                    "Cannot check out: no check-in time recorded for %s on %s", employee.getFullName(), targetDate));
        }
        if (targetTime.isBefore(existing.getCheckInTime())) {
            throw new BusinessRuleException("Check-out time cannot be earlier than check-in time");
        }

        existing.setCheckOutTime(targetTime);
        existing.setWorkingHours(calculateWorkingHours(existing.getCheckInTime(), targetTime));
        if (notes != null && !notes.isBlank()) {
            existing.setNotes(notes.trim());
        }
        existing.setMarkedBy(getCurrentUsername());

        EmployeeAttendance saved = attendanceRepository.save(existing);
        auditLogService.log(AuditAction.ATTENDANCE, "EMPLOYEE_ATTENDANCE", saved.getId(), null,
                String.format("Check-out %s on %s at %s (%s hrs)", employee.getEmployeeCode(), targetDate, targetTime, saved.getWorkingHours()));
        return mapToResponse(saved);
    }

    private EmployeeAttendance upsertAttendance(
            Employee employee,
            LocalDate date,
            AttendanceStatus status,
            LocalTime checkIn,
            LocalTime checkOut,
            String notes) {

        EmployeeAttendance record = attendanceRepository
                .findByEmployeeIdAndAttendanceDate(employee.getId(), date)
                .orElseGet(() -> EmployeeAttendance.builder().build());

        boolean isNew = record.getId() == null;
        validateAndApply(record, employee, date, status, checkIn, checkOut, notes);
        EmployeeAttendance saved = attendanceRepository.save(record);

        auditLogService.log(AuditAction.ATTENDANCE, "EMPLOYEE_ATTENDANCE", saved.getId(),
                isNew ? null : "UPDATED",
                String.format("%s on %s -> %s", employee.getEmployeeCode(), date, status));
        return saved;
    }

    private void validateAndApply(
            EmployeeAttendance record,
            Employee employee,
            LocalDate date,
            AttendanceStatus status,
            LocalTime checkIn,
            LocalTime checkOut,
            String notes) {

        if (checkIn != null && checkOut != null && checkOut.isBefore(checkIn)) {
            throw new BusinessRuleException(String.format(
                    "Check-out time (%s) cannot be earlier than check-in time (%s) for %s",
                    checkOut, checkIn, employee.getFullName()));
        }

        // Clear times when marked absent or on leave to keep data consistent
        LocalTime effectiveIn = (status == AttendanceStatus.ABSENT || status == AttendanceStatus.ON_LEAVE) ? null : checkIn;
        LocalTime effectiveOut = (status == AttendanceStatus.ABSENT || status == AttendanceStatus.ON_LEAVE) ? null : checkOut;

        record.setEmployee(employee);
        record.setAttendanceDate(date);
        record.setStatus(status);
        record.setCheckInTime(effectiveIn);
        record.setCheckOutTime(effectiveOut);
        record.setWorkingHours(calculateWorkingHours(effectiveIn, effectiveOut));
        record.setNotes(normalizeOptional(notes));
        record.setMarkedBy(getCurrentUsername());
    }

    private BigDecimal calculateWorkingHours(LocalTime checkIn, LocalTime checkOut) {
        if (checkIn == null || checkOut == null) {
            return null;
        }
        long minutes = Duration.between(checkIn, checkOut).toMinutes();
        if (minutes < 0) {
            throw new BusinessRuleException("Check-out time cannot be earlier than check-in time");
        }
        return BigDecimal.valueOf(minutes)
                .divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP);
    }

    private BigDecimal calculateAttendancePercentage(long present, long late, long halfDay, long absent) {
        long workingDays = present + late + halfDay + absent;
        if (workingDays == 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal weightedPresent = BigDecimal.valueOf(present + late)
                .add(BigDecimal.valueOf(halfDay).multiply(new BigDecimal("0.5")));
        return weightedPresent
                .multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(workingDays), 2, RoundingMode.HALF_UP);
    }

    private Employee getActiveEmployee(Long employeeId) {
        if (employeeId == null) {
            throw new BusinessRuleException("Employee ID is required");
        }
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", "id", employeeId));
        if (Boolean.FALSE.equals(employee.getActive())) {
            throw new BusinessRuleException(String.format("Employee '%s' is inactive", employee.getFullName()));
        }
        return employee;
    }

    private Employee resolveCurrentUserEmployee() {
        String username = getCurrentUsername();
        Employee employee = employeeRepository.findByUserUsernameIgnoreCase(username)
                .orElseThrow(() -> new BusinessRuleException(
                        "Your user account is not linked to an employee profile. Please contact an administrator."));
        if (Boolean.FALSE.equals(employee.getActive())) {
            throw new BusinessRuleException("Your employee profile is currently inactive.");
        }
        return employee;
    }

    private AttendanceDto.Response mapToResponse(EmployeeAttendance a) {
        Employee e = a.getEmployee();
        return AttendanceDto.Response.builder()
                .id(a.getId())
                .employeeId(e.getId())
                .employeeCode(e.getEmployeeCode())
                .employeeName(e.getFullName())
                .department(e.getDepartment())
                .designation(e.getDesignation())
                .attendanceDate(a.getAttendanceDate())
                .status(a.getStatus())
                .checkInTime(a.getCheckInTime())
                .checkOutTime(a.getCheckOutTime())
                .workingHours(a.getWorkingHours())
                .notes(a.getNotes())
                .markedBy(a.getMarkedBy())
                .createdAt(a.getCreatedAt())
                .updatedAt(a.getUpdatedAt())
                .build();
    }

    private String normalizeOptional(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        return value.trim();
    }

    private String getCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return (auth != null && auth.isAuthenticated()) ? auth.getName() : "system";
    }
}
