package com.business.stock.mapper;

import com.business.stock.dto.BrandDTO;
import com.business.stock.dto.CategoryDTO;
import com.business.stock.dto.UnitDTO;
import com.business.stock.entity.Brand;
import com.business.stock.entity.Category;
import com.business.stock.entity.Unit;
import org.springframework.stereotype.Component;

@Component
public class MasterDataMapper {

    // --- Category Mapping ---
    public Category toCategoryEntity(CategoryDTO.CreateRequest request, Category parent) {
        return Category.builder()
                .name(request.getName().trim())
                .description(request.getDescription())
                .parent(parent)
                .active(request.getActive() != null ? request.getActive() : true)
                .build();
    }

    public void updateCategoryEntity(Category category, CategoryDTO.UpdateRequest request, Category parent) {
        category.setName(request.getName().trim());
        category.setDescription(request.getDescription());
        category.setParent(parent);
        if (request.getActive() != null) {
            category.setActive(request.getActive());
        }
    }

    public CategoryDTO.Response toCategoryResponse(Category category, long productCount) {
        if (category == null) return null;
        return CategoryDTO.Response.builder()
                .id(category.getId())
                .name(category.getName())
                .description(category.getDescription())
                .parentId(category.getParent() != null ? category.getParent().getId() : null)
                .parentName(category.getParent() != null ? category.getParent().getName() : null)
                .active(category.getActive())
                .productCount(productCount)
                .createdAt(category.getCreatedAt())
                .updatedAt(category.getUpdatedAt())
                .build();
    }

    // --- Brand Mapping ---
    public Brand toBrandEntity(BrandDTO.CreateRequest request) {
        return Brand.builder()
                .name(request.getName().trim())
                .description(request.getDescription())
                .active(request.getActive() != null ? request.getActive() : true)
                .build();
    }

    public void updateBrandEntity(Brand brand, BrandDTO.UpdateRequest request) {
        brand.setName(request.getName().trim());
        brand.setDescription(request.getDescription());
        if (request.getActive() != null) {
            brand.setActive(request.getActive());
        }
    }

    public BrandDTO.Response toBrandResponse(Brand brand, long productCount) {
        if (brand == null) return null;
        return BrandDTO.Response.builder()
                .id(brand.getId())
                .name(brand.getName())
                .description(brand.getDescription())
                .active(brand.getActive())
                .productCount(productCount)
                .createdAt(brand.getCreatedAt())
                .updatedAt(brand.getUpdatedAt())
                .build();
    }

    // --- Unit Mapping ---
    public Unit toUnitEntity(UnitDTO.CreateRequest request) {
        return Unit.builder()
                .name(request.getName().trim())
                .shortName(request.getShortName().trim().toUpperCase())
                .allowDecimal(request.getAllowDecimal() != null ? request.getAllowDecimal() : false)
                .active(request.getActive() != null ? request.getActive() : true)
                .build();
    }

    public void updateUnitEntity(Unit unit, UnitDTO.UpdateRequest request) {
        unit.setName(request.getName().trim());
        unit.setShortName(request.getShortName().trim().toUpperCase());
        if (request.getAllowDecimal() != null) {
            unit.setAllowDecimal(request.getAllowDecimal());
        }
        if (request.getActive() != null) {
            unit.setActive(request.getActive());
        }
    }

    public UnitDTO.Response toUnitResponse(Unit unit, long productCount) {
        if (unit == null) return null;
        return UnitDTO.Response.builder()
                .id(unit.getId())
                .name(unit.getName())
                .shortName(unit.getShortName())
                .allowDecimal(unit.getAllowDecimal())
                .active(unit.getActive())
                .productCount(productCount)
                .createdAt(unit.getCreatedAt())
                .updatedAt(unit.getUpdatedAt())
                .build();
    }
}
