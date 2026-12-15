package com.materialcheck.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Entity
public class Material {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank private String partType;       // shaft, gear, bearing, bolt, spring
    @NotBlank private String partName;
    private String materialGrade;
    @Min(1) private int quantity = 1;
    private Double hardnessHrc;
    @Min(0) @Max(100) private int wearPercent;
    private String corrosion = "None";       // None, Light, Moderate, Severe
    private boolean crackDetected;
    @Min(0) private int operatingHours;
    private Double unitCost;                 // replacement cost per unit
    private LocalDate lastInspection;
    @Column(length = 1000) private String notes;

    // computed by the engine
    private String action;                   // REPLACE, REPAIR, MONITOR, OK
    private String severity;                 // CRITICAL, HIGH, MEDIUM, LOW, GOOD
    private Integer healthScore;             // 0-100
    private Integer remainingLifeHours;
    private Double estimatedCost;
    private LocalDate nextInspection;
    @Column(length = 3000) private String recommendation;
    private LocalDateTime updatedAt;
}
