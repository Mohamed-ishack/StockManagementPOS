package com.business.stock;

import com.business.stock.dto.AuthDto;
import com.business.stock.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Set;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class AuthAndSecurityTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    private static final String RUN_ID = String.valueOf(System.currentTimeMillis() % 10000);

    @Test
    @Order(1)
    void healthCheckShouldReturnStatusUp() throws Exception {
        mockMvc.perform(get("/api/health").accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    @Order(2)
    void shouldLoginDefaultAdminSuccessfully() throws Exception {
        AuthDto.LoginRequest loginRequest = AuthDto.LoginRequest.builder()
                .username("admin")
                .password("Admin@12345")
                .build();

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").exists())
                .andExpect(jsonPath("$.data.user.username").value("admin"))
                .andExpect(jsonPath("$.data.user.roles[0]").value("ROLE_ADMIN"));
    }

    @Test
    @Order(3)
    void shouldRegisterNewStaffUser() throws Exception {
        String username = "staffuser_" + RUN_ID;
        String email = "staff_" + RUN_ID + "@stockbusiness.com";

        AuthDto.RegisterRequest registerRequest = AuthDto.RegisterRequest.builder()
                .username(username)
                .email(email)
                .password("Staff@12345")
                .firstName("John")
                .lastName("Staff")
                .roles(Set.of("STAFF"))
                .build();

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").exists())
                .andExpect(jsonPath("$.data.user.username").value(username));
    }

    @Test
    @Order(4)
    void shouldRegisterCashierAndEnforceAuthorizationBoundaries() throws Exception {
        String username = "cashieruser_" + RUN_ID;
        String email = "cashier_" + RUN_ID + "@stockbusiness.com";

        AuthDto.RegisterRequest cashierRequest = AuthDto.RegisterRequest.builder()
                .username(username)
                .email(email)
                .password("Cashier@12345")
                .firstName("Jane")
                .lastName("Cashier")
                .roles(Set.of("CASHIER"))
                .build();

        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(cashierRequest)))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode jsonNode = objectMapper.readTree(result.getResponse().getContentAsString());
        String cashierToken = jsonNode.get("data").get("accessToken").asText();

        // 1. CASHIER CAN access /api/v1/payments/test (200 OK)
        mockMvc.perform(get("/api/v1/payments/test")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.access").value("CASHIER_GRANTED"));

        // 2. CASHIER CANNOT access /api/v1/purchases/test (403 Forbidden)
        mockMvc.perform(get("/api/v1/purchases/test")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isForbidden());

        // 3. CASHIER CANNOT access /api/v1/users/test (403 Forbidden)
        mockMvc.perform(get("/api/v1/users/test")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @Order(5)
    void shouldGetMeAndChangePassword() throws Exception {
        // Login as admin
        AuthDto.LoginRequest login = AuthDto.LoginRequest.builder()
                .username("admin")
                .password("Admin@12345")
                .build();

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(login)))
                .andExpect(status().isOk())
                .andReturn();

        String token = objectMapper.readTree(loginResult.getResponse().getContentAsString())
                .get("data").get("accessToken").asText();

        // Call GET /api/auth/me
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.username").value("admin"));

        // Change password
        AuthDto.ChangePasswordRequest changePass = AuthDto.ChangePasswordRequest.builder()
                .currentPassword("Admin@12345")
                .newPassword("Admin@NewSecurePass1")
                .build();

        mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(changePass)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        // Revert password back for repeatability
        AuthDto.ChangePasswordRequest revertPass = AuthDto.ChangePasswordRequest.builder()
                .currentPassword("Admin@NewSecurePass1")
                .newPassword("Admin@12345")
                .build();

        mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(revertPass)))
                .andExpect(status().isOk());
    }

    @Test
    @Order(6)
    @DisplayName("Security Audit: Block Unauthenticated Privilege Escalation")
    void shouldBlockUnauthenticatedPrivilegeEscalation() throws Exception {
        AuthDto.RegisterRequest exploitRequest = AuthDto.RegisterRequest.builder()
                .username("exploit_admin_" + RUN_ID)
                .email("exploit_" + RUN_ID + "@evil.com")
                .password("Exploit@12345")
                .firstName("Bad")
                .lastName("Actor")
                .roles(Set.of("ROLE_ADMIN"))
                .build();

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(exploitRequest)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Access denied")));

        AuthDto.RegisterRequest exploitManagerRequest = AuthDto.RegisterRequest.builder()
                .username("exploit_manager_" + RUN_ID)
                .email("exploit_manager_" + RUN_ID + "@evil.com")
                .password("Exploit@12345")
                .firstName("Bad")
                .lastName("Manager")
                .roles(Set.of("ROLE_MANAGER"))
                .build();

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(exploitManagerRequest)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Access denied")));
    }

    @Test
    @Order(7)
    @DisplayName("Security Audit: Block Weak Password Registration")
    void shouldBlockWeakPasswordRegistration() throws Exception {
        AuthDto.RegisterRequest weakPassRequest = AuthDto.RegisterRequest.builder()
                .username("weak_user_" + RUN_ID)
                .email("weak_" + RUN_ID + "@stockbusiness.com")
                .password("weak")
                .firstName("Weak")
                .lastName("Pass")
                .roles(Set.of("STAFF"))
                .build();

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(weakPassRequest)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @Order(8)
    @DisplayName("Security Audit: Block Unauthenticated Access to Profile and Password APIs")
    void shouldBlockUnauthenticatedAccessToMeAndChangePassword() throws Exception {
        // Without Authorization header, /api/auth/me should return 401 Unauthorized
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.success").value(false));

        // Without Authorization header, /api/auth/change-password should return 401 Unauthorized
        AuthDto.ChangePasswordRequest req = AuthDto.ChangePasswordRequest.builder()
                .currentPassword("OldPass@123")
                .newPassword("NewPass@1234")
                .build();

        mockMvc.perform(post("/api/auth/change-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @Order(9)
    @DisplayName("Security Audit: AccessDeniedHandler Returns Structured JSON 403")
    void shouldReturnStructuredJsonOnAccessDenied() throws Exception {
        // Cashier token accessing admin-only endpoint
        String username = "audit_cashier_" + RUN_ID;
        AuthDto.RegisterRequest cashierRequest = AuthDto.RegisterRequest.builder()
                .username(username)
                .email("audit_cashier_" + RUN_ID + "@stockbusiness.com")
                .password("Cashier@12345")
                .firstName("Audit")
                .lastName("Cashier")
                .roles(Set.of("CASHIER"))
                .build();

        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(cashierRequest)))
                .andExpect(status().isCreated())
                .andReturn();

        String cashierToken = objectMapper.readTree(result.getResponse().getContentAsString())
                .get("data").get("accessToken").asText();

        mockMvc.perform(get("/api/v1/users/test")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Access Denied")));
    }

    @Test
    @Order(10)
    @DisplayName("Security Audit: Cashier Denied from Deleting Products or Customers")
    void shouldDenyCashierFromProductAndCustomerDeletion() throws Exception {
        // Using Cashier token, attempting to DELETE products or customers must return 403 Forbidden
        String username = "delete_guard_cashier_" + RUN_ID;
        AuthDto.RegisterRequest cashierRequest = AuthDto.RegisterRequest.builder()
                .username(username)
                .email("guard_" + RUN_ID + "@stockbusiness.com")
                .password("Cashier@12345")
                .firstName("Guard")
                .lastName("Cashier")
                .roles(Set.of("CASHIER"))
                .build();

        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(cashierRequest)))
                .andExpect(status().isCreated())
                .andReturn();

        String cashierToken = objectMapper.readTree(result.getResponse().getContentAsString())
                .get("data").get("accessToken").asText();

        // Cashier cannot delete product
        mockMvc.perform(delete("/api/products/999")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isForbidden());

        // Cashier cannot delete customer
        mockMvc.perform(delete("/api/customers/999")
                        .header("Authorization", "Bearer " + cashierToken))
                .andExpect(status().isForbidden());
    }
}
