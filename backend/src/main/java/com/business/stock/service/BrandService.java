package com.business.stock.service;

import com.business.stock.dto.BrandDTO;
import com.business.stock.entity.Brand;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.mapper.MasterDataMapper;
import com.business.stock.repository.BrandRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
public class BrandService {

    private final BrandRepository brandRepository;
    private final MasterDataMapper mapper;

    public BrandService(BrandRepository brandRepository,
                        MasterDataMapper mapper) {
        this.brandRepository = brandRepository;
        this.mapper = mapper;
    }

    @Transactional
    public BrandDTO.Response createBrand(BrandDTO.CreateRequest request) {
        log.info("Creating brand: {}", request.getName());
        if (brandRepository.existsByName(request.getName().trim())) {
            throw new DuplicateResourceException("Brand", "name", request.getName());
        }

        Brand brand = mapper.toBrandEntity(request);
        Brand saved = brandRepository.save(brand);
        return mapper.toBrandResponse(saved, 0L);
    }

    @Transactional
    public BrandDTO.Response updateBrand(Long id, BrandDTO.UpdateRequest request) {
        log.info("Updating brand id: {}", id);
        Brand brand = brandRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Brand", "id", id));

        if (!brand.getName().equalsIgnoreCase(request.getName().trim())) {
            if (brandRepository.existsByName(request.getName().trim())) {
                throw new DuplicateResourceException("Brand", "name", request.getName());
            }
        }

        mapper.updateBrandEntity(brand, request);
        Brand updated = brandRepository.save(brand);
        long productCount = brandRepository.countProductsByBrandId(id);
        return mapper.toBrandResponse(updated, productCount);
    }

    @Transactional(readOnly = true)
    public BrandDTO.Response getBrandById(Long id) {
        Brand brand = brandRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Brand", "id", id));
        long productCount = brandRepository.countProductsByBrandId(id);
        return mapper.toBrandResponse(brand, productCount);
    }

    @Transactional(readOnly = true)
    public Page<BrandDTO.Response> getBrands(String search, Boolean active, Pageable pageable) {
        Page<Brand> page = brandRepository.searchBrands(search, active, pageable);
        return page.map(b -> {
            long productCount = brandRepository.countProductsByBrandId(b.getId());
            return mapper.toBrandResponse(b, productCount);
        });
    }

    @Transactional
    public BrandDTO.Response toggleActive(Long id, boolean active) {
        log.info("Setting active={} for brand id: {}", active, id);
        Brand brand = brandRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Brand", "id", id));

        brand.setActive(active);
        Brand saved = brandRepository.save(brand);
        long productCount = brandRepository.countProductsByBrandId(id);
        return mapper.toBrandResponse(saved, productCount);
    }

    @Transactional
    public BrandDTO.Response deactivateOrDeleteBrand(Long id) {
        log.info("Request to delete or deactivate brand id: {}", id);
        Brand brand = brandRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Brand", "id", id));

        long productCount = brandRepository.countProductsByBrandId(id);

        if (productCount > 0) {
            log.info("Brand id {} has associated products ({}). Soft deactivating.", id, productCount);
            brand.setActive(false);
            Brand saved = brandRepository.save(brand);
            return mapper.toBrandResponse(saved, productCount);
        } else {
            log.info("Brand id {} has no dependencies. Deleting permanently.", id);
            brandRepository.delete(brand);
            return mapper.toBrandResponse(brand, 0L);
        }
    }
}
