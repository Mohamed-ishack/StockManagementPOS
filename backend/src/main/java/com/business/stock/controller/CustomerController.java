package com.business.stock.controller;

import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.CustomerDTO;
import com.business.stock.dto.SaleDto;
import com.business.stock.service.CustomerService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CustomerDTO.Response>> createCustomer(
            @Valid @RequestBody CustomerDTO.CreateRequest request,
            HttpServletRequest httpRequest) {
        CustomerDTO.Response response = customerService.createCustomer(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Customer created successfully", httpRequest.getRequestURI()));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Page<CustomerDTO.Response>>> getCustomers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable,
            HttpServletRequest httpRequest) {
        Page<CustomerDTO.Response> page = customerService.getCustomers(search, active, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Customers retrieved successfully", httpRequest.getRequestURI()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CustomerDTO.Response>> getCustomerById(
            @PathVariable Long id,
            HttpServletRequest httpRequest) {
        CustomerDTO.Response response = customerService.getCustomerById(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Customer retrieved successfully", httpRequest.getRequestURI()));
    }

    @GetMapping("/{id}/sales")
    public ResponseEntity<ApiResponse<Page<SaleDto.Response>>> getSalesHistory(
            @PathVariable Long id,
            @PageableDefault(size = 20, sort = "saleDate", direction = Sort.Direction.DESC) Pageable pageable,
            HttpServletRequest httpRequest) {
        Page<SaleDto.Response> sales = customerService.getSalesHistory(id, pageable);
        return ResponseEntity.ok(ApiResponse.ok(sales, "Customer sales history retrieved", httpRequest.getRequestURI()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<CustomerDTO.Response>> updateCustomer(
            @PathVariable Long id,
            @Valid @RequestBody CustomerDTO.UpdateRequest request,
            HttpServletRequest httpRequest) {
        CustomerDTO.Response response = customerService.updateCustomer(id, request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Customer updated successfully", httpRequest.getRequestURI()));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<CustomerDTO.Response>> toggleStatus(
            @PathVariable Long id,
            @RequestParam boolean active,
            HttpServletRequest httpRequest) {
        CustomerDTO.Response response = customerService.toggleActive(id, active);
        return ResponseEntity.ok(ApiResponse.ok(response, "Customer status updated", httpRequest.getRequestURI()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Void>> deleteCustomer(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean force,
            HttpServletRequest httpRequest) {
        customerService.deleteCustomer(id, force);
        return ResponseEntity.ok(ApiResponse.ok(null, "Customer deleted successfully", httpRequest.getRequestURI()));
    }
}
