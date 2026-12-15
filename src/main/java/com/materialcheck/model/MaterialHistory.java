package com.materialcheck.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Data @NoArgsConstructor @AllArgsConstructor
@Entity
public class MaterialHistory {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long materialId;
    private int wearPercent;
    private int healthScore;
    private String action;
    private LocalDateTime recordedAt;
}
