package com.materialcheck;

import com.materialcheck.model.AppUser;
import com.materialcheck.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import java.time.LocalDateTime;

/** Creates a demo login for judges: demo@materialcheck.com / demo123 */
@Component
public class DemoUserLoader implements CommandLineRunner {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    public DemoUserLoader(UserRepository users, PasswordEncoder encoder) { this.users = users; this.encoder = encoder; }

    @Override
    public void run(String... args) {
        if (users.findByEmail("demo@materialcheck.com").isPresent()) return;
        AppUser u = new AppUser();
        u.setShopName("Demo Engineering Works"); u.setOwnerName("Demo Owner"); u.setEmail("demo@materialcheck.com");
        u.setPasswordHash(encoder.encode("demo123")); u.setCreatedAt(LocalDateTime.now());
        users.save(u);
    }
}
