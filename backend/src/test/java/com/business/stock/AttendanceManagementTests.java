package com.business.stock;

import com.business.stock.common.enums.AttendanceStatus;
import com.business.stock.dto.AttendanceDto;
import com.business.stock.dto.EmployeeDto;
import com.business.stock.entity.Employee;
import com.business.stock.entity.EmployeeAttendance;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.repository.EmployeeAttendanceRepository;
import com.business.stock.repository.EmployeeRepository;
import com.business.stock.repository.UserRepository;
import com.business.stock.service.AttendanceService;
import com.business.stock.service.AuditLogService;
import com.business.stock.service.EmployeeService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AttendanceManagementTests {

    @Mock
    private EmployeeRepository employeeRepository;

    @Mock
    private EmployeeAttendanceRepository attendanceRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private AuditLogService auditLogService;

    private EmployeeService employeeService;
    private AttendanceService attendanceService;

    @BeforeEach
    void setUp() {
        employeeService = new EmployeeService(employeeRepository, attendanceRepository, userRepository, auditLogService);
        attendanceService = new AttendanceService(attendanceRepository, employeeRepository, employeeService, auditLogService);
    }

    @Test
    void testCreateEmployeeAutoGeneratesCode() {
        when(employeeRepository.count()).thenReturn(0L);
        when(employeeRepository.existsByEmployeeCodeIgnoreCase("EMP-001")).thenReturn(false);
        when(employeeRepository.save(any(Employee.class))).thenAnswer(inv -> {
            Employee e = inv.getArgument(0);
            e.setId(1L);
            return e;
        });

        EmployeeDto.CreateRequest req = EmployeeDto.CreateRequest.builder()
                .firstName("Ravi")
                .lastName("Kumar")
                .phone("9876543210")
                .department("Warehouse")
                .designation("Clerk")
                .joiningDate(LocalDate.of(2026, 1, 10))
                .monthlySalary(new BigDecimal("25000"))
                .build();

        EmployeeDto.Response res = employeeService.createEmployee(req);

        Assertions.assertEquals("EMP-001", res.getEmployeeCode());
        Assertions.assertEquals("Ravi Kumar", res.getFullName());
        Assertions.assertEquals(0, new BigDecimal("25000.00").compareTo(res.getMonthlySalary()));
        Assertions.assertTrue(res.getActive());
    }

    @Test
    void testCreateEmployeeRejectsDuplicateCode() {
        when(employeeRepository.existsByEmployeeCodeIgnoreCase("EMP-009")).thenReturn(true);

        EmployeeDto.CreateRequest req = EmployeeDto.CreateRequest.builder()
                .employeeCode("EMP-009")
                .firstName("Asha")
                .lastName("Rao")
                .phone("9999999999")
                .joiningDate(LocalDate.now())
                .build();

        Assertions.assertThrows(DuplicateResourceException.class, () -> employeeService.createEmployee(req));
    }

    @Test
    void testForceDeleteBlockedWhenAttendanceExists() {
        Employee emp = Employee.builder()
                .id(5L)
                .employeeCode("EMP-005")
                .firstName("John")
                .lastName("Doe")
                .phone("1234567890")
                .joiningDate(LocalDate.now())
                .active(true)
                .build();

        when(employeeRepository.findById(5L)).thenReturn(Optional.of(emp));
        when(attendanceRepository.existsByEmployeeId(5L)).thenReturn(true);

        Assertions.assertThrows(BusinessRuleException.class, () -> employeeService.deleteEmployee(5L, true));
        verify(employeeRepository, never()).delete(any());
    }

    @Test
    void testMarkAttendanceCalculatesWorkingHours() {
        Employee emp = sampleEmployee(10L, "EMP-010", "Priya", "Nair");
        LocalDate today = LocalDate.of(2026, 12, 30);

        when(employeeRepository.findById(10L)).thenReturn(Optional.of(emp));
        when(attendanceRepository.findByEmployeeIdAndAttendanceDate(10L, today)).thenReturn(Optional.empty());
        when(attendanceRepository.save(any(EmployeeAttendance.class))).thenAnswer(inv -> {
            EmployeeAttendance a = inv.getArgument(0);
            a.setId(100L);
            return a;
        });

        AttendanceDto.MarkRequest req = AttendanceDto.MarkRequest.builder()
                .employeeId(10L)
                .attendanceDate(today)
                .status(AttendanceStatus.PRESENT)
                .checkInTime(LocalTime.of(9, 0))
                .checkOutTime(LocalTime.of(17, 30))
                .notes("Regular shift")
                .build();

        AttendanceDto.Response res = attendanceService.markAttendance(req);

        Assertions.assertEquals(100L, res.getId());
        Assertions.assertEquals(AttendanceStatus.PRESENT, res.getStatus());
        Assertions.assertEquals(0, new BigDecimal("8.50").compareTo(res.getWorkingHours()));
    }

    @Test
    void testMarkAttendanceRejectsCheckOutBeforeCheckIn() {
        Employee emp = sampleEmployee(10L, "EMP-010", "Priya", "Nair");
        LocalDate today = LocalDate.of(2026, 12, 30);

        when(employeeRepository.findById(10L)).thenReturn(Optional.of(emp));
        when(attendanceRepository.findByEmployeeIdAndAttendanceDate(10L, today)).thenReturn(Optional.empty());

        AttendanceDto.MarkRequest req = AttendanceDto.MarkRequest.builder()
                .employeeId(10L)
                .attendanceDate(today)
                .status(AttendanceStatus.PRESENT)
                .checkInTime(LocalTime.of(18, 0))
                .checkOutTime(LocalTime.of(9, 0))
                .build();

        Assertions.assertThrows(BusinessRuleException.class, () -> attendanceService.markAttendance(req));
    }

    @Test
    void testCheckInAndCheckOutFlow() {
        Employee emp = sampleEmployee(11L, "EMP-011", "Arjun", "Mehta");
        LocalDate today = LocalDate.of(2026, 12, 30);

        when(employeeRepository.findById(11L)).thenReturn(Optional.of(emp));
        when(attendanceRepository.findByEmployeeIdAndAttendanceDate(11L, today)).thenReturn(Optional.empty());
        when(attendanceRepository.save(any(EmployeeAttendance.class))).thenAnswer(inv -> {
            EmployeeAttendance a = inv.getArgument(0);
            a.setId(201L);
            return a;
        });

        AttendanceDto.Response inRes = attendanceService.checkIn(AttendanceDto.CheckInRequest.builder()
                .employeeId(11L)
                .attendanceDate(today)
                .checkInTime(LocalTime.of(9, 15))
                .build());

        Assertions.assertEquals(LocalTime.of(9, 15), inRes.getCheckInTime());
        Assertions.assertNull(inRes.getCheckOutTime());

        EmployeeAttendance checkedIn = EmployeeAttendance.builder()
                .id(201L)
                .employee(emp)
                .attendanceDate(today)
                .status(AttendanceStatus.PRESENT)
                .checkInTime(LocalTime.of(9, 15))
                .markedBy("system")
                .build();
        when(attendanceRepository.findByEmployeeIdAndAttendanceDate(11L, today)).thenReturn(Optional.of(checkedIn));

        AttendanceDto.Response outRes = attendanceService.checkOut(AttendanceDto.CheckOutRequest.builder()
                .employeeId(11L)
                .attendanceDate(today)
                .checkOutTime(LocalTime.of(18, 0))
                .build());

        Assertions.assertEquals(LocalTime.of(18, 0), outRes.getCheckOutTime());
        Assertions.assertEquals(0, new BigDecimal("8.75").compareTo(outRes.getWorkingHours()));
    }

    @Test
    void testAbsentClearsCheckInOutTimes() {
        Employee emp = sampleEmployee(12L, "EMP-012", "Sita", "Verma");
        LocalDate today = LocalDate.of(2026, 12, 30);

        when(employeeRepository.findById(12L)).thenReturn(Optional.of(emp));
        when(attendanceRepository.findByEmployeeIdAndAttendanceDate(12L, today)).thenReturn(Optional.empty());
        when(attendanceRepository.save(any(EmployeeAttendance.class))).thenAnswer(inv -> inv.getArgument(0));

        AttendanceDto.Response res = attendanceService.markAttendance(AttendanceDto.MarkRequest.builder()
                .employeeId(12L)
                .attendanceDate(today)
                .status(AttendanceStatus.ABSENT)
                .checkInTime(LocalTime.of(9, 0))
                .checkOutTime(LocalTime.of(17, 0))
                .build());

        Assertions.assertNull(res.getCheckInTime());
        Assertions.assertNull(res.getCheckOutTime());
        Assertions.assertNull(res.getWorkingHours());
    }

    @Test
    void testSummaryCalculatesWeightedAttendancePercentage() {
        Employee emp = sampleEmployee(20L, "EMP-020", "Kiran", "Das");
        LocalDate start = LocalDate.of(2026, 12, 1);
        LocalDate end = LocalDate.of(2026, 12, 10);

        List<EmployeeAttendance> records = List.of(
                buildRecord(emp, start, AttendanceStatus.PRESENT, new BigDecimal("8.00")),
                buildRecord(emp, start.plusDays(1), AttendanceStatus.LATE, new BigDecimal("7.50")),
                buildRecord(emp, start.plusDays(2), AttendanceStatus.HALF_DAY, new BigDecimal("4.00")),
                buildRecord(emp, start.plusDays(3), AttendanceStatus.ABSENT, null),
                buildRecord(emp, start.plusDays(4), AttendanceStatus.ON_LEAVE, null)
        );

        when(attendanceRepository.findForSummary(start, end, null, null)).thenReturn(records);
        when(employeeRepository.countByActiveTrue()).thenReturn(1L);

        AttendanceDto.SummaryResponse summary = attendanceService.getSummary(start, end, null, null);

        // Working days = 1 (P) + 1 (L) + 1 (HD) + 1 (A) = 4 (ON_LEAVE excluded)
        // Weighted present = 1 + 1 + 0.5 = 2.5 -> 2.5 / 4 * 100 = 62.50%
        Assertions.assertEquals(5, summary.getTotalRecords());
        Assertions.assertEquals(1, summary.getOnLeaveCount());
        Assertions.assertEquals(0, new BigDecimal("19.50").compareTo(summary.getTotalWorkingHours()));
        Assertions.assertEquals(0, new BigDecimal("62.50").compareTo(summary.getAverageAttendanceRate()));
        Assertions.assertEquals(1, summary.getEmployeeSummaries().size());
        Assertions.assertEquals(0, new BigDecimal("62.50")
                .compareTo(summary.getEmployeeSummaries().get(0).getAttendancePercentage()));
    }

    @Test
    void testDailyRosterIncludesUnmarkedEmployees() {
        Employee emp1 = sampleEmployee(1L, "EMP-001", "A", "One");
        Employee emp2 = sampleEmployee(2L, "EMP-002", "B", "Two");
        LocalDate date = LocalDate.of(2026, 12, 30);

        when(employeeRepository.findActiveForRoster(null, null)).thenReturn(List.of(emp1, emp2));
        when(attendanceRepository.findAllByAttendanceDate(date))
                .thenReturn(List.of(buildRecord(emp1, date, AttendanceStatus.PRESENT, new BigDecimal("8.00"))));

        AttendanceDto.DailyRosterResponse roster = attendanceService.getDailyRoster(date, null, null);

        Assertions.assertEquals(2, roster.getTotalEmployees());
        Assertions.assertEquals(1, roster.getMarkedCount());
        Assertions.assertEquals(1, roster.getUnmarkedCount());
        Assertions.assertEquals(1, roster.getPresentCount());
        Assertions.assertNull(roster.getEntries().get(1).getStatus());
    }

    private Employee sampleEmployee(Long id, String code, String firstName, String lastName) {
        return Employee.builder()
                .id(id)
                .employeeCode(code)
                .firstName(firstName)
                .lastName(lastName)
                .phone("9876543210")
                .department("Sales")
                .designation("Associate")
                .joiningDate(LocalDate.of(2026, 1, 1))
                .active(true)
                .build();
    }

    private EmployeeAttendance buildRecord(Employee emp, LocalDate date, AttendanceStatus status, BigDecimal hours) {
        return EmployeeAttendance.builder()
                .id(date.toEpochDay())
                .employee(emp)
                .attendanceDate(date)
                .status(status)
                .workingHours(hours)
                .markedBy("admin")
                .build();
    }
}
