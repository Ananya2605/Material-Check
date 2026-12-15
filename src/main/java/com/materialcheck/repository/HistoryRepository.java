package com.materialcheck.repository;

import com.materialcheck.model.MaterialHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface HistoryRepository extends JpaRepository<MaterialHistory, Long> {
    List<MaterialHistory> findByMaterialIdOrderByRecordedAtAsc(Long materialId);
    void deleteByMaterialId(Long materialId);
}
