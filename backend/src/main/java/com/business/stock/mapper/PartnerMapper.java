package com.business.stock.mapper;

import com.business.stock.dto.CustomerDTO;
import com.business.stock.dto.SupplierDTO;
import com.business.stock.entity.Customer;
import com.business.stock.entity.Supplier;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class PartnerMapper {

    // --- Supplier Mapping ---
    public Supplier toSupplierEntity(SupplierDTO.CreateRequest request) {
        return Supplier.builder()
                .name(request.getName().trim())
                .companyName(request.getCompanyName() != null ? request.getCompanyName().trim() : null)
                .phone(request.getPhone().trim())
                .email(request.getEmail() != null ? request.getEmail().trim() : null)
                .address(request.getAddress())
                .city(request.getCity() != null ? request.getCity().trim() : null)
                .state(request.getState() != null ? request.getState().trim() : null)
                .pincode(request.getPincode() != null ? request.getPincode().trim() : null)
                .gstNumber(request.getGstNumber() != null ? request.getGstNumber().trim() : null)
                .openingBalance(request.getOpeningBalance() != null ? request.getOpeningBalance() : BigDecimal.ZERO)
                .currentBalance(request.getOpeningBalance() != null ? request.getOpeningBalance() : BigDecimal.ZERO)
                .active(request.getActive() != null ? request.getActive() : true)
                .build();
    }

    public void updateSupplierEntity(Supplier supplier, SupplierDTO.UpdateRequest request) {
        supplier.setName(request.getName().trim());
        supplier.setCompanyName(request.getCompanyName() != null ? request.getCompanyName().trim() : null);
        supplier.setPhone(request.getPhone().trim());
        supplier.setEmail(request.getEmail() != null ? request.getEmail().trim() : null);
        supplier.setAddress(request.getAddress());
        supplier.setCity(request.getCity() != null ? request.getCity().trim() : null);
        supplier.setState(request.getState() != null ? request.getState().trim() : null);
        supplier.setPincode(request.getPincode() != null ? request.getPincode().trim() : null);
        supplier.setGstNumber(request.getGstNumber() != null ? request.getGstNumber().trim() : null);
        if (request.getActive() != null) {
            supplier.setActive(request.getActive());
        }
    }

    public SupplierDTO.Response toSupplierResponse(
            Supplier supplier,
            BigDecimal totalPurchases,
            BigDecimal totalPaid,
            BigDecimal totalReturns,
            BigDecimal currentBalance,
            long purchaseCount) {
        if (supplier == null) return null;

        return SupplierDTO.Response.builder()
                .id(supplier.getId())
                .name(supplier.getName())
                .companyName(supplier.getCompanyName())
                .phone(supplier.getPhone())
                .email(supplier.getEmail())
                .address(supplier.getAddress())
                .city(supplier.getCity())
                .state(supplier.getState())
                .pincode(supplier.getPincode())
                .gstNumber(supplier.getGstNumber())
                .openingBalance(supplier.getOpeningBalance())
                .totalPurchases(totalPurchases)
                .totalPaid(totalPaid)
                .totalReturns(totalReturns)
                .currentBalance(currentBalance)
                .active(supplier.getActive())
                .purchaseCount(purchaseCount)
                .createdAt(supplier.getCreatedAt())
                .updatedAt(supplier.getUpdatedAt())
                .build();
    }

    // --- Customer Mapping ---
    public Customer toCustomerEntity(CustomerDTO.CreateRequest request) {
        return Customer.builder()
                .name(request.getName().trim())
                .phone(request.getPhone().trim())
                .email(request.getEmail() != null ? request.getEmail().trim() : null)
                .address(request.getAddress())
                .city(request.getCity() != null ? request.getCity().trim() : null)
                .state(request.getState() != null ? request.getState().trim() : null)
                .pincode(request.getPincode() != null ? request.getPincode().trim() : null)
                .gstNumber(request.getGstNumber() != null ? request.getGstNumber().trim() : null)
                .creditLimit(request.getCreditLimit() != null ? request.getCreditLimit() : BigDecimal.ZERO)
                .openingBalance(request.getOpeningBalance() != null ? request.getOpeningBalance() : BigDecimal.ZERO)
                .currentBalance(request.getOpeningBalance() != null ? request.getOpeningBalance() : BigDecimal.ZERO)
                .active(request.getActive() != null ? request.getActive() : true)
                .build();
    }

    public void updateCustomerEntity(Customer customer, CustomerDTO.UpdateRequest request) {
        customer.setName(request.getName().trim());
        customer.setPhone(request.getPhone().trim());
        customer.setEmail(request.getEmail() != null ? request.getEmail().trim() : null);
        customer.setAddress(request.getAddress());
        customer.setCity(request.getCity() != null ? request.getCity().trim() : null);
        customer.setState(request.getState() != null ? request.getState().trim() : null);
        customer.setPincode(request.getPincode() != null ? request.getPincode().trim() : null);
        customer.setGstNumber(request.getGstNumber() != null ? request.getGstNumber().trim() : null);
        if (request.getCreditLimit() != null) {
            customer.setCreditLimit(request.getCreditLimit());
        }
        if (request.getActive() != null) {
            customer.setActive(request.getActive());
        }
    }

    public CustomerDTO.Response toCustomerResponse(
            Customer customer,
            BigDecimal totalSales,
            BigDecimal totalPaid,
            BigDecimal totalReturns,
            BigDecimal currentBalance,
            long saleCount) {
        if (customer == null) return null;

        return CustomerDTO.Response.builder()
                .id(customer.getId())
                .name(customer.getName())
                .phone(customer.getPhone())
                .email(customer.getEmail())
                .address(customer.getAddress())
                .city(customer.getCity())
                .state(customer.getState())
                .pincode(customer.getPincode())
                .gstNumber(customer.getGstNumber())
                .creditLimit(customer.getCreditLimit())
                .openingBalance(customer.getOpeningBalance())
                .totalSales(totalSales)
                .totalPaid(totalPaid)
                .totalReturns(totalReturns)
                .currentBalance(currentBalance)
                .active(customer.getActive())
                .saleCount(saleCount)
                .createdAt(customer.getCreatedAt())
                .updatedAt(customer.getUpdatedAt())
                .build();
    }
}
