package com.business.stock.controller;

import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.EmployeeDto;
import com.business.stock.service.EmployeeService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    private final EmployeeService employeeService;

    public EmployeeController(EmployeeService employeeService) {
        this.employeeService = employeeService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Page<EmployeeDto.Response>>> getEmployees(
            @RequestParam(required = false) String department,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String search,
            @PageableDefault(sort = "firstName", direction = Sort.Direction.ASC) Pageable pageable) {
        Page<EmployeeDto.Response> page = employeeService.searchEmployees(department, active, search, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Employees retrieved successfully"));
    }

    @GetMapping("/active")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<List<EmployeeDto.OptionResponse>>> getActiveEmployees() {
        List<EmployeeDto.OptionResponse> list = employeeService.getActiveEmployeeOptions();
        return ResponseEntity.ok(ApiResponse.ok(list, "Active employees retrieved successfully"));
    }

    @GetMapping("/departments")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<List<String>>> getDepartments() {
        List<String> list = employeeService.getDepartments();
        return ResponseEntity.ok(ApiResponse.ok(list, "Departments retrieved successfully"));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<EmployeeDto.Response>> getEmployeeById(@PathVariable Long id) {
        EmployeeDto.Response response = employeeService.getEmployeeById(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Employee retrieved successfully"));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<EmployeeDto.Response>> createEmployee(
            @Valid @RequestBody EmployeeDto.CreateRequest request) {
        EmployeeDto.Response response = employeeService.createEmployee(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Employee created successfully"));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<EmployeeDto.Response>> updateEmployee(
            @PathVariable Long id,
            @Valid @RequestBody EmployeeDto.UpdateRequest request) {
        EmployeeDto.Response response = employeeService.updateEmployee(id, request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Employee updated successfully"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Void>> deleteEmployee(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean force) {
        employeeService.deleteEmployee(id, force);
        return ResponseEntity.ok(ApiResponse.ok(null,
                force ? "Employee permanently deleted successfully" : "Employee deactivated successfully"));
    }

    @PatchMapping("/{id}/activate")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<EmployeeDto.Response>> activateEmployee(@PathVariable Long id) {
        EmployeeDto.Response response = employeeService.activateEmployee(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Employee activated successfully"));
    }
}
