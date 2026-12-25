package com.pico.security;

import com.github.benmanes.caffeine.cache.*;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.time.Duration;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;

final class TrafficFilter extends OncePerRequestFilter {
    private final Cache<String, WindowLimit> limits = Caffeine.newBuilder()
        .maximumSize(20000).expireAfterAccess(Duration.ofMinutes(16)).build();
    private final boolean account;
    private final AuthLimits shared;

    TrafficFilter(boolean account, AuthLimits shared) {
        this.account = account;
        this.shared = shared;
    }

    @Override protected String getAlreadyFilteredAttributeName() {
        return "pico.traffic." + account;
    }

    @Override protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res,
            FilterChain chain) throws IOException, ServletException {
        String path = req.getServletPath();
        if (path.isEmpty()) path = req.getRequestURI().substring(req.getContextPath().length());
        String key = req.getRemoteAddr();
        int max = 120;
        int minutes = 1;
        boolean credentialRequest = false;
        if (account) {
            if (!(SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken jwt)) {
                chain.doFilter(req,res);
                return;
            }
            key = jwt.getName() + ":" + (path.startsWith("/api/portfolios/")
                ? "portfolios" : path.substring(path.lastIndexOf('/') + 1));
            max = path.equals("/api/users/password") ? 5 : path.endsWith("/history") ? 10 : path.endsWith("/overview") ? 15 : 30;
            credentialRequest = path.equals("/api/users/password") && req.getMethod().equals("PATCH");
        } else if (path.equals("/api/auth/register")) {
            credentialRequest = req.getMethod().equals("POST");
            key += ":register";
            max = 3;
            minutes = 15;
        } else if (path.equals("/api/auth/login")) {
            credentialRequest = req.getMethod().equals("POST");
            key += ":login";
            max = 5;
        }
        long wait = limits.get(key, ignored -> new WindowLimit()).retrySeconds(max, Duration.ofMinutes(minutes));
        if (wait == 0 && credentialRequest) wait = shared.retrySeconds(key, max, minutes);
        if (wait > 0) {
            res.setStatus(429);
            res.setHeader("Retry-After", Long.toString(wait));
            return;
        }
        chain.doFilter(req,res);
    }
}
