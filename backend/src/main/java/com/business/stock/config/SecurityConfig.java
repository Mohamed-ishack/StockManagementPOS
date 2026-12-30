package com.business.stock.config;

import com.business.stock.security.JwtAccessDeniedHandler;
import com.business.stock.security.JwtAuthenticationEntryPoint;
import com.business.stock.security.JwtAuthenticationFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.HeadersConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfigurationSource;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    private final JwtAuthenticationEntryPoint unauthorizedHandler;
    private final JwtAccessDeniedHandler accessDeniedHandler;
    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final CorsConfigurationSource corsConfigurationSource;

    public SecurityConfig(JwtAuthenticationEntryPoint unauthorizedHandler,
                          JwtAccessDeniedHandler accessDeniedHandler,
                          JwtAuthenticationFilter jwtAuthenticationFilter,
                          CorsConfigurationSource corsConfigurationSource) {
        this.unauthorizedHandler = unauthorizedHandler;
        this.accessDeniedHandler = accessDeniedHandler;
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.corsConfigurationSource = corsConfigurationSource;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration authConfig) throws Exception {
        return authConfig.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .csrf(AbstractHttpConfigurer::disable)
                .headers(headers -> headers
                        .frameOptions(HeadersConfigurer.FrameOptionsConfig::deny)
                        .contentTypeOptions(Customizer.withDefaults())
                )
                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint(unauthorizedHandler)
                        .accessDeniedHandler(accessDeniedHandler)
                )
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // Public Endpoints & CORS Preflight
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/api/health", "/api/v1/health").permitAll()
                        .requestMatchers("/api/auth/login", "/api/auth/register",
                                         "/api/v1/auth/login", "/api/v1/auth/register").permitAll()

                        // Authenticated User Profile Endpoints
                        .requestMatchers("/api/auth/me", "/api/auth/change-password", "/api/auth/logout",
                                         "/api/v1/auth/me", "/api/v1/auth/change-password", "/api/v1/auth/logout").authenticated()

                        // Role-Based Access Controls for Business Modules
                        // 1. Administration & Sensitive Audit (ADMIN only)
                        .requestMatchers("/api/users/**", "/api/v1/users/**",
                                         "/api/roles/**", "/api/v1/roles/**",
                                         "/api/audit-logs/**", "/api/v1/audit-logs/**")
                        .hasRole("ADMIN")

                        // 2. Settings: Reads open to authenticated staff/cashiers, mutations strictly ADMIN
                        .requestMatchers(HttpMethod.PUT, "/api/settings", "/api/settings/**", "/api/v1/settings", "/api/v1/settings/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/settings", "/api/settings/**", "/api/v1/settings", "/api/v1/settings/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/settings", "/api/settings/**", "/api/v1/settings", "/api/v1/settings/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/settings", "/api/settings/**", "/api/v1/settings", "/api/v1/settings/**").hasAnyRole("ADMIN", "MANAGER", "STAFF", "CASHIER")

                        // 3. Employee Attendance Self-Service (must precede /api/attendance/**)
                        .requestMatchers("/api/attendance/me", "/api/attendance/me/**",
                                         "/api/v1/attendance/me", "/api/v1/attendance/me/**")
                        .hasAnyRole("ADMIN", "MANAGER", "STAFF", "CASHIER")

                        // 4. Purchases, Suppliers, Expenses, Reports, Employees & Attendance (ADMIN, MANAGER)
                        .requestMatchers(
                                "/api/purchases", "/api/purchases/**", "/api/v1/purchases", "/api/v1/purchases/**",
                                "/api/suppliers", "/api/suppliers/**", "/api/v1/suppliers", "/api/v1/suppliers/**",
                                "/api/expenses", "/api/expenses/**", "/api/v1/expenses", "/api/v1/expenses/**",
                                "/api/reports", "/api/reports/**", "/api/v1/reports", "/api/v1/reports/**",
                                "/api/employees", "/api/employees/**", "/api/v1/employees", "/api/v1/employees/**",
                                "/api/attendance", "/api/attendance/**", "/api/v1/attendance", "/api/v1/attendance/**"
                        ).hasAnyRole("ADMIN", "MANAGER")

                        // 4. Products & Stock: Catalog reads allowed for CASHIER (for POS), mutations for ADMIN, MANAGER, STAFF
                        .requestMatchers(HttpMethod.GET,
                                "/api/products", "/api/products/**", "/api/v1/products", "/api/v1/products/**",
                                "/api/categories", "/api/categories/**", "/api/v1/categories", "/api/v1/categories/**",
                                "/api/brands", "/api/brands/**", "/api/v1/brands", "/api/v1/brands/**",
                                "/api/units", "/api/units/**", "/api/v1/units", "/api/v1/units/**",
                                "/api/stock", "/api/stock/**", "/api/v1/stock", "/api/v1/stock/**",
                                "/api/stocks", "/api/stocks/**", "/api/v1/stocks", "/api/v1/stocks/**",
                                "/api/stock-movements", "/api/stock-movements/**", "/api/v1/stock-movements", "/api/v1/stock-movements/**"
                        ).hasAnyRole("ADMIN", "MANAGER", "STAFF", "CASHIER")
                        .requestMatchers(
                                "/api/products", "/api/products/**", "/api/v1/products", "/api/v1/products/**",
                                "/api/categories", "/api/categories/**", "/api/v1/categories", "/api/v1/categories/**",
                                "/api/brands", "/api/brands/**", "/api/v1/brands", "/api/v1/brands/**",
                                "/api/units", "/api/units/**", "/api/v1/units", "/api/v1/units/**",
                                "/api/stock", "/api/stock/**", "/api/v1/stock", "/api/v1/stock/**",
                                "/api/stocks", "/api/stocks/**", "/api/v1/stocks", "/api/v1/stocks/**",
                                "/api/stock-movements", "/api/stock-movements/**", "/api/v1/stock-movements", "/api/v1/stock-movements/**"
                        ).hasAnyRole("ADMIN", "MANAGER", "STAFF")

                        // 5. Customers & Sales & Returns (ADMIN, MANAGER, STAFF, CASHIER)
                        .requestMatchers(
                                "/api/customers", "/api/customers/**", "/api/v1/customers", "/api/v1/customers/**",
                                "/api/sales", "/api/sales/**", "/api/v1/sales", "/api/v1/sales/**",
                                "/api/returns", "/api/returns/**", "/api/v1/returns", "/api/v1/returns/**",
                                "/api/sales-returns", "/api/sales-returns/**", "/api/v1/sales-returns", "/api/sales-returns/**"
                        ).hasAnyRole("ADMIN", "MANAGER", "STAFF", "CASHIER")

                        // 6. Payments, Razorpay & Dashboard (ADMIN, MANAGER, STAFF, CASHIER)
                        .requestMatchers("/api/payments", "/api/payments/**", "/api/v1/payments", "/api/v1/payments/**",
                                         "/api/razorpay", "/api/razorpay/**", "/api/v1/razorpay", "/api/v1/razorpay/**",
                                         "/api/dashboard", "/api/dashboard/**", "/api/v1/dashboard", "/api/v1/dashboard/**")
                        .hasAnyRole("ADMIN", "MANAGER", "STAFF", "CASHIER")

                        // All other APIs require authentication
                        .anyRequest().authenticated()
                );

        http.addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
