package com.business.stock.dto;

import com.business.stock.common.enums.AuditAction;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class AuditLogDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private String user;
        private AuditAction action;
        private String entityType;
        private Long entityId;
        private String oldValue;
        private String newValue;
        private String ipAddress;
        private LocalDateTime createdAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class LogEvent {
        private String user;
        private AuditAction action;
        private String entityType;
        private Long entityId;
        private String oldValue;
        private String newValue;
        private String ipAddress;
    }
}
