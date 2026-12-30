package com.business.stock.service;

import com.business.stock.common.enums.AuditAction;
import com.business.stock.dto.UserDTO;
import com.business.stock.entity.Role;
import com.business.stock.entity.User;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.mapper.UserMapper;
import com.business.stock.repository.RoleRepository;
import com.business.stock.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Slf4j
@Service
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;
    private final AuditLogService auditLogService;

    public UserService(UserRepository userRepository,
                       RoleRepository roleRepository,
                       PasswordEncoder passwordEncoder,
                       UserMapper userMapper,
                       AuditLogService auditLogService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.userMapper = userMapper;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public Page<UserDTO.Response> getUsers(String search, Boolean active, String role, Pageable pageable) {
        String trimmedSearch = (search != null && !search.isBlank()) ? search.trim() : null;
        String trimmedRole = (role != null && !role.isBlank()) ? role.trim() : null;
        Page<User> page = userRepository.searchUsers(trimmedSearch, active, trimmedRole, pageable);
        return page.map(userMapper::toUserDtoResponse);
    }

    @Transactional(readOnly = true)
    public UserDTO.Response getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        return userMapper.toUserDtoResponse(user);
    }

    @Transactional(readOnly = true)
    public List<UserDTO.RoleResponse> getAllRoles() {
        return roleRepository.findAllByOrderByDisplayNameAsc().stream()
                .map(userMapper::toRoleResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getUserMetrics() {
        long total = userRepository.count();
        long active = userRepository.countByActiveTrue();
        long inactive = userRepository.countByActiveFalse();
        long admins = userRepository.countAdminUsers();
        long managers = userRepository.countManagerUsers();
        long staff = userRepository.countStaffAndCashierUsers();

        Map<String, Object> metrics = new HashMap<>();
        metrics.put("total", total);
        metrics.put("active", active);
        metrics.put("inactive", inactive);
        metrics.put("admins", admins);
        metrics.put("managers", managers);
        metrics.put("staff", staff);
        return metrics;
    }

    @Transactional
    public UserDTO.Response createUser(UserDTO.CreateRequest request) {
        log.info("Creating user: username={}, email={}", request.getUsername(), request.getEmail());

        if (userRepository.existsByUsername(request.getUsername().trim())) {
            throw new DuplicateResourceException("User", "username", request.getUsername().trim());
        }
        if (userRepository.existsByEmail(request.getEmail().trim())) {
            throw new DuplicateResourceException("User", "email", request.getEmail().trim());
        }

        if (request.getPassword() == null || request.getPassword().length() < 6) {
            throw new BusinessRuleException("Password must be at least 6 characters long.");
        }

        Set<Role> roles = resolveRoles(request.getRoles());

        User user = User.builder()
                .username(request.getUsername().trim())
                .email(request.getEmail().trim())
                .password(passwordEncoder.encode(request.getPassword()))
                .firstName(request.getFirstName().trim())
                .lastName(request.getLastName().trim())
                .phoneNumber(request.getPhoneNumber() != null ? request.getPhoneNumber().trim() : null)
                .active(request.getActive() != null ? request.getActive() : true)
                .superAdmin(false)
                .roles(roles)
                .build();

        User saved = userRepository.save(user);
        auditLogService.log(AuditAction.CREATE, "USER", saved.getId(), saved.getUsername(), "Staff account created");
        return userMapper.toUserDtoResponse(saved);
    }

    @Transactional
    public UserDTO.Response updateUser(Long id, UserDTO.UpdateRequest request) {
        log.info("Updating user id: {}", id);

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));

        if (!user.getEmail().equalsIgnoreCase(request.getEmail().trim())) {
            if (userRepository.existsByEmail(request.getEmail().trim())) {
                throw new DuplicateResourceException("User", "email", request.getEmail().trim());
            }
            user.setEmail(request.getEmail().trim());
        }

        user.setFirstName(request.getFirstName().trim());
        user.setLastName(request.getLastName().trim());
        user.setPhoneNumber(request.getPhoneNumber() != null ? request.getPhoneNumber().trim() : null);

        // Update active status if provided
        if (request.getActive() != null && !request.getActive().equals(user.getActive())) {
            validateDeactivationSafety(user, request.getActive());
            user.setActive(request.getActive());
        }

        // Roles update
        if (request.getRoles() != null && !request.getRoles().isEmpty()) {
            Set<Role> updatedRoles = resolveRoles(request.getRoles());
            if (Boolean.TRUE.equals(user.getSuperAdmin())) {
                // Ensure SuperAdmin never loses ROLE_ADMIN
                Role adminRole = roleRepository.findByName("ROLE_ADMIN")
                        .orElseThrow(() -> new ResourceNotFoundException("Role", "name", "ROLE_ADMIN"));
                updatedRoles.add(adminRole);
            }
            user.setRoles(updatedRoles);
        }

        User updated = userRepository.save(user);
        auditLogService.log(AuditAction.UPDATE, "USER", updated.getId(), updated.getUsername(), "User details updated");
        return userMapper.toUserDtoResponse(updated);
    }

    @Transactional
    public UserDTO.Response toggleActive(Long id, boolean active) {
        log.info("Setting active={} for user id: {}", active, id);

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));

        if (!active) {
            validateDeactivationSafety(user, false);
        }

        user.setActive(active);
        User saved = userRepository.save(user);
        auditLogService.log(AuditAction.USER_CHANGE, "USER", saved.getId(), saved.getUsername(),
                active ? "Staff account activated" : "Staff account deactivated");
        return userMapper.toUserDtoResponse(saved);
    }

    @Transactional
    public void resetPassword(Long id, String newPassword) {
        log.info("Admin password reset for user id: {}", id);

        if (newPassword == null || newPassword.length() < 6) {
            throw new BusinessRuleException("New password must be at least 6 characters long.");
        }

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        auditLogService.log(AuditAction.USER_CHANGE, "USER", user.getId(), user.getUsername(),
                "Password reset by administrator");
    }

    @Transactional
    public void deleteUser(Long id) {
        log.info("Request to permanently delete user id: {}", id);

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));

        if (Boolean.TRUE.equals(user.getSuperAdmin()) || "admin".equalsIgnoreCase(user.getUsername())) {
            throw new BusinessRuleException("The Super Administrator account cannot be deleted.");
        }

        String currentUsername = getCurrentUsername();
        if (user.getUsername().equalsIgnoreCase(currentUsername)) {
            throw new BusinessRuleException("You cannot delete your own account while logged in.");
        }

        boolean isAdmin = user.getRoles().stream().anyMatch(r -> "ROLE_ADMIN".equals(r.getName()));
        if (isAdmin && userRepository.countActiveAdmins() <= 1) {
            throw new BusinessRuleException("Cannot delete the only active Administrator account in the system.");
        }

        Long userId = user.getId();
        String username = user.getUsername();

        user.getRoles().clear();
        userRepository.delete(user);
        userRepository.flush();

        auditLogService.log(AuditAction.DELETE, "USER", userId, username, "User account deleted");
    }

    private void validateDeactivationSafety(User user, boolean targetActive) {
        if (!targetActive) {
            if (Boolean.TRUE.equals(user.getSuperAdmin()) || "admin".equalsIgnoreCase(user.getUsername())) {
                throw new BusinessRuleException("The Super Administrator account cannot be deactivated.");
            }

            String currentUsername = getCurrentUsername();
            if (user.getUsername().equalsIgnoreCase(currentUsername)) {
                throw new BusinessRuleException("You cannot deactivate your own account while logged in.");
            }

            boolean isAdmin = user.getRoles().stream().anyMatch(r -> "ROLE_ADMIN".equals(r.getName()));
            if (isAdmin && userRepository.countActiveAdmins() <= 1) {
                throw new BusinessRuleException("Cannot deactivate the only active Administrator account in the system.");
            }
        }
    }

    private Set<Role> resolveRoles(Set<String> roleNames) {
        if (roleNames == null || roleNames.isEmpty()) {
            throw new BusinessRuleException("At least one role must be assigned to the user.");
        }

        Set<Role> resolvedRoles = new HashSet<>();
        for (String roleName : roleNames) {
            String normalized = roleName.trim().toUpperCase();
            if (!normalized.startsWith("ROLE_")) {
                normalized = "ROLE_" + normalized;
            }
            Role role = roleRepository.findByName(normalized)
                    .orElseThrow(() -> new ResourceNotFoundException("Role", "name", roleName));
            resolvedRoles.add(role);
        }
        return resolvedRoles;
    }

    private String getCurrentUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return (auth != null && auth.isAuthenticated()) ? auth.getName() : "";
    }
}
