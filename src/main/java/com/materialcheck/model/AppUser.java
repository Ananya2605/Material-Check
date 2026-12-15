package com.materialcheck.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
public class AppUser {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String shopName;
    private String ownerName;
    @Column(unique = true, nullable = false) private String email;
    private String passwordHash;
    private String token;
    private LocalDateTime createdAt;
}
