package com.business.stock.service;

import com.business.stock.dto.CategoryDTO;
import com.business.stock.entity.Category;
import com.business.stock.exception.BusinessRuleException;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.mapper.MasterDataMapper;
import com.business.stock.repository.CategoryRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final MasterDataMapper mapper;

    public CategoryService(CategoryRepository categoryRepository,
                           MasterDataMapper mapper) {
        this.categoryRepository = categoryRepository;
        this.mapper = mapper;
    }

    @Transactional
    public CategoryDTO.Response createCategory(CategoryDTO.CreateRequest request) {
        log.info("Creating category: {}", request.getName());
        if (categoryRepository.existsByName(request.getName().trim())) {
            throw new DuplicateResourceException("Category", "name", request.getName());
        }

        Category parent = null;
        if (request.getParentId() != null) {
            parent = categoryRepository.findById(request.getParentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Parent Category", "id", request.getParentId()));
        }

        Category category = mapper.toCategoryEntity(request, parent);
        Category saved = categoryRepository.save(category);
        return mapper.toCategoryResponse(saved, 0L);
    }

    @Transactional
    public CategoryDTO.Response updateCategory(Long id, CategoryDTO.UpdateRequest request) {
        log.info("Updating category id: {}", id);
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", id));

        if (!category.getName().equalsIgnoreCase(request.getName().trim())) {
            if (categoryRepository.existsByName(request.getName().trim())) {
                throw new DuplicateResourceException("Category", "name", request.getName());
            }
        }

        Category parent = null;
        if (request.getParentId() != null) {
            if (request.getParentId().equals(id)) {
                throw new BusinessRuleException("A category cannot be its own parent");
            }
            parent = categoryRepository.findById(request.getParentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Parent Category", "id", request.getParentId()));
        }

        mapper.updateCategoryEntity(category, request, parent);
        Category updated = categoryRepository.save(category);
        long productCount = categoryRepository.countProductsByCategoryId(id);
        return mapper.toCategoryResponse(updated, productCount);
    }

    @Transactional(readOnly = true)
    public CategoryDTO.Response getCategoryById(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", id));
        long productCount = categoryRepository.countProductsByCategoryId(id);
        return mapper.toCategoryResponse(category, productCount);
    }

    @Transactional(readOnly = true)
    public Page<CategoryDTO.Response> getCategories(String search, Boolean active, Pageable pageable) {
        Page<Category> page = categoryRepository.searchCategories(search, active, pageable);
        return page.map(c -> {
            long productCount = categoryRepository.countProductsByCategoryId(c.getId());
            return mapper.toCategoryResponse(c, productCount);
        });
    }

    @Transactional
    public CategoryDTO.Response toggleActive(Long id, boolean active) {
        log.info("Setting active={} for category id: {}", active, id);
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", id));

        category.setActive(active);
        Category saved = categoryRepository.save(category);
        long productCount = categoryRepository.countProductsByCategoryId(id);
        return mapper.toCategoryResponse(saved, productCount);
    }

    @Transactional
    public CategoryDTO.Response deactivateOrDeleteCategory(Long id) {
        log.info("Request to delete or deactivate category id: {}", id);
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", id));

        long productCount = categoryRepository.countProductsByCategoryId(id);
        long childCount = categoryRepository.countChildCategories(id);

        if (productCount > 0 || childCount > 0) {
            log.info("Category id {} has associated products ({}) or children ({}). Soft deactivating.", id, productCount, childCount);
            category.setActive(false);
            Category saved = categoryRepository.save(category);
            return mapper.toCategoryResponse(saved, productCount);
        } else {
            log.info("Category id {} has no dependencies. Deleting permanently.", id);
            categoryRepository.delete(category);
            return mapper.toCategoryResponse(category, 0L);
        }
    }
}
