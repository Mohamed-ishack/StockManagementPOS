package com.business.stock.controller;

import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.PurchaseDto;
import com.business.stock.dto.SupplierDTO;
import com.business.stock.service.SupplierService;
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
@RequestMapping("/api/suppliers")
public class SupplierController {

    private final SupplierService supplierService;

    public SupplierController(SupplierService supplierService) {
        this.supplierService = supplierService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<SupplierDTO.Response>> createSupplier(
            @Valid @RequestBody SupplierDTO.CreateRequest request,
            HttpServletRequest httpRequest) {
        SupplierDTO.Response response = supplierService.createSupplier(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Supplier created successfully", httpRequest.getRequestURI()));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Page<SupplierDTO.Response>>> getSuppliers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable,
            HttpServletRequest httpRequest) {
        Page<SupplierDTO.Response> page = supplierService.getSuppliers(search, active, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Suppliers retrieved successfully", httpRequest.getRequestURI()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<SupplierDTO.Response>> getSupplierById(
            @PathVariable Long id,
            HttpServletRequest httpRequest) {
        SupplierDTO.Response response = supplierService.getSupplierById(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Supplier retrieved successfully", httpRequest.getRequestURI()));
    }

    @GetMapping("/{id}/purchases")
    public ResponseEntity<ApiResponse<Page<PurchaseDto.Response>>> getPurchaseHistory(
            @PathVariable Long id,
            @PageableDefault(size = 20, sort = "purchaseDate", direction = Sort.Direction.DESC) Pageable pageable,
            HttpServletRequest httpRequest) {
        Page<PurchaseDto.Response> purchases = supplierService.getPurchaseHistory(id, pageable);
        return ResponseEntity.ok(ApiResponse.ok(purchases, "Supplier purchase history retrieved", httpRequest.getRequestURI()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<SupplierDTO.Response>> updateSupplier(
            @PathVariable Long id,
            @Valid @RequestBody SupplierDTO.UpdateRequest request,
            HttpServletRequest httpRequest) {
        SupplierDTO.Response response = supplierService.updateSupplier(id, request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Supplier updated successfully", httpRequest.getRequestURI()));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<SupplierDTO.Response>> toggleStatus(
            @PathVariable Long id,
            @RequestParam boolean active,
            HttpServletRequest httpRequest) {
        SupplierDTO.Response response = supplierService.toggleActive(id, active);
        return ResponseEntity.ok(ApiResponse.ok(response, "Supplier status updated", httpRequest.getRequestURI()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Void>> deleteSupplier(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean force,
            HttpServletRequest httpRequest) {
        supplierService.deleteSupplier(id, force);
        return ResponseEntity.ok(ApiResponse.ok(null, "Supplier deleted successfully", httpRequest.getRequestURI()));
    }
}
