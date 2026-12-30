package com.business.stock.repository;

import com.business.stock.entity.Unit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UnitRepository extends JpaRepository<Unit, Long> {

    Optional<Unit> findByName(String name);

    Optional<Unit> findByShortName(String shortName);

    boolean existsByName(String name);

    boolean existsByShortName(String shortName);

    @Query("SELECT u FROM Unit u WHERE " +
           "(:search IS NULL OR LOWER(u.name) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(u.shortName) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "(:active IS NULL OR u.active = :active)")
    Page<Unit> searchUnits(@Param("search") String search, @Param("active") Boolean active, Pageable pageable);

    @Query("SELECT COUNT(p) FROM Product p WHERE p.unit.id = :unitId")
    long countProductsByUnitId(@Param("unitId") Long unitId);
}
