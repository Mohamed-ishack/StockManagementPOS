package com.business.stock.config;

import com.business.stock.entity.Brand;
import com.business.stock.entity.Category;
import com.business.stock.entity.Customer;
import com.business.stock.entity.Role;
import com.business.stock.entity.Unit;
import com.business.stock.entity.User;
import com.business.stock.repository.BrandRepository;
import com.business.stock.repository.CategoryRepository;
import com.business.stock.repository.CustomerRepository;
import com.business.stock.repository.RoleRepository;
import com.business.stock.repository.UnitRepository;
import com.business.stock.repository.UserRepository;
import com.business.stock.service.BusinessSettingsService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.util.Set;

@Slf4j
@Configuration
public class DataInitializer implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final UnitRepository unitRepository;
    private final CustomerRepository customerRepository;
    private final BusinessSettingsService businessSettingsService;

    public DataInitializer(RoleRepository roleRepository,
                           UserRepository userRepository,
                           PasswordEncoder passwordEncoder,
                           CategoryRepository categoryRepository,
                           BrandRepository brandRepository,
                           UnitRepository unitRepository,
                           CustomerRepository customerRepository,
                           BusinessSettingsService businessSettingsService) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.categoryRepository = categoryRepository;
        this.brandRepository = brandRepository;
        this.unitRepository = unitRepository;
        this.customerRepository = customerRepository;
        this.businessSettingsService = businessSettingsService;
    }

    @Override
    public void run(String... args) {
        // 1. Roles
        Role adminRole = getOrCreateRole("ROLE_ADMIN", "Administrator", "Full system access");
        Role managerRole = getOrCreateRole("ROLE_MANAGER", "Business Manager", "Operations, purchases, expenses & reports");
        Role staffRole = getOrCreateRole("ROLE_STAFF", "Inventory Staff", "Products, catalog, customers & sales");
        Role cashierRole = getOrCreateRole("ROLE_CASHIER", "Cashier", "Point of sale, customers & payments");

        // 2. Default admin user
        if (!userRepository.existsByUsername("admin")) {
            User admin = User.builder()
                    .username("admin")
                    .email("admin@stockbusiness.com")
                    .password(passwordEncoder.encode("Admin@12345"))
                    .firstName("System")
                    .lastName("Administrator")
                    .phoneNumber("+1-555-0100")
                    .active(true)
                    .superAdmin(true)
                    .roles(Set.of(adminRole))
                    .build();
            userRepository.save(admin);
            log.info("Default administrator account seeded: username='admin'");
        }

        // 3. Default Categories
        if (categoryRepository.count() == 0) {
            categoryRepository.save(Category.builder().name("Electronics").description("Electronic gadgets and devices").active(true).build());
            categoryRepository.save(Category.builder().name("Accessories").description("Computer and mobile accessories").active(true).build());
            categoryRepository.save(Category.builder().name("Office Supplies").description("Stationery and office items").active(true).build());
            log.info("Default categories seeded.");
        }

        // 4. Default Brands
        if (brandRepository.count() == 0) {
            brandRepository.save(Brand.builder().name("Dell").description("Dell Computer Corporation").active(true).build());
            brandRepository.save(Brand.builder().name("Logitech").description("Logitech Peripherals").active(true).build());
            brandRepository.save(Brand.builder().name("Generic").description("Generic Unbranded Items").active(true).build());
            log.info("Default brands seeded.");
        }

        // 5. Default Units
        if (unitRepository.count() == 0) {
            unitRepository.save(Unit.builder().name("Pieces").shortName("PCS").allowDecimal(false).build());
            unitRepository.save(Unit.builder().name("Kilograms").shortName("KG").allowDecimal(true).build());
            unitRepository.save(Unit.builder().name("Boxes").shortName("BOX").allowDecimal(false).build());
            log.info("Default units seeded.");
        }

        // 6. Default Walk-in Customer for POS
        if (!customerRepository.existsByPhone("0000000000")) {
            customerRepository.save(Customer.builder()
                    .name("Walk-in Customer")
                    .phone("0000000000")
                    .creditLimit(BigDecimal.ZERO)
                    .openingBalance(BigDecimal.ZERO)
                    .currentBalance(BigDecimal.ZERO)
                    .active(true)
                    .build());
            log.info("Default Walk-in Customer seeded for POS.");
        }

        // 7. Default Business Settings
        businessSettingsService.getOrCreateSettingsEntity();
        log.info("Default business settings initialized.");
    }

    private Role getOrCreateRole(String name, String displayName, String description) {
        return roleRepository.findByName(name)
                .orElseGet(() -> roleRepository.save(Role.builder()
                        .name(name)
                        .displayName(displayName)
                        .description(description)
                        .system(true)
                        .build()));
    }
}
