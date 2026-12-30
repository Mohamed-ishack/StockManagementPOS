package com.business.stock;

import com.business.stock.dto.BrandDTO;
import com.business.stock.dto.CategoryDTO;
import com.business.stock.dto.UnitDTO;
import com.business.stock.entity.Brand;
import com.business.stock.entity.Category;
import com.business.stock.entity.Unit;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.repository.BrandRepository;
import com.business.stock.repository.CategoryRepository;
import com.business.stock.repository.UnitRepository;
import com.business.stock.service.BrandService;
import com.business.stock.service.CategoryService;
import com.business.stock.service.UnitService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class MasterDataServiceTests {

    @Autowired
    private CategoryService categoryService;

    @Autowired
    private BrandService brandService;

    @Autowired
    private UnitService unitService;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private BrandRepository brandRepository;

    @Autowired
    private UnitRepository unitRepository;

    private final String RUN_ID = String.valueOf(System.currentTimeMillis() % 100000);

    // ==========================================
    // CATEGORY SERVICE TESTS
    // ==========================================
    @Test
    void shouldCreateAndRetrieveCategory() {
        String name = "TestCategory_" + RUN_ID;
        CategoryDTO.CreateRequest request = CategoryDTO.CreateRequest.builder()
                .name(name)
                .description("Test Description")
                .active(true)
                .build();

        CategoryDTO.Response created = categoryService.createCategory(request);
        Assertions.assertNotNull(created.getId());
        Assertions.assertEquals(name, created.getName());

        CategoryDTO.Response retrieved = categoryService.getCategoryById(created.getId());
        Assertions.assertEquals(name, retrieved.getName());
    }

    @Test
    void shouldRejectDuplicateCategoryName() {
        String name = "DupCategory_" + RUN_ID;
        CategoryDTO.CreateRequest request = CategoryDTO.CreateRequest.builder()
                .name(name)
                .build();
        categoryService.createCategory(request);

        Assertions.assertThrows(DuplicateResourceException.class, () ->
                categoryService.createCategory(request));
    }

    @Test
    void shouldToggleCategoryActiveStatus() {
        String name = "ToggleCategory_" + RUN_ID;
        CategoryDTO.CreateRequest request = CategoryDTO.CreateRequest.builder().name(name).active(true).build();
        CategoryDTO.Response created = categoryService.createCategory(request);

        CategoryDTO.Response deactivated = categoryService.toggleActive(created.getId(), false);
        Assertions.assertFalse(deactivated.getActive());

        CategoryDTO.Response reactivated = categoryService.toggleActive(created.getId(), true);
        Assertions.assertTrue(reactivated.getActive());
    }

    @Test
    void shouldSearchCategoriesWithPagination() {
        Page<CategoryDTO.Response> page = categoryService.getCategories("Elec", null, PageRequest.of(0, 10));
        Assertions.assertNotNull(page);
    }

    // ==========================================
    // BRAND SERVICE TESTS
    // ==========================================
    @Test
    void shouldCreateAndRetrieveBrand() {
        String name = "TestBrand_" + RUN_ID;
        BrandDTO.CreateRequest request = BrandDTO.CreateRequest.builder()
                .name(name)
                .description("Premium Hardware")
                .active(true)
                .build();

        BrandDTO.Response created = brandService.createBrand(request);
        Assertions.assertNotNull(created.getId());
        Assertions.assertEquals(name, created.getName());

        BrandDTO.Response retrieved = brandService.getBrandById(created.getId());
        Assertions.assertEquals(name, retrieved.getName());
    }

    @Test
    void shouldRejectDuplicateBrandName() {
        String name = "DupBrand_" + RUN_ID;
        BrandDTO.CreateRequest request = BrandDTO.CreateRequest.builder().name(name).build();
        brandService.createBrand(request);

        Assertions.assertThrows(DuplicateResourceException.class, () ->
                brandService.createBrand(request));
    }

    @Test
    void shouldToggleBrandActiveStatus() {
        String name = "ToggleBrand_" + RUN_ID;
        BrandDTO.CreateRequest request = BrandDTO.CreateRequest.builder().name(name).active(true).build();
        BrandDTO.Response created = brandService.createBrand(request);

        BrandDTO.Response toggled = brandService.toggleActive(created.getId(), false);
        Assertions.assertFalse(toggled.getActive());
    }

    // ==========================================
    // UNIT SERVICE TESTS
    // ==========================================
    @Test
    void shouldCreateAndRetrieveUnit() {
        String name = "MetricTon_" + RUN_ID;
        String shortName = "MT" + (RUN_ID.length() > 3 ? RUN_ID.substring(0, 3) : RUN_ID);
        UnitDTO.CreateRequest request = UnitDTO.CreateRequest.builder()
                .name(name)
                .shortName(shortName)
                .allowDecimal(true)
                .active(true)
                .build();

        UnitDTO.Response created = unitService.createUnit(request);
        Assertions.assertNotNull(created.getId());
        Assertions.assertEquals(name, created.getName());
        Assertions.assertEquals(shortName, created.getShortName());
        Assertions.assertTrue(created.getAllowDecimal());

        UnitDTO.Response retrieved = unitService.getUnitById(created.getId());
        Assertions.assertEquals(name, retrieved.getName());
    }

    @Test
    void shouldRejectDuplicateUnitNameOrShortName() {
        String name = "Meters_" + RUN_ID;
        String shortName = "M" + (RUN_ID.length() > 3 ? RUN_ID.substring(0, 3) : RUN_ID);
        UnitDTO.CreateRequest request = UnitDTO.CreateRequest.builder()
                .name(name)
                .shortName(shortName)
                .build();
        unitService.createUnit(request);

        Assertions.assertThrows(DuplicateResourceException.class, () ->
                unitService.createUnit(request));
    }

    @Test
    void shouldToggleUnitActiveStatus() {
        String name = "ToggleUnit_" + RUN_ID;
        String shortName = "TU" + (RUN_ID.length() > 2 ? RUN_ID.substring(0, 2) : RUN_ID);
        UnitDTO.CreateRequest request = UnitDTO.CreateRequest.builder().name(name).shortName(shortName).active(true).build();
        UnitDTO.Response created = unitService.createUnit(request);

        UnitDTO.Response toggled = unitService.toggleActive(created.getId(), false);
        Assertions.assertFalse(toggled.getActive());
    }
}
