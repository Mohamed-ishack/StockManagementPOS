package com.business.stock.service;

import com.business.stock.common.enums.AuditAction;
import com.business.stock.dto.EmployeeDto;
import com.business.stock.entity.Employee;
import com.business.stock.entity.User;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.repository.EmployeeAttendanceRepository;
import com.business.stock.repository.EmployeeRepository;
import com.business.stock.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Slf4j
@Service
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final EmployeeAttendanceRepository attendanceRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public EmployeeService(EmployeeRepository employeeRepository,
                           EmployeeAttendanceRepository attendanceRepository,
                           UserRepository userRepository,
                           AuditLogService auditLogService) {
        this.employeeRepository = employeeRepository;
        this.attendanceRepository = attendanceRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public EmployeeDto.Response createEmployee(EmployeeDto.CreateRequest request) {
        String code = normalizeOptional(request.getEmployeeCode());
        if (code == null) {
            code = generateEmployeeCode();
        } else {
            code = code.toUpperCase();
            if (employeeRepository.existsByEmployeeCodeIgnoreCase(code)) {
                throw new DuplicateResourceException("Employee", "employeeCode", code);
            }
        }

        String email = normalizeOptional(request.getEmail());
        if (email != null && employeeRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("Employee", "email", email);
        }

        User linkedUser = resolveLinkedUser(request.getUserId(), null);

        BigDecimal salary = request.getMonthlySalary() != null
                ? request.getMonthlySalary().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        Employee employee = Employee.builder()
                .employeeCode(code)
                .firstName(request.getFirstName().trim())
                .lastName(request.getLastName().trim())
                .email(email)
                .phone(request.getPhone().trim())
                .department(normalizeOptional(request.getDepartment()))
                .designation(normalizeOptional(request.getDesignation()))
                .joiningDate(request.getJoiningDate())
                .monthlySalary(salary)
                .address(normalizeOptional(request.getAddress()))
                .user(linkedUser)
                .active(true)
                .build();

        Employee saved = employeeRepository.save(employee);
        log.info("Created employee id={}, code={}", saved.getId(), saved.getEmployeeCode());

        auditLogService.log(AuditAction.CREATE, "EMPLOYEE", saved.getId(), null,
                String.format("Code: %s, Name: %s, Dept: %s", saved.getEmployeeCode(), saved.getFullName(), saved.getDepartment()));

        return mapToResponse(saved);
    }

    @Transactional
    public EmployeeDto.Response updateEmployee(Long id, EmployeeDto.UpdateRequest request) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", "id", id));

        String oldState = String.format("Code: %s, Name: %s, Active: %s",
                employee.getEmployeeCode(), employee.getFullName(), employee.getActive());

        String code = normalizeOptional(request.getEmployeeCode());
        if (code != null) {
            code = code.toUpperCase();
            if (!employee.getEmployeeCode().equalsIgnoreCase(code) && employeeRepository.existsByEmployeeCodeIgnoreCase(code)) {
                throw new DuplicateResourceException("Employee", "employeeCode", code);
            }
            employee.setEmployeeCode(code);
        }

        String email = normalizeOptional(request.getEmail());
        if (email != null && (employee.getEmail() == null || !employee.getEmail().equalsIgnoreCase(email))
                && employeeRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("Employee", "email", email);
        }

        User linkedUser = resolveLinkedUser(request.getUserId(), employee.getId());

        employee.setFirstName(request.getFirstName().trim());
        employee.setLastName(request.getLastName().trim());
        employee.setEmail(email);
        employee.setPhone(request.getPhone().trim());
        employee.setDepartment(normalizeOptional(request.getDepartment()));
        employee.setDesignation(normalizeOptional(request.getDesignation()));
        employee.setJoiningDate(request.getJoiningDate());
        employee.setMonthlySalary(request.getMonthlySalary() != null
                ? request.getMonthlySalary().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
        employee.setAddress(normalizeOptional(request.getAddress()));
        employee.setUser(linkedUser);

        if (request.getActive() != null) {
            employee.setActive(request.getActive());
        }

        Employee updated = employeeRepository.save(employee);
        String newState = String.format("Code: %s, Name: %s, Active: %s",
                updated.getEmployeeCode(), updated.getFullName(), updated.getActive());

        auditLogService.log(AuditAction.UPDATE, "EMPLOYEE", updated.getId(), oldState, newState);
        return mapToResponse(updated);
    }

    @Transactional(readOnly = true)
    public EmployeeDto.Response getEmployeeById(Long id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", "id", id));
        return mapToResponse(employee);
    }

    @Transactional(readOnly = true)
    public Page<EmployeeDto.Response> searchEmployees(String department, Boolean active, String search, Pageable pageable) {
        String deptFilter = normalizeOptional(department);
        String searchFilter = normalizeOptional(search);
        return employeeRepository.searchEmployees(deptFilter, active, searchFilter, pageable)
                .map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public List<EmployeeDto.OptionResponse> getActiveEmployeeOptions() {
        return employeeRepository.findAllByActiveTrueOrderByFirstNameAscLastNameAsc().stream()
                .map(e -> EmployeeDto.OptionResponse.builder()
                        .id(e.getId())
                        .employeeCode(e.getEmployeeCode())
                        .fullName(e.getFullName())
                        .department(e.getDepartment())
                        .designation(e.getDesignation())
                        .build())
                .toList();
    }

    @Transactional(readOnly = true)
    public List<String> getDepartments() {
        return employeeRepository.findDistinctDepartments();
    }

    @Transactional
    public void deleteEmployee(Long id, boolean force) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", "id", id));

        boolean hasAttendance = attendanceRepository.existsByEmployeeId(id);

        if (force) {
            if (hasAttendance) {
                throw new BusinessRuleException(String.format(
                        "Cannot permanently delete employee '%s' because attendance records exist. Deactivate the employee instead.",
                        employee.getFullName()));
            }
            employeeRepository.delete(employee);
            auditLogService.log(AuditAction.DELETE, "EMPLOYEE", id,
                    "Code: " + employee.getEmployeeCode() + ", Name: " + employee.getFullName(), "PERMANENTLY_DELETED");
            log.info("Permanently deleted employee id={}", id);
        } else {
            employee.setActive(false);
            employeeRepository.save(employee);
            auditLogService.log(AuditAction.UPDATE, "EMPLOYEE", id, "active=true", "active=false");
            log.info("Soft-deactivated employee id={}", id);
        }
    }

    @Transactional
    public EmployeeDto.Response activateEmployee(Long id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", "id", id));
        employee.setActive(true);
        Employee saved = employeeRepository.save(employee);
        auditLogService.log(AuditAction.UPDATE, "EMPLOYEE", id, "active=false", "active=true");
        return mapToResponse(saved);
    }

    public EmployeeDto.Response mapToResponse(Employee e) {
        return EmployeeDto.Response.builder()
                .id(e.getId())
                .employeeCode(e.getEmployeeCode())
                .firstName(e.getFirstName())
                .lastName(e.getLastName())
                .fullName(e.getFullName())
                .email(e.getEmail())
                .phone(e.getPhone())
                .department(e.getDepartment())
                .designation(e.getDesignation())
                .joiningDate(e.getJoiningDate())
                .monthlySalary(e.getMonthlySalary())
                .address(e.getAddress())
                .userId(e.getUser() != null ? e.getUser().getId() : null)
                .username(e.getUser() != null ? e.getUser().getUsername() : null)
                .active(e.getActive())
                .createdAt(e.getCreatedAt())
                .updatedAt(e.getUpdatedAt())
                .build();
    }

    private User resolveLinkedUser(Long userId, Long excludeEmployeeId) {
        if (userId == null) {
            return null;
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        if (employeeRepository.countByUserIdExcluding(userId, excludeEmployeeId) > 0) {
            throw new BusinessRuleException(String.format(
                    "System user '%s' is already linked to another employee record", user.getUsername()));
        }
        return user;
    }

    private String generateEmployeeCode() {
        long seq = employeeRepository.count() + 1;
        String candidate;
        do {
            candidate = String.format("EMP-%03d", seq++);
        } while (employeeRepository.existsByEmployeeCodeIgnoreCase(candidate));
        return candidate;
    }

    private String normalizeOptional(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        return value.trim();
    }
}
