package com.business.stock;

import com.business.stock.dto.UserDTO;
import com.business.stock.entity.User;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.repository.UserRepository;
import com.business.stock.service.UserService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.Set;

@SpringBootTest
@Transactional
class UserManagementTests {

    @Autowired
    private UserService userService;

    @Autowired
    private UserRepository userRepository;

    private final String RUN_ID = String.valueOf(System.currentTimeMillis() % 100000);

    @Test
    void shouldCreateAndRetrieveUser() {
        String username = "staff_" + RUN_ID;
        String email = "staff_" + RUN_ID + "@stockbusiness.com";

        UserDTO.CreateRequest request = UserDTO.CreateRequest.builder()
                .username(username)
                .email(email)
                .password("Password@123")
                .firstName("John")
                .lastName("Doe")
                .phoneNumber("+91-9876543210")
                .roles(Set.of("STAFF"))
                .active(true)
                .build();

        UserDTO.Response created = userService.createUser(request);
        Assertions.assertNotNull(created.getId());
        Assertions.assertEquals(username, created.getUsername());
        Assertions.assertEquals(email, created.getEmail());
        Assertions.assertTrue(created.getRoles().contains("ROLE_STAFF"));

        UserDTO.Response retrieved = userService.getUserById(created.getId());
        Assertions.assertEquals("John", retrieved.getFirstName());
        Assertions.assertEquals("Doe", retrieved.getLastName());
    }

    @Test
    void shouldRejectDuplicateUsernameOrEmail() {
        String username = "dup_" + RUN_ID;
        String email = "dup_" + RUN_ID + "@stockbusiness.com";

        UserDTO.CreateRequest request = UserDTO.CreateRequest.builder()
                .username(username)
                .email(email)
                .password("Password@123")
                .firstName("Jane")
                .lastName("Smith")
                .roles(Set.of("CASHIER"))
                .build();
        userService.createUser(request);

        // Duplicate username
        Assertions.assertThrows(DuplicateResourceException.class, () ->
                userService.createUser(UserDTO.CreateRequest.builder()
                        .username(username)
                        .email("another_" + RUN_ID + "@stockbusiness.com")
                        .password("Password@123")
                        .firstName("Other")
                        .lastName("User")
                        .roles(Set.of("CASHIER"))
                        .build()));

        // Duplicate email
        Assertions.assertThrows(DuplicateResourceException.class, () ->
                userService.createUser(UserDTO.CreateRequest.builder()
                        .username("other_" + RUN_ID)
                        .email(email)
                        .password("Password@123")
                        .firstName("Other")
                        .lastName("User")
                        .roles(Set.of("CASHIER"))
                        .build()));
    }

    @Test
    void shouldUpdateUser() {
        String username = "upd_" + RUN_ID;
        UserDTO.CreateRequest request = UserDTO.CreateRequest.builder()
                .username(username)
                .email("upd_" + RUN_ID + "@stockbusiness.com")
                .password("Password@123")
                .firstName("Initial")
                .lastName("Name")
                .roles(Set.of("STAFF"))
                .build();
        UserDTO.Response created = userService.createUser(request);

        UserDTO.UpdateRequest updateRequest = UserDTO.UpdateRequest.builder()
                .email("upd_new_" + RUN_ID + "@stockbusiness.com")
                .firstName("UpdatedFirst")
                .lastName("UpdatedLast")
                .phoneNumber("+91-9988776655")
                .roles(Set.of("ROLE_MANAGER"))
                .active(true)
                .build();

        UserDTO.Response updated = userService.updateUser(created.getId(), updateRequest);
        Assertions.assertEquals("UpdatedFirst", updated.getFirstName());
        Assertions.assertEquals("UpdatedLast", updated.getLastName());
        Assertions.assertTrue(updated.getRoles().contains("ROLE_MANAGER"));
    }

    @Test
    void shouldToggleUserActiveStatus() {
        String username = "toggle_" + RUN_ID;
        UserDTO.CreateRequest request = UserDTO.CreateRequest.builder()
                .username(username)
                .email("toggle_" + RUN_ID + "@stockbusiness.com")
                .password("Password@123")
                .firstName("Toggle")
                .lastName("Test")
                .roles(Set.of("CASHIER"))
                .active(true)
                .build();
        UserDTO.Response created = userService.createUser(request);

        UserDTO.Response deactivated = userService.toggleActive(created.getId(), false);
        Assertions.assertFalse(deactivated.getActive());

        UserDTO.Response reactivated = userService.toggleActive(created.getId(), true);
        Assertions.assertTrue(reactivated.getActive());
    }

    @Test
    void shouldPreventDeactivatingSuperAdmin() {
        User admin = userRepository.findByUsername("admin").orElseThrow();
        Assertions.assertThrows(BusinessRuleException.class, () ->
                userService.toggleActive(admin.getId(), false));
    }

    @Test
    void shouldResetPassword() {
        String username = "pwd_" + RUN_ID;
        UserDTO.CreateRequest request = UserDTO.CreateRequest.builder()
                .username(username)
                .email("pwd_" + RUN_ID + "@stockbusiness.com")
                .password("Password@123")
                .firstName("Pwd")
                .lastName("Test")
                .roles(Set.of("STAFF"))
                .build();
        UserDTO.Response created = userService.createUser(request);

        Assertions.assertDoesNotThrow(() ->
                userService.resetPassword(created.getId(), "NewSecurePassword@123"));
    }

    @Test
    void shouldDeleteUser() {
        String username = "del_" + RUN_ID;
        UserDTO.CreateRequest request = UserDTO.CreateRequest.builder()
                .username(username)
                .email("del_" + RUN_ID + "@stockbusiness.com")
                .password("Password@123")
                .firstName("Del")
                .lastName("Test")
                .roles(Set.of("STAFF"))
                .build();
        UserDTO.Response created = userService.createUser(request);
        Long userId = created.getId();

        Assertions.assertTrue(userRepository.existsById(userId));

        userService.deleteUser(userId);

        Assertions.assertFalse(userRepository.existsById(userId));
    }

    @Test
    void shouldPreventDeletingSuperAdmin() {
        User admin = userRepository.findByUsername("admin").orElseThrow();
        Assertions.assertThrows(BusinessRuleException.class, () ->
                userService.deleteUser(admin.getId()));
    }

    @Test
    void shouldSearchUsersAndReturnMetrics() {
        Page<UserDTO.Response> page = userService.getUsers("admin", true, null, PageRequest.of(0, 10));
        Assertions.assertNotNull(page);
        Assertions.assertTrue(page.getTotalElements() >= 1);

        Map<String, Object> metrics = userService.getUserMetrics();
        Assertions.assertNotNull(metrics);
        Assertions.assertTrue(((Number) metrics.get("total")).longValue() >= 1);
        Assertions.assertTrue(((Number) metrics.get("admins")).longValue() >= 1);
    }
}
