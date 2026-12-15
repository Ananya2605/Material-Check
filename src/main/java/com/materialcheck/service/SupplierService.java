package com.materialcheck.service;

import com.materialcheck.model.Supplier;
import com.materialcheck.repository.SupplierRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SupplierService {

    private final SupplierRepository supplierRepository;


    public SupplierService(
            SupplierRepository supplierRepository
    ) {
        this.supplierRepository =
                supplierRepository;
    }


    public List<Supplier> search(
            String part,
            String city
    ) {

        if (part != null &&
                !part.isBlank() &&
                city != null &&
                !city.isBlank()) {

            return supplierRepository
                    .findByPartTypeIgnoreCaseAndCityIgnoreCase(
                            part.trim(),
                            city.trim()
                    );
        }


        if (city != null &&
                !city.isBlank()) {

            return supplierRepository
                    .findByCityIgnoreCase(
                            city.trim()
                    );
        }


        if (part != null &&
                !part.isBlank()) {

            return supplierRepository
                    .findByPartTypeIgnoreCase(
                            part.trim()
                    );
        }


        return supplierRepository.findAll();
    }


    public Supplier getById(Long id) {

        return supplierRepository
                .findById(id)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Supplier not found"
                        )
                );
    }
}