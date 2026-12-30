package com.business.stock.dto;

import com.business.stock.common.enums.AttendanceStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

public class AttendanceDto {

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MarkRequest {
        @NotNull(message = "Employee ID is required")
        private Long employeeId;

        @NotNull(message = "Attendance date is required")
        private LocalDate attendanceDate;

        @NotNull(message = "Attendance status is required")
        private AttendanceStatus status;

        private LocalTime checkInTime;

        private LocalTime checkOutTime;

        @Size(max = 500, message = "Notes must not exceed 500 characters")
        private String notes;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class BulkEntry {
        @NotNull(message = "Employee ID is required")
        private Long employeeId;

        @NotNull(message = "Attendance status is required")
        private AttendanceStatus status;

        private LocalTime checkInTime;

        private LocalTime checkOutTime;

        @Size(max = 500, message = "Notes must not exceed 500 characters")
        private String notes;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class BulkMarkRequest {
        @NotNull(message = "Attendance date is required")
        private LocalDate attendanceDate;

        @NotEmpty(message = "At least one attendance entry is required")
        @Valid
        private List<BulkEntry> entries;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CheckInRequest {
        private Long employeeId;
        private LocalDate attendanceDate;
        private LocalTime checkInTime;

        @Size(max = 500, message = "Notes must not exceed 500 characters")
        private String notes;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CheckOutRequest {
        private Long employeeId;
        private LocalDate attendanceDate;
        private LocalTime checkOutTime;

        @Size(max = 500, message = "Notes must not exceed 500 characters")
        private String notes;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private Long employeeId;
        private String employeeCode;
        private String employeeName;
        private String department;
        private String designation;
        private LocalDate attendanceDate;
        private AttendanceStatus status;
        private LocalTime checkInTime;
        private LocalTime checkOutTime;
        private BigDecimal workingHours;
        private String notes;
        private String markedBy;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DailyRosterItem {
        private Long employeeId;
        private String employeeCode;
        private String employeeName;
        private String department;
        private String designation;
        private Long attendanceId;
        private AttendanceStatus status; // null when unmarked
        private LocalTime checkInTime;
        private LocalTime checkOutTime;
        private BigDecimal workingHours;
        private String notes;
        private String markedBy;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DailyRosterResponse {
        private LocalDate date;
        private long totalEmployees;
        private long markedCount;
        private long unmarkedCount;
        private long presentCount;
        private long absentCount;
        private long lateCount;
        private long halfDayCount;
        private long onLeaveCount;
        private List<DailyRosterItem> entries;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class EmployeeSummaryRow {
        private Long employeeId;
        private String employeeCode;
        private String employeeName;
        private String department;
        private String designation;
        private long presentDays;
        private long lateDays;
        private long halfDays;
        private long absentDays;
        private long onLeaveDays;
        private long totalMarkedDays;
        private BigDecimal totalWorkingHours;
        private BigDecimal attendancePercentage;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SummaryResponse {
        private LocalDate startDate;
        private LocalDate endDate;
        private long totalActiveEmployees;
        private long totalRecords;
        private long presentCount;
        private long absentCount;
        private long lateCount;
        private long halfDayCount;
        private long onLeaveCount;
        private BigDecimal totalWorkingHours;
        private BigDecimal averageAttendanceRate;
        private List<EmployeeSummaryRow> employeeSummaries;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MyAttendanceResponse {
        private boolean linked;
        private EmployeeDto.Response employee;
        private LocalDate todayDate;
        private Response todayRecord;
        private List<Response> recentRecords;
        private long presentThisMonth;
        private long lateThisMonth;
        private long absentThisMonth;
        private long halfDayThisMonth;
        private long onLeaveThisMonth;
        private BigDecimal hoursThisMonth;
    }
}
