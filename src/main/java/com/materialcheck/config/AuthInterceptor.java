package com.materialcheck.config;

import com.materialcheck.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/** Protects /api/** (except /api/auth/**). Token comes from the Authorization header or ?token= (used by download links). */
@Component
public class AuthInterceptor implements HandlerInterceptor {
    private final UserRepository users;
    public AuthInterceptor(UserRepository users) { this.users = users; }

    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) throws Exception {
        if ("OPTIONS".equals(req.getMethod())) return true;
        String h = req.getHeader("Authorization");
        String t = (h != null && h.startsWith("Bearer ")) ? h.substring(7) : req.getParameter("token");
        if (t != null && !t.isBlank() && users.findByToken(t).isPresent()) return true;
        res.sendError(401, "Please log in");
        return false;
    }
}
