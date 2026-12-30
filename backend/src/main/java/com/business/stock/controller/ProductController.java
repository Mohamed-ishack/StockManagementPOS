package com.business.stock.controller;

import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.ProductCreateRequest;
import com.business.stock.dto.ProductResponse;
import com.business.stock.dto.ProductUpdateRequest;
import com.business.stock.service.ProductService;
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
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ProductResponse>> createProduct(
            @Valid @RequestBody ProductCreateRequest request,
            HttpServletRequest httpRequest) {
        ProductResponse response = productService.createProduct(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Product created successfully", httpRequest.getRequestURI()));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Page<ProductResponse>>> getProducts(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String sku,
            @RequestParam(required = false) String barcode,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) Boolean active,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
            HttpServletRequest httpRequest) {
        Page<ProductResponse> page = productService.getProducts(search, sku, barcode, categoryId, brandId, active, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Products retrieved successfully", httpRequest.getRequestURI()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductResponse>> getProductById(
            @PathVariable Long id,
            HttpServletRequest httpRequest) {
        ProductResponse response = productService.getProductById(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Product retrieved successfully", httpRequest.getRequestURI()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductResponse>> updateProduct(
            @PathVariable Long id,
            @Valid @RequestBody ProductUpdateRequest request,
            HttpServletRequest httpRequest) {
        ProductResponse response = productService.updateProduct(id, request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Product updated successfully", httpRequest.getRequestURI()));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<ProductResponse>> toggleStatus(
            @PathVariable Long id,
            @RequestParam boolean active,
            HttpServletRequest httpRequest) {
        ProductResponse response = productService.toggleActive(id, active);
        String message = active ? "Product activated successfully" : "Product deactivated successfully";
        return ResponseEntity.ok(ApiResponse.ok(response, message, httpRequest.getRequestURI()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Void>> deleteProduct(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean force,
            HttpServletRequest httpRequest) {
        productService.deleteProduct(id, force);
        return ResponseEntity.ok(ApiResponse.ok(null, "Product deleted successfully", httpRequest.getRequestURI()));
    }

    @GetMapping("/sku/{sku}")
    public ResponseEntity<ApiResponse<ProductResponse>> getProductBySku(
            @PathVariable String sku,
            HttpServletRequest httpRequest) {
        ProductResponse response = productService.getProductBySku(sku);
        return ResponseEntity.ok(ApiResponse.ok(response, "Product retrieved by SKU", httpRequest.getRequestURI()));
    }

    @GetMapping("/barcode/{barcode}")
    public ResponseEntity<ApiResponse<ProductResponse>> getProductByBarcode(
            @PathVariable String barcode,
            HttpServletRequest httpRequest) {
        ProductResponse response = productService.getProductByBarcode(barcode);
        return ResponseEntity.ok(ApiResponse.ok(response, "Product retrieved by barcode", httpRequest.getRequestURI()));
    }
}
