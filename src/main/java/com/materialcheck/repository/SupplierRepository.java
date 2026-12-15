package com.materialcheck.repository;

import com.materialcheck.model.Supplier;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SupplierRepository
        extends JpaRepository<Supplier, Long> {

    List<Supplier> findByPartTypeIgnoreCaseAndCityIgnoreCase(
            String partType,
            String city
    );

    List<Supplier> findByCityIgnoreCase(
            String city
    );

    List<Supplier> findByPartTypeIgnoreCase(
            String partType
    );
}