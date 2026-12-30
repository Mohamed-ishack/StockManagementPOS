package com.business.stock.controller;

import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.BrandDTO;
import com.business.stock.service.BrandService;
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
@RequestMapping("/api/brands")
public class BrandController {

    private final BrandService brandService;

    public BrandController(BrandService brandService) {
        this.brandService = brandService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<BrandDTO.Response>> createBrand(
            @Valid @RequestBody BrandDTO.CreateRequest request,
            HttpServletRequest httpRequest) {
        BrandDTO.Response response = brandService.createBrand(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Brand created successfully", httpRequest.getRequestURI()));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Page<BrandDTO.Response>>> getBrands(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable,
            HttpServletRequest httpRequest) {
        Page<BrandDTO.Response> page = brandService.getBrands(search, active, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Brands retrieved successfully", httpRequest.getRequestURI()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<BrandDTO.Response>> getBrandById(
            @PathVariable Long id,
            HttpServletRequest httpRequest) {
        BrandDTO.Response response = brandService.getBrandById(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Brand retrieved successfully", httpRequest.getRequestURI()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<BrandDTO.Response>> updateBrand(
            @PathVariable Long id,
            @Valid @RequestBody BrandDTO.UpdateRequest request,
            HttpServletRequest httpRequest) {
        BrandDTO.Response response = brandService.updateBrand(id, request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Brand updated successfully", httpRequest.getRequestURI()));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<BrandDTO.Response>> toggleStatus(
            @PathVariable Long id,
            @RequestParam boolean active,
            HttpServletRequest httpRequest) {
        BrandDTO.Response response = brandService.toggleActive(id, active);
        return ResponseEntity.ok(ApiResponse.ok(response, "Brand status updated", httpRequest.getRequestURI()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<BrandDTO.Response>> deleteOrDeactivateBrand(
            @PathVariable Long id,
            HttpServletRequest httpRequest) {
        BrandDTO.Response response = brandService.deactivateOrDeleteBrand(id);
        String message = Boolean.TRUE.equals(response.getActive()) ? "Brand deleted successfully" : "Brand deactivated successfully";
        return ResponseEntity.ok(ApiResponse.ok(response, message, httpRequest.getRequestURI()));
    }
}
