package com.materialcheck.controller;

import com.materialcheck.model.AppUser;
import com.materialcheck.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    record RegisterReq(@NotBlank String shopName, @NotBlank String ownerName, @NotBlank @Email String email,
                       @NotBlank @Size(min = 6) String password) {}
    record LoginReq(@NotBlank String email, @NotBlank String password) {}

    private final UserRepository users;
    private final PasswordEncoder encoder;

    public AuthController(UserRepository users, PasswordEncoder encoder) { this.users = users; this.encoder = encoder; }

    @PostMapping("/register")
    public Map<String, String> register(@Valid @RequestBody RegisterReq r) {
        String email = r.email().trim().toLowerCase();
        if (users.findByEmail(email).isPresent())
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This email is already registered");
        AppUser u = new AppUser();
        u.setShopName(r.shopName().trim()); u.setOwnerName(r.ownerName().trim()); u.setEmail(email);
        u.setPasswordHash(encoder.encode(r.password())); u.setCreatedAt(LocalDateTime.now());
        return session(u);
    }

    @PostMapping("/login")
    public Map<String, String> login(@Valid @RequestBody LoginReq r) {
        AppUser u = users.findByEmail(r.email().trim().toLowerCase())
                .filter(x -> encoder.matches(r.password(), x.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wrong email or password"));
        return session(u);
    }

    @PostMapping("/logout")
    public void logout(@RequestHeader(value = "Authorization", defaultValue = "") String h) {
        String t = h.startsWith("Bearer ") ? h.substring(7) : "";
        users.findByToken(t).ifPresent(u -> { u.setToken(null); users.save(u); });
    }

    private Map<String, String> session(AppUser u) {
        if (u.getToken() == null) u.setToken(UUID.randomUUID().toString());
        users.save(u);
        return Map.of("token", u.getToken(), "shopName", u.getShopName(), "ownerName", u.getOwnerName());
    }
}
