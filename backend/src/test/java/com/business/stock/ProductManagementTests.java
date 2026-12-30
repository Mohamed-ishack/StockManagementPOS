package com.business.stock;

import com.business.stock.common.enums.StockMovementType;
import com.business.stock.dto.AuthDto;
import com.business.stock.dto.ProductCreateRequest;
import com.business.stock.dto.ProductUpdateRequest;
import com.business.stock.entity.Brand;
import com.business.stock.entity.Category;
import com.business.stock.entity.Product;
import com.business.stock.entity.StockMovement;
import com.business.stock.entity.Unit;
import com.business.stock.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class ProductManagementTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private BrandRepository brandRepository;

    @Autowired
    private UnitRepository unitRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private StockMovementRepository stockMovementRepository;

    private String adminToken;
    private Long createdProductId;
    private Category testCategory;
    private Brand testBrand;
    private Unit testUnit;
    private final String RUN_ID = String.valueOf(System.currentTimeMillis() % 100000);
    private String testSku;
    private String testBarcode;

    @BeforeAll
    void init() throws Exception {
        AuthDto.LoginRequest login = AuthDto.LoginRequest.builder()
                .username("admin")
                .password("Admin@12345")
                .build();

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(login)))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode node = objectMapper.readTree(result.getResponse().getContentAsString());
        adminToken = node.get("data").get("accessToken").asText();

        testCategory = categoryRepository.findAll().stream().findFirst().orElseThrow();
        testBrand = brandRepository.findAll().stream().findFirst().orElseThrow();
        testUnit = unitRepository.findAll().stream().findFirst().orElseThrow();

        testSku = "SKU-MOUSE-" + RUN_ID;
        testBarcode = "890" + RUN_ID;
    }

    @Test
    @Order(1)
    void shouldCreateProductSuccessfully() throws Exception {
        ProductCreateRequest request = ProductCreateRequest.builder()
                .sku(testSku)
                .barcode(testBarcode)
                .name("Wireless Optical Mouse")
                .description("Ergonomic 2.4GHz wireless mouse")
                .categoryId(testCategory.getId())
                .brandId(testBrand.getId())
                .unitId(testUnit.getId())
                .purchasePrice(new BigDecimal("15.5000"))
                .sellingPrice(new BigDecimal("29.99"))
                .taxPercentage(new BigDecimal("18.00"))
                .minimumStock(new BigDecimal("5.000"))
                .active(true)
                .build();

        MvcResult result = mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").exists())
                .andExpect(jsonPath("$.data.sku").value(testSku))
                .andExpect(jsonPath("$.data.barcode").value(testBarcode))
                .andExpect(jsonPath("$.data.name").value("Wireless Optical Mouse"))
                .andReturn();

        JsonNode node = objectMapper.readTree(result.getResponse().getContentAsString());
        createdProductId = node.get("data").get("id").asLong();
    }

    @Test
    @Order(2)
    void shouldRejectDuplicateSku() throws Exception {
        ProductCreateRequest request = ProductCreateRequest.builder()
                .sku(testSku) // duplicate
                .barcode("890999" + RUN_ID)
                .name("Another Mouse")
                .categoryId(testCategory.getId())
                .brandId(testBrand.getId())
                .unitId(testUnit.getId())
                .purchasePrice(new BigDecimal("10.0000"))
                .sellingPrice(new BigDecimal("20.00"))
                .taxPercentage(new BigDecimal("18.00"))
                .minimumStock(new BigDecimal("2.000"))
                .build();

        mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @Order(3)
    void shouldGetProductByIdAndSkuAndBarcode() throws Exception {
        // By ID
        mockMvc.perform(get("/api/products/" + createdProductId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sku").value(testSku));

        // By SKU
        mockMvc.perform(get("/api/products/sku/" + testSku)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(createdProductId));

        // By Barcode
        mockMvc.perform(get("/api/products/barcode/" + testBarcode)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(createdProductId));
    }

    @Test
    @Order(4)
    void shouldSearchAndFilterProductsWithPagination() throws Exception {
        mockMvc.perform(get("/api/products")
                        .param("search", "Wireless")
                        .param("page", "0")
                        .param("size", "10")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    @Order(5)
    void shouldUpdateProduct() throws Exception {
        ProductUpdateRequest updateRequest = ProductUpdateRequest.builder()
                .sku(testSku)
                .barcode(testBarcode)
                .name("Wireless Optical Mouse Pro")
                .description("Updated ergonomic 2.4GHz wireless mouse")
                .categoryId(testCategory.getId())
                .brandId(testBrand.getId())
                .unitId(testUnit.getId())
                .purchasePrice(new BigDecimal("16.0000"))
                .sellingPrice(new BigDecimal("32.50"))
                .taxPercentage(new BigDecimal("18.00"))
                .minimumStock(new BigDecimal("8.000"))
                .active(true)
                .build();

        mockMvc.perform(put("/api/products/" + createdProductId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Wireless Optical Mouse Pro"))
                .andExpect(jsonPath("$.data.sellingPrice").value(32.50));
    }

    @Test
    @Order(6)
    @DisplayName("Product Deletion: Delete Product with Stock Movements")
    void shouldDeleteProductWhenStockMovementExists() throws Exception {
        // Simulate a historical stock transaction
        Product product = productRepository.findById(createdProductId).orElseThrow();
        StockMovement movement = StockMovement.builder()
                .product(product)
                .movementType(StockMovementType.OPENING_STOCK)
                .quantity(new BigDecimal("50.000"))
                .referenceType("SYSTEM_INIT")
                .referenceId(1L)
                .previousStock(BigDecimal.ZERO)
                .newStock(new BigDecimal("50.000"))
                .remarks("Initial inventory onboarding")
                .createdBy("admin")
                .build();
        stockMovementRepository.save(movement);

        // Send DELETE /api/products/{id}
        mockMvc.perform(delete("/api/products/" + createdProductId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Product deleted successfully"));

        // Verify product is deleted from DB
        Assertions.assertFalse(productRepository.existsById(createdProductId));
    }
}
