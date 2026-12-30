package com.business.stock.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

import java.math.BigDecimal;

@ResponseStatus(HttpStatus.BAD_REQUEST)
public class InsufficientStockException extends BusinessRuleException {

    public InsufficientStockException(String productName, BigDecimal availableStock, BigDecimal requestedStock) {
        super(String.format("Insufficient stock for product '%s'. Available: %s, Requested: %s",
                productName, availableStock, requestedStock));
    }

    public InsufficientStockException(String message) {
        super(message);
    }
}
