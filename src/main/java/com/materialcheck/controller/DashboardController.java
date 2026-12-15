package com.materialcheck.controller;

import com.materialcheck.model.Material;
import com.materialcheck.repository.MaterialRepository;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {
    private final MaterialRepository repo;
    public DashboardController(MaterialRepository repo) { this.repo = repo; }

    @GetMapping
    public Map<String, Object> get() {
        List<Material> all = repo.findAll().stream().filter(m -> m.getHealthScore() != null).toList();
        LocalDate today = LocalDate.now();
        Map<String, Object> d = new LinkedHashMap<>();
        d.put("total", all.size());
        d.put("avgHealth", (int) Math.round(all.stream().mapToInt(Material::getHealthScore).average().orElse(0)));
        d.put("byAction", all.stream().collect(Collectors.groupingBy(Material::getAction, TreeMap::new, Collectors.counting())));
        d.put("healthByType", all.stream().collect(Collectors.groupingBy(Material::getPartType, TreeMap::new,
                Collectors.averagingInt(Material::getHealthScore))));
        d.put("valueAtRisk", all.stream().mapToDouble(m -> m.getEstimatedCost() == null ? 0 : m.getEstimatedCost()).sum());
        d.put("overdue", all.stream().filter(m -> m.getNextInspection() != null && m.getNextInspection().isBefore(today)).count());
        d.put("attention", all.stream().filter(m -> "CRITICAL".equals(m.getSeverity()) || "HIGH".equals(m.getSeverity()))
                .sorted(Comparator.comparing(Material::getHealthScore)).limit(5).toList());
        return d;
    }
}
