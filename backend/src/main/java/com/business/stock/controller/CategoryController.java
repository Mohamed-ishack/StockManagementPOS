package com.business.stock.controller;

import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.CategoryDTO;
import com.business.stock.service.CategoryService;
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
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CategoryDTO.Response>> createCategory(
            @Valid @RequestBody CategoryDTO.CreateRequest request,
            HttpServletRequest httpRequest) {
        CategoryDTO.Response response = categoryService.createCategory(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Category created successfully", httpRequest.getRequestURI()));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Page<CategoryDTO.Response>>> getCategories(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable,
            HttpServletRequest httpRequest) {
        Page<CategoryDTO.Response> page = categoryService.getCategories(search, active, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Categories retrieved successfully", httpRequest.getRequestURI()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CategoryDTO.Response>> getCategoryById(
            @PathVariable Long id,
            HttpServletRequest httpRequest) {
        CategoryDTO.Response response = categoryService.getCategoryById(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Category retrieved successfully", httpRequest.getRequestURI()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<CategoryDTO.Response>> updateCategory(
            @PathVariable Long id,
            @Valid @RequestBody CategoryDTO.UpdateRequest request,
            HttpServletRequest httpRequest) {
        CategoryDTO.Response response = categoryService.updateCategory(id, request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Category updated successfully", httpRequest.getRequestURI()));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<CategoryDTO.Response>> toggleStatus(
            @PathVariable Long id,
            @RequestParam boolean active,
            HttpServletRequest httpRequest) {
        CategoryDTO.Response response = categoryService.toggleActive(id, active);
        return ResponseEntity.ok(ApiResponse.ok(response, "Category status updated", httpRequest.getRequestURI()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<CategoryDTO.Response>> deleteOrDeactivateCategory(
            @PathVariable Long id,
            HttpServletRequest httpRequest) {
        CategoryDTO.Response response = categoryService.deactivateOrDeleteCategory(id);
        String message = Boolean.TRUE.equals(response.getActive()) ? "Category deleted successfully" : "Category deactivated successfully";
        return ResponseEntity.ok(ApiResponse.ok(response, message, httpRequest.getRequestURI()));
    }
}
