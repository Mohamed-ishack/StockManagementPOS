package com.business.stock.service;

import com.business.stock.dto.UnitDTO;
import com.business.stock.entity.Unit;
import com.business.stock.exception.DuplicateResourceException;
import com.business.stock.exception.ResourceNotFoundException;
import com.business.stock.mapper.MasterDataMapper;
import com.business.stock.repository.UnitRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
public class UnitService {

    private final UnitRepository unitRepository;
    private final MasterDataMapper mapper;

    public UnitService(UnitRepository unitRepository,
                       MasterDataMapper mapper) {
        this.unitRepository = unitRepository;
        this.mapper = mapper;
    }

    @Transactional
    public UnitDTO.Response createUnit(UnitDTO.CreateRequest request) {
        log.info("Creating unit: {} ({})", request.getName(), request.getShortName());
        if (unitRepository.existsByName(request.getName().trim())) {
            throw new DuplicateResourceException("Unit", "name", request.getName());
        }
        if (unitRepository.existsByShortName(request.getShortName().trim().toUpperCase())) {
            throw new DuplicateResourceException("Unit", "shortName", request.getShortName());
        }

        Unit unit = mapper.toUnitEntity(request);
        Unit saved = unitRepository.save(unit);
        return mapper.toUnitResponse(saved, 0L);
    }

    @Transactional
    public UnitDTO.Response updateUnit(Long id, UnitDTO.UpdateRequest request) {
        log.info("Updating unit id: {}", id);
        Unit unit = unitRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Unit", "id", id));

        if (!unit.getName().equalsIgnoreCase(request.getName().trim())) {
            if (unitRepository.existsByName(request.getName().trim())) {
                throw new DuplicateResourceException("Unit", "name", request.getName());
            }
        }

        if (!unit.getShortName().equalsIgnoreCase(request.getShortName().trim())) {
            if (unitRepository.existsByShortName(request.getShortName().trim().toUpperCase())) {
                throw new DuplicateResourceException("Unit", "shortName", request.getShortName());
            }
        }

        mapper.updateUnitEntity(unit, request);
        Unit updated = unitRepository.save(unit);
        long productCount = unitRepository.countProductsByUnitId(id);
        return mapper.toUnitResponse(updated, productCount);
    }

    @Transactional(readOnly = true)
    public UnitDTO.Response getUnitById(Long id) {
        Unit unit = unitRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Unit", "id", id));
        long productCount = unitRepository.countProductsByUnitId(id);
        return mapper.toUnitResponse(unit, productCount);
    }

    @Transactional(readOnly = true)
    public Page<UnitDTO.Response> getUnits(String search, Boolean active, Pageable pageable) {
        Page<Unit> page = unitRepository.searchUnits(search, active, pageable);
        return page.map(u -> {
            long productCount = unitRepository.countProductsByUnitId(u.getId());
            return mapper.toUnitResponse(u, productCount);
        });
    }

    @Transactional
    public UnitDTO.Response toggleActive(Long id, boolean active) {
        log.info("Setting active={} for unit id: {}", active, id);
        Unit unit = unitRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Unit", "id", id));

        unit.setActive(active);
        Unit saved = unitRepository.save(unit);
        long productCount = unitRepository.countProductsByUnitId(id);
        return mapper.toUnitResponse(saved, productCount);
    }

    @Transactional
    public UnitDTO.Response deactivateOrDeleteUnit(Long id) {
        log.info("Request to delete or deactivate unit id: {}", id);
        Unit unit = unitRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Unit", "id", id));

        long productCount = unitRepository.countProductsByUnitId(id);

        if (productCount > 0) {
            log.info("Unit id {} has associated products ({}). Soft deactivating.", id, productCount);
            unit.setActive(false);
            Unit saved = unitRepository.save(unit);
            return mapper.toUnitResponse(saved, productCount);
        } else {
            log.info("Unit id {} has no dependencies. Deleting permanently.", id);
            unitRepository.delete(unit);
            return mapper.toUnitResponse(unit, 0L);
        }
    }
}
