package com.business.stock.service;

import com.business.stock.common.enums.AuditAction;
import com.business.stock.dto.AuthDto;
import com.business.stock.entity.Role;
import com.business.stock.entity.User;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.mapper.UserMapper;
import com.business.stock.repository.RoleRepository;
import com.business.stock.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Slf4j
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final UserMapper userMapper;
    private final AuditLogService auditLogService;

    public AuthService(UserRepository userRepository,
                       RoleRepository roleRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       AuthenticationManager authenticationManager,
                       UserMapper userMapper,
                       AuditLogService auditLogService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.userMapper = userMapper;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public AuthDto.AuthResponse register(AuthDto.RegisterRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new DuplicateResourceException("User", "username", request.getUsername());
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("User", "email", request.getEmail());
        }

        validatePasswordStrength(request.getPassword());

        Set<Role> assignedRoles = new HashSet<>();
        if (request.getRoles() != null && !request.getRoles().isEmpty()) {
            boolean requestsElevated = request.getRoles().stream()
                    .anyMatch(r -> r.equalsIgnoreCase("ADMIN") || r.equalsIgnoreCase("ROLE_ADMIN")
                                || r.equalsIgnoreCase("MANAGER") || r.equalsIgnoreCase("ROLE_MANAGER"));
            if (requestsElevated) {
                Authentication currentAuth = SecurityContextHolder.getContext().getAuthentication();
                boolean isCurrentAdmin = currentAuth != null && currentAuth.isAuthenticated() &&
                        currentAuth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
                if (!isCurrentAdmin) {
                    throw new AccessDeniedException("Privilege escalation denied: Only administrators can assign elevated roles (ADMIN, MANAGER).");
                }
            }

            for (String roleName : request.getRoles()) {
                String normalizedRole = roleName.startsWith("ROLE_") ? roleName : "ROLE_" + roleName;
                Role role = roleRepository.findByName(normalizedRole)
                        .orElseThrow(() -> new ResourceNotFoundException("Role", "name", normalizedRole));
                assignedRoles.add(role);
            }
        } else {
            // Default role is STAFF if none specified
            Role defaultRole = roleRepository.findByName("ROLE_STAFF")
                    .orElseGet(() -> roleRepository.save(Role.builder()
                            .name("ROLE_STAFF")
                            .displayName("Staff Member")
                            .description("Default staff role")
                            .system(true)
                            .build()));
            assignedRoles.add(defaultRole);
        }

        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .phoneNumber(request.getPhoneNumber())
                .active(true)
                .superAdmin(false)
                .roles(assignedRoles)
                .build();

        User savedUser = userRepository.save(user);
        log.info("Registered new user with id: {}", savedUser.getId());

        auditLogService.log(AuditAction.USER_CHANGE, "USER", savedUser.getId(), null,
                String.format("Registered user '%s' (%s)", savedUser.getUsername(), savedUser.getEmail()),
                savedUser.getUsername(), null);

        List<String> roleNames = savedUser.getRoles().stream().map(Role::getName).toList();
        String token = jwtService.generateToken(savedUser.getId(), savedUser.getUsername(), roleNames);

        return AuthDto.AuthResponse.builder()
                .accessToken(token)
                .tokenType("Bearer")
                .expiresIn(jwtService.getExpirationMs() / 1000)
                .user(userMapper.toUserResponse(savedUser))
                .build();
    }

    @Transactional(readOnly = true)
    public AuthDto.AuthResponse login(AuthDto.LoginRequest request) {
        // Authenticate credentials via Spring Security AuthenticationManager
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword())
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);

        User user = userRepository.findByUsername(request.getUsername())
                .or(() -> userRepository.findByEmail(request.getUsername()))
                .orElseThrow(() -> new ResourceNotFoundException("User", "username", request.getUsername()));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new BusinessRuleException("User account is inactive. Please contact your administrator.");
        }

        auditLogService.log(AuditAction.LOGIN, "AUTH", user.getId(), null,
                "User logged in successfully", user.getUsername(), null);

        List<String> roleNames = user.getRoles().stream().map(Role::getName).toList();
        String token = jwtService.generateToken(user.getId(), user.getUsername(), roleNames);
        log.info("User {} successfully logged in", user.getUsername());

        return AuthDto.AuthResponse.builder()
                .accessToken(token)
                .tokenType("Bearer")
                .expiresIn(jwtService.getExpirationMs() / 1000)
                .user(userMapper.toUserResponse(user))
                .build();
    }

    @Transactional(readOnly = true)
    public AuthDto.UserResponse getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new BusinessRuleException("No authenticated user found in security context");
        }

        String username = authentication.getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User", "username", username));

        return userMapper.toUserResponse(user);
    }

    @Transactional
    public void changePassword(AuthDto.ChangePasswordRequest request) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new BusinessRuleException("User not authenticated");
        }

        String username = authentication.getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User", "username", username));

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BusinessRuleException("Current password does not match");
        }

        if (request.getCurrentPassword().equals(request.getNewPassword())) {
            throw new BusinessRuleException("New password cannot be the same as current password");
        }

        validatePasswordStrength(request.getNewPassword());

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
        log.info("Password successfully changed for user {}", username);

        auditLogService.log(AuditAction.PASSWORD_CHANGE, "USER", user.getId(),
                "password changed", "password updated", username, null);
    }

    public void logout() {
        SecurityContextHolder.clearContext();
        log.info("User session cleared in security context");
    }

    private void validatePasswordStrength(String password) {
        if (password == null || password.length() < 8) {
            throw new BusinessRuleException("Password must be at least 8 characters in length");
        }
        boolean hasUpper = false;
        boolean hasLower = false;
        boolean hasDigitOrSpecial = false;
        for (char c : password.toCharArray()) {
            if (Character.isUpperCase(c)) hasUpper = true;
            else if (Character.isLowerCase(c)) hasLower = true;
            else hasDigitOrSpecial = true;
        }
        if (!hasUpper || !hasLower || !hasDigitOrSpecial) {
            throw new BusinessRuleException("Password must contain at least one uppercase letter, one lowercase letter, and one number or special character");
        }
    }
}
