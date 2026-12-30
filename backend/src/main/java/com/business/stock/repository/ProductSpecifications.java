package com.business.stock.repository;

import com.business.stock.entity.Product;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;

public class ProductSpecifications {

    public static Specification<Product> filter(
            String search,
            String sku,
            String barcode,
            Long categoryId,
            Long brandId,
            Boolean active) {

        return (root, query, cb) -> {
            if (query != null && Long.class != query.getResultType() && long.class != query.getResultType()) {
                root.fetch("category", jakarta.persistence.criteria.JoinType.LEFT);
                root.fetch("brand", jakarta.persistence.criteria.JoinType.LEFT);
                root.fetch("unit", jakarta.persistence.criteria.JoinType.LEFT);
            }

            List<Predicate> predicates = new ArrayList<>();

            // Generic search across name, SKU, and barcode
            if (StringUtils.hasText(search)) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                Predicate nameMatch = cb.like(cb.lower(root.get("name")), pattern);
                Predicate skuMatch = cb.like(cb.lower(root.get("sku")), pattern);
                Predicate barcodeMatch = cb.like(cb.lower(root.get("barcode")), pattern);
                predicates.add(cb.or(nameMatch, skuMatch, barcodeMatch));
            }

            // Specific SKU match
            if (StringUtils.hasText(sku)) {
                predicates.add(cb.like(cb.lower(root.get("sku")), "%" + sku.trim().toLowerCase() + "%"));
            }

            // Specific Barcode match
            if (StringUtils.hasText(barcode)) {
                predicates.add(cb.equal(root.get("barcode"), barcode.trim()));
            }

            // Category filter
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }

            // Brand filter
            if (brandId != null) {
                predicates.add(cb.equal(root.get("brand").get("id"), brandId));
            }

            // Active status filter
            if (active != null) {
                predicates.add(cb.equal(root.get("active"), active));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
