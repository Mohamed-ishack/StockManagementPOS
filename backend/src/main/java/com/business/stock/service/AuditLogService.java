package com.business.stock.service;

import com.business.stock.common.enums.AuditAction;
import com.business.stock.dto.AuditLogDto;
import com.business.stock.entity.AuditLog;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.repository.AuditLogRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.LocalDateTime;

@Service
@Slf4j
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    /**
     * Create an audit log entry.
     * Uses REQUIRES_NEW propagation so audit records persist even if calling transaction fails or rolls back,
     * while silently capturing any exceptions so auditing never breaks business flows.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public AuditLog log(AuditAction action, String entityType, Long entityId, String oldValue, String newValue) {
        return log(action, entityType, entityId, oldValue, newValue, null, null);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public AuditLog log(AuditAction action, String entityType, Long entityId, String oldValue, String newValue, String username, String ipAddress) {
        try {
            String resolvedUser = (username != null && !username.isBlank()) ? username : resolveCurrentUsername();
            String resolvedIp = (ipAddress != null && !ipAddress.isBlank()) ? ipAddress : resolveClientIp();

            // Sanitize sensitive information
            String sanitizedOld = sanitizeSensitiveData(oldValue);
            String sanitizedNew = sanitizeSensitiveData(newValue);

            AuditLog auditLog = AuditLog.builder()
                    .action(action)
                    .entityName(entityType != null ? entityType : "SYSTEM")
                    .entityId(entityId)
                    .performedBy(resolvedUser)
                    .performedAt(LocalDateTime.now())
                    .ipAddress(resolvedIp)
                    .previousState(sanitizedOld)
                    .newState(sanitizedNew)
                    .build();

            AuditLog saved = auditLogRepository.save(auditLog);
            log.info("Audit logged: action={}, entityType={}, entityId={}, user={}", action, entityType, entityId, resolvedUser);
            return saved;
        } catch (Exception ex) {
            log.error("Failed to record audit log: action={}, entityType={}, entityId={}, error={}", action, entityType, entityId, ex.getMessage(), ex);
            return null;
        }
    }

    @Transactional(readOnly = true)
    public Page<AuditLogDto.Response> searchAuditLogs(
            String user,
            AuditAction action,
            String entityType,
            Long entityId,
            LocalDateTime startDate,
            LocalDateTime endDate,
            Pageable pageable) {

        Page<AuditLog> page = auditLogRepository.searchAuditLogs(user, action, entityType, entityId, startDate, endDate, pageable);
        return page.map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public AuditLogDto.Response getAuditLogById(Long id) {
        AuditLog auditLog = auditLogRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("AuditLog", "id", id));
        return mapToResponse(auditLog);
    }

    public AuditLogDto.Response mapToResponse(AuditLog log) {
        return AuditLogDto.Response.builder()
                .id(log.getId())
                .user(log.getPerformedBy())
                .action(log.getAction())
                .entityType(log.getEntityName())
                .entityId(log.getEntityId())
                .oldValue(log.getPreviousState())
                .newValue(log.getNewState())
                .ipAddress(log.getIpAddress())
                .createdAt(log.getPerformedAt() != null ? log.getPerformedAt() : log.getCreatedAt())
                .build();
    }

    private String resolveCurrentUsername() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName())) {
                return auth.getName();
            }
        } catch (Exception ignored) {
        }
        return "system";
    }

    private String resolveClientIp() {
        try {
            ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attributes != null) {
                HttpServletRequest request = attributes.getRequest();
                String xForwardedFor = request.getHeader("X-Forwarded-For");
                if (xForwardedFor != null && !xForwardedFor.isBlank()) {
                    return xForwardedFor.split(",")[0].trim();
                }
                return request.getRemoteAddr();
            }
        } catch (Exception ignored) {
        }
        return "127.0.0.1";
    }

    private String sanitizeSensitiveData(String data) {
        if (data == null) {
            return null;
        }
        // Mask passwords, tokens, secrets, credentials
        return data.replaceAll("(?i)(\"?(password|secret|token|credential|currentPassword|newPassword)\"?\\s*[:=]\\s*\"?)([^\",\\s}]+)(\"?)", "$1***MASKED***$4");
    }
}
