package com.business.stock.controller;

import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.UnitDTO;
import com.business.stock.service.UnitService;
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
@RequestMapping("/api/units")
public class UnitController {

    private final UnitService unitService;

    public UnitController(UnitService unitService) {
        this.unitService = unitService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UnitDTO.Response>> createUnit(
            @Valid @RequestBody UnitDTO.CreateRequest request,
            HttpServletRequest httpRequest) {
        UnitDTO.Response response = unitService.createUnit(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Unit created successfully", httpRequest.getRequestURI()));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Page<UnitDTO.Response>>> getUnits(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable,
            HttpServletRequest httpRequest) {
        Page<UnitDTO.Response> page = unitService.getUnits(search, active, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Units retrieved successfully", httpRequest.getRequestURI()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UnitDTO.Response>> getUnitById(
            @PathVariable Long id,
            HttpServletRequest httpRequest) {
        UnitDTO.Response response = unitService.getUnitById(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Unit retrieved successfully", httpRequest.getRequestURI()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UnitDTO.Response>> updateUnit(
            @PathVariable Long id,
            @Valid @RequestBody UnitDTO.UpdateRequest request,
            HttpServletRequest httpRequest) {
        UnitDTO.Response response = unitService.updateUnit(id, request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Unit updated successfully", httpRequest.getRequestURI()));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<UnitDTO.Response>> toggleStatus(
            @PathVariable Long id,
            @RequestParam boolean active,
            HttpServletRequest httpRequest) {
        UnitDTO.Response response = unitService.toggleActive(id, active);
        return ResponseEntity.ok(ApiResponse.ok(response, "Unit status updated", httpRequest.getRequestURI()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<UnitDTO.Response>> deleteOrDeactivateUnit(
            @PathVariable Long id,
            HttpServletRequest httpRequest) {
        UnitDTO.Response response = unitService.deactivateOrDeleteUnit(id);
        String message = Boolean.TRUE.equals(response.getActive()) ? "Unit deleted successfully" : "Unit deactivated successfully";
        return ResponseEntity.ok(ApiResponse.ok(response, message, httpRequest.getRequestURI()));
    }
}
