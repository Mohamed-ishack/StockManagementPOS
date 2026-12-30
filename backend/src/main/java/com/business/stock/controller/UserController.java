package com.business.stock.controller;

import com.business.stock.dto.ApiResponse;
import com.business.stock.dto.UserDTO;
import com.business.stock.service.UserService;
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

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Page<UserDTO.Response>>> getUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String role,
            @PageableDefault(size = 20, sort = "username", direction = Sort.Direction.ASC) Pageable pageable,
            HttpServletRequest httpRequest) {
        Page<UserDTO.Response> page = userService.getUsers(search, active, role, pageable);
        return ResponseEntity.ok(ApiResponse.ok(page, "Users retrieved successfully", httpRequest.getRequestURI()));
    }

    @GetMapping("/metrics")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getUserMetrics(HttpServletRequest httpRequest) {
        Map<String, Object> metrics = userService.getUserMetrics();
        return ResponseEntity.ok(ApiResponse.ok(metrics, "User metrics retrieved successfully", httpRequest.getRequestURI()));
    }

    @GetMapping("/roles")
    public ResponseEntity<ApiResponse<List<UserDTO.RoleResponse>>> getAllRoles(HttpServletRequest httpRequest) {
        List<UserDTO.RoleResponse> roles = userService.getAllRoles();
        return ResponseEntity.ok(ApiResponse.ok(roles, "Roles retrieved successfully", httpRequest.getRequestURI()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserDTO.Response>> getUserById(
            @PathVariable Long id,
            HttpServletRequest httpRequest) {
        UserDTO.Response response = userService.getUserById(id);
        return ResponseEntity.ok(ApiResponse.ok(response, "User retrieved successfully", httpRequest.getRequestURI()));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserDTO.Response>> createUser(
            @Valid @RequestBody UserDTO.CreateRequest request,
            HttpServletRequest httpRequest) {
        UserDTO.Response response = userService.createUser(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "User created successfully", httpRequest.getRequestURI()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserDTO.Response>> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserDTO.UpdateRequest request,
            HttpServletRequest httpRequest) {
        UserDTO.Response response = userService.updateUser(id, request);
        return ResponseEntity.ok(ApiResponse.ok(response, "User updated successfully", httpRequest.getRequestURI()));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<UserDTO.Response>> toggleStatus(
            @PathVariable Long id,
            @RequestParam boolean active,
            HttpServletRequest httpRequest) {
        UserDTO.Response response = userService.toggleActive(id, active);
        String message = active ? "User account activated successfully" : "User account deactivated successfully";
        return ResponseEntity.ok(ApiResponse.ok(response, message, httpRequest.getRequestURI()));
    }

    @PatchMapping("/{id}/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @PathVariable Long id,
            @Valid @RequestBody UserDTO.ResetPasswordRequest request,
            HttpServletRequest httpRequest) {
        userService.resetPassword(id, request.getNewPassword());
        return ResponseEntity.ok(ApiResponse.ok(null, "Password reset successfully", httpRequest.getRequestURI()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteUser(
            @PathVariable Long id,
            HttpServletRequest httpRequest) {
        userService.deleteUser(id);
        return ResponseEntity.ok(ApiResponse.ok(null, "User deleted successfully", httpRequest.getRequestURI()));
    }
}
