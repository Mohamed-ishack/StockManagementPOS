package com.business.stock.common.enums;

public enum AuditAction {
    LOGIN,
    CREATE,
    UPDATE,
    DELETE,
    SALE,
    PURCHASE,
    SALE_RETURN,
    PURCHASE_RETURN,
    STOCK_ADJUSTMENT,
    PAYMENT,
    EXPENSE,
    ATTENDANCE,
    PASSWORD_CHANGE,
    USER_CHANGE,
    SETTINGS_CHANGE,
    // Retain legacy for backward compatibility if any
    STATUS_CHANGE,
    VOID,
    LOGOUT
}
