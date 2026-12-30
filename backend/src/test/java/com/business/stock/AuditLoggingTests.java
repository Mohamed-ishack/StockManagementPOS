package com.business.stock;

import com.business.stock.common.enums.AuditAction;
import com.business.stock.common.enums.PaymentMethod;
import com.business.stock.dto.AuditLogDto;
import com.business.stock.dto.CustomerDTO;
import com.business.stock.dto.ExpenseDto;
import com.business.stock.entity.AuditLog;
import com.business.stock.entity.ExpenseCategory;
import com.business.stock.repository.AuditLogRepository;
import com.business.stock.repository.ExpenseCategoryRepository;
import com.business.stock.service.AuditLogService;
import com.business.stock.service.AuthService;
import com.business.stock.service.CustomerService;
import com.business.stock.service.ExpenseService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@SpringBootTest
class AuditLoggingTests {

    @Autowired
    private AuditLogService auditLogService;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private CustomerService customerService;

    @Autowired
    private ExpenseService expenseService;

    @Autowired
    private ExpenseCategoryRepository expenseCategoryRepository;

    @Test
    void testDirectAuditLogRecordingAndSanitization() {
        String testUser = "admin_" + UUID.randomUUID().toString().substring(0, 6);
        // Include sensitive fields in oldValue / newValue to verify masking
        String sensitiveJson = "{\"username\": \"testuser\", \"password\": \"SuperSecret123!\", \"token\": \"jwt-abc-xyz\"}";

        AuditLog logEntry = auditLogService.log(
                AuditAction.LOGIN,
                "AUTH",
                101L,
                sensitiveJson,
                "{\"status\": \"SUCCESS\", \"secret\": \"top-secret-val\"}",
                testUser,
                "192.168.1.100"
        );

        Assertions.assertNotNull(logEntry);
        Assertions.assertNotNull(logEntry.getId());

        AuditLogDto.Response fetched = auditLogService.getAuditLogById(logEntry.getId());
        Assertions.assertEquals(testUser, fetched.getUser());
        Assertions.assertEquals(AuditAction.LOGIN, fetched.getAction());
        Assertions.assertEquals("AUTH", fetched.getEntityType());
        Assertions.assertEquals(101L, fetched.getEntityId());
        Assertions.assertEquals("192.168.1.100", fetched.getIpAddress());

        // Sensitive credentials must be masked
        Assertions.assertFalse(fetched.getOldValue().contains("SuperSecret123!"));
        Assertions.assertTrue(fetched.getOldValue().contains("***MASKED***"));
        Assertions.assertFalse(fetched.getNewValue().contains("top-secret-val"));
        Assertions.assertTrue(fetched.getNewValue().contains("***MASKED***"));
    }

    @Test
    void testBusinessOperationCreatesAuditLogForCustomerLifecycle() {
        String uniqueSuffix = UUID.randomUUID().toString().substring(0, 6);
        CustomerDTO.CreateRequest createReq = CustomerDTO.CreateRequest.builder()
                .name("Audit Customer " + uniqueSuffix)
                .phone("98" + uniqueSuffix)
                .email("audit_" + uniqueSuffix + "@domain.com")
                .address("10 Audit Lane")
                .city("Chennai")
                .state("Tamil Nadu")
                .pincode("600001")
                .openingBalance(new BigDecimal("500.00"))
                .build();

        CustomerDTO.Response created = customerService.createCustomer(createReq);
        Assertions.assertNotNull(created.getId());

        // Verify CREATE audit log exists for this customer
        Page<AuditLogDto.Response> createLogs = auditLogService.searchAuditLogs(
                null, AuditAction.CREATE, "CUSTOMER", created.getId(), null, null, PageRequest.of(0, 10));

        Assertions.assertFalse(createLogs.isEmpty());
        Assertions.assertTrue(createLogs.getContent().stream()
                .anyMatch(l -> l.getEntityId().equals(created.getId()) && l.getAction() == AuditAction.CREATE));

        // Update customer and verify UPDATE audit log
        CustomerDTO.UpdateRequest updateReq = CustomerDTO.UpdateRequest.builder()
                .name("Updated Customer " + uniqueSuffix)
                .phone("98" + uniqueSuffix)
                .email("audit_" + uniqueSuffix + "@domain.com")
                .address("12 Audit Lane")
                .city("Chennai")
                .state("Tamil Nadu")
                .pincode("600001")
                .active(true)
                .build();

        customerService.updateCustomer(created.getId(), updateReq);

        Page<AuditLogDto.Response> updateLogs = auditLogService.searchAuditLogs(
                null, AuditAction.UPDATE, "CUSTOMER", created.getId(), null, null, PageRequest.of(0, 10));
        Assertions.assertFalse(updateLogs.isEmpty());

        // Soft delete/deactivate customer and verify DELETE audit log
        customerService.deactivateOrDeleteCustomer(created.getId());

        Page<AuditLogDto.Response> deleteLogs = auditLogService.searchAuditLogs(
                null, AuditAction.DELETE, "CUSTOMER", created.getId(), null, null, PageRequest.of(0, 10));
        Assertions.assertFalse(deleteLogs.isEmpty());
    }

    @Test
    void testExpenseCreationCreatesAuditLog() {
        ExpenseCategory cat = expenseCategoryRepository.findByNameIgnoreCase("Rent")
                .orElseGet(() -> expenseCategoryRepository.save(ExpenseCategory.builder()
                        .name("Rent")
                        .description("Premises rent")
                        .active(true)
                        .build()));

        ExpenseDto.CreateRequest expReq = ExpenseDto.CreateRequest.builder()
                .categoryId(cat.getId())
                .amount(new BigDecimal("1500.00"))
                .description("Office monthly rent audit test")
                .expenseDate(LocalDate.now())
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .referenceNumber("REF-" + UUID.randomUUID().toString().substring(0, 8))
                .build();

        ExpenseDto.Response expRes = expenseService.createExpense(expReq);
        Assertions.assertNotNull(expRes.getId());

        Page<AuditLogDto.Response> expenseLogs = auditLogService.searchAuditLogs(
                null, AuditAction.EXPENSE, "EXPENSE", expRes.getId(), null, null, PageRequest.of(0, 10));

        Assertions.assertFalse(expenseLogs.isEmpty());
        AuditLogDto.Response logEntry = expenseLogs.getContent().get(0);
        Assertions.assertEquals(AuditAction.EXPENSE, logEntry.getAction());
        Assertions.assertEquals("EXPENSE", logEntry.getEntityType());
        Assertions.assertTrue(logEntry.getNewValue().contains("1500.00"));
    }

    @Test
    void testAuditLogSearchAndMultiFilter() {
        String testUser = "filter_user_" + UUID.randomUUID().toString().substring(0, 5);

        auditLogService.log(AuditAction.STOCK_ADJUSTMENT, "PRODUCT", 501L, "10", "15", testUser, "10.0.0.1");
        auditLogService.log(AuditAction.SETTINGS_CHANGE, "SETTINGS", 1L, "theme=light", "theme=dark", testUser, "10.0.0.2");
        auditLogService.log(AuditAction.USER_CHANGE, "USER", 999L, "active=false", "active=true", testUser, "10.0.0.3");

        // 1. Filter by user
        Page<AuditLogDto.Response> userLogs = auditLogService.searchAuditLogs(
                testUser, null, null, null, null, null, PageRequest.of(0, 10));
        Assertions.assertTrue(userLogs.getTotalElements() >= 3);

        // 2. Filter by action
        Page<AuditLogDto.Response> actionLogs = auditLogService.searchAuditLogs(
                testUser, AuditAction.STOCK_ADJUSTMENT, null, null, null, null, PageRequest.of(0, 10));
        Assertions.assertEquals(1, actionLogs.getTotalElements());
        Assertions.assertEquals(AuditAction.STOCK_ADJUSTMENT, actionLogs.getContent().get(0).getAction());

        // 3. Filter by entityType
        Page<AuditLogDto.Response> entityLogs = auditLogService.searchAuditLogs(
                testUser, null, "SETTINGS", null, null, null, PageRequest.of(0, 10));
        Assertions.assertEquals(1, entityLogs.getTotalElements());
        Assertions.assertEquals("SETTINGS", entityLogs.getContent().get(0).getEntityType());

        // 4. Filter by date range
        LocalDateTime now = LocalDateTime.now();
        Page<AuditLogDto.Response> dateLogs = auditLogService.searchAuditLogs(
                testUser, null, null, null, now.minusHours(1), now.plusHours(1), PageRequest.of(0, 10));
        Assertions.assertTrue(dateLogs.getTotalElements() >= 3);
    }
}
