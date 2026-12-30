package com.business.stock.controller;

import com.business.stock.common.enums.AttendanceStatus;
import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.AttendanceDto;
import com.business.stock.service.AttendanceService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    // --- SELF-SERVICE ENDPOINTS (ALL AUTHENTICATED ROLES) ---

    @GetMapping("/me")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<AttendanceDto.MyAttendanceResponse>> getMyAttendance() {
        AttendanceDto.MyAttendanceResponse response = attendanceService.getMyAttendance();
        return ResponseEntity.ok(ApiResponse.ok(response, "Personal attendance retrieved successfully"));
    }

    @PostMapping("/me/check-in")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<AttendanceDto.Response>> selfCheckIn(
            @RequestBody(required = false) AttendanceDto.CheckInRequest request) {
        AttendanceDto.Response response = attendanceService.selfCheckIn(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Checked in successfully"));
    }

    @PostMapping("/me/check-out")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'STAFF', 'CASHIER')")
    public ResponseEntity<ApiResponse<AttendanceDto.Response>> selfCheckOut(
            @RequestBody(required = false) AttendanceDto.CheckOutRequest request) {
        AttendanceDto.Response response = attendanceService.selfCheckOut(request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Checked out successfully"));
    }

    // --- MANAGER / ADMIN ENDPOINTS ---

    @GetMapping("/roster")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<AttendanceDto.DailyRosterResponse>> getDailyRoster(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) String search) {
        AttendanceDto.DailyRosterResponse response = attendanceService.getDailyRoster(date, department, search);
        return ResponseEntity.ok(ApiResponse.ok(response, "Daily attendance roster retrieved successfully"));
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<AttendanceDto.SummaryResponse>> getSummary(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Long employeeId,
            @RequestParam(required = false) String department) {
        AttendanceDto.SummaryResponse response = attendanceService.getSummary(startDate, endDate, employeeId, department);
        return ResponseEntity.ok(ApiResponse.ok(response, "Attendance summary retrieved successfully"));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Page<AttendanceDto.Response>>> getAttendanceHistory(
            @RequestParam(required = false) Long employeeId,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) AttendanceStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) String search,
            @PageableDefault(sort = "attendanceDate", direction = Sort.Direction.DESC) Pageable pageable) {
        Page<AttendanceDto.Response> page = attendanceService.searchAttendance(
                employeeId, department, status, startDate, endDate, search, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Attendance records retrieved successfully"));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<AttendanceDto.Response>> getAttendanceById(@PathVariable Long id) {
        AttendanceDto.Response response = attendanceService.getAttendanceById(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Attendance record retrieved successfully"));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<AttendanceDto.Response>> markAttendance(
            @Valid @RequestBody AttendanceDto.MarkRequest request) {
        AttendanceDto.Response response = attendanceService.markAttendance(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Attendance marked successfully"));
    }

    @PostMapping("/bulk")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<List<AttendanceDto.Response>>> bulkMarkAttendance(
            @Valid @RequestBody AttendanceDto.BulkMarkRequest request) {
        List<AttendanceDto.Response> response = attendanceService.bulkMarkAttendance(request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Bulk attendance saved successfully"));
    }

    @PostMapping("/check-in")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<AttendanceDto.Response>> checkIn(
            @Valid @RequestBody AttendanceDto.CheckInRequest request) {
        AttendanceDto.Response response = attendanceService.checkIn(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Employee checked in successfully"));
    }

    @PostMapping("/check-out")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<AttendanceDto.Response>> checkOut(
            @Valid @RequestBody AttendanceDto.CheckOutRequest request) {
        AttendanceDto.Response response = attendanceService.checkOut(request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Employee checked out successfully"));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<AttendanceDto.Response>> updateAttendance(
            @PathVariable Long id,
            @Valid @RequestBody AttendanceDto.MarkRequest request) {
        AttendanceDto.Response response = attendanceService.updateAttendance(id, request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Attendance updated successfully"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Void>> deleteAttendance(@PathVariable Long id) {
        attendanceService.deleteAttendance(id);
        return ResponseEntity.ok(ApiResponse.ok(null, "Attendance record deleted successfully"));
    }
}
