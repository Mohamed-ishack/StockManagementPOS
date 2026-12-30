package com.business.stock.mapper;

import com.business.stock.dto.ProductCreateRequest;
import com.business.stock.dto.ProductResponse;
import com.business.stock.dto.ProductUpdateRequest;
import com.business.stock.entity.Brand;
import com.business.stock.entity.Category;
import com.business.stock.entity.Product;
import com.business.stock.entity.Unit;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class ProductMapper {

    public Product toEntity(ProductCreateRequest request, Category category, Brand brand, Unit unit) {
        return Product.builder()
                .sku(request.getSku().trim())
                .barcode(request.getBarcode() != null && !request.getBarcode().isBlank() ? request.getBarcode().trim() : null)
                .name(request.getName().trim())
                .description(request.getDescription())
                .category(category)
                .brand(brand)
                .unit(unit)
                .purchasePrice(request.getPurchasePrice())
                .sellingPrice(request.getSellingPrice())
                .taxPercentage(request.getTaxPercentage())
                .minimumStock(request.getMinimumStock())
                .active(request.getActive() != null ? request.getActive() : true)
                .imageUrl(request.getImageUrl())
                .build();
    }

    public void updateEntityFromRequest(Product product, ProductUpdateRequest request, Category category, Brand brand, Unit unit) {
        if (request.getSku() != null && !request.getSku().isBlank()) {
            product.setSku(request.getSku().trim());
        }
        product.setBarcode(request.getBarcode() != null && !request.getBarcode().isBlank() ? request.getBarcode().trim() : null);
        product.setName(request.getName().trim());
        product.setDescription(request.getDescription());
        product.setCategory(category);
        product.setBrand(brand);
        product.setUnit(unit);
        product.setPurchasePrice(request.getPurchasePrice());
        product.setSellingPrice(request.getSellingPrice());
        product.setTaxPercentage(request.getTaxPercentage());
        product.setMinimumStock(request.getMinimumStock());
        if (request.getActive() != null) {
            product.setActive(request.getActive());
        }
        product.setImageUrl(request.getImageUrl());
    }

    public ProductResponse toResponse(Product product, BigDecimal currentStock) {
        if (product == null) {
            return null;
        }

        return ProductResponse.builder()
                .id(product.getId())
                .sku(product.getSku())
                .barcode(product.getBarcode())
                .name(product.getName())
                .description(product.getDescription())
                .categoryId(product.getCategory() != null ? product.getCategory().getId() : null)
                .categoryName(product.getCategory() != null ? product.getCategory().getName() : null)
                .brandId(product.getBrand() != null ? product.getBrand().getId() : null)
                .brandName(product.getBrand() != null ? product.getBrand().getName() : null)
                .unitId(product.getUnit() != null ? product.getUnit().getId() : null)
                .unitName(product.getUnit() != null ? product.getUnit().getName() : null)
                .unitShortName(product.getUnit() != null ? product.getUnit().getShortName() : null)
                .purchasePrice(product.getPurchasePrice())
                .sellingPrice(product.getSellingPrice())
                .taxPercentage(product.getTaxPercentage())
                .minimumStock(product.getMinimumStock())
                .active(product.getActive())
                .imageUrl(product.getImageUrl())
                .currentStock(currentStock != null ? currentStock : BigDecimal.ZERO)
                .createdAt(product.getCreatedAt())
                .updatedAt(product.getUpdatedAt())
                .build();
    }
}
