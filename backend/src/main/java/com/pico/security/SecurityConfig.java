package com.pico.security;

import java.time.Duration;
import java.util.*;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.web.cors.*;

@Configuration
class SecurityConfig {
    @Bean
    BCryptPasswordEncoder passwords() { return new BCryptPasswordEncoder(12); }

    @Bean
    SecretKey key(@Value("${JWT_SECRET}") String encoded) {
        byte[] bytes = Base64.getDecoder().decode(encoded);
        if (bytes.length < 32) throw new IllegalArgumentException("JWT key too short");
        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    @Bean
    JwtEncoder encoder(SecretKey key) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(key));
    }

    @Bean
    JwtDecoder decoder(SecretKey key, org.springframework.jdbc.core.JdbcTemplate db) {
        var decoder = NimbusJwtDecoder.withSecretKey(key).build();
        var timestamps = new JwtTimestampValidator(Duration.ZERO);
        decoder.setJwtValidator(jwt -> {
            var result = timestamps.validate(jwt);
            if (result.hasErrors()) return result;
            if (jwt.getId() != null && jwt.getSubject() != null && jwt.getExpiresAt() != null &&
                Boolean.TRUE.equals(db.queryForObject(
                    "SELECT EXISTS(SELECT FROM login_sessions WHERE id=? AND user_id=? AND expires_at>now())",
                    Boolean.class, UUID.fromString(jwt.getId()), UUID.fromString(jwt.getSubject()))))
                return result;
            return org.springframework.security.oauth2.core.OAuth2TokenValidatorResult.failure(
                new org.springframework.security.oauth2.core.OAuth2Error("invalid_token"));
        });
        return decoder;
    }

    @Bean
    SecurityFilterChain api(HttpSecurity http, @Value("${FRONTEND_ORIGIN}") String origin,
                            @Value("${springdoc.api-docs.enabled}") boolean docs) throws Exception {
        var cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of(origin));
        cors.setAllowedMethods(List.of("GET", "POST", "PATCH"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Pico-Session"));
        cors.setAllowCredentials(true);
        cors.setExposedHeaders(List.of("Retry-After"));
        return http.cors(c -> c.configurationSource(request -> cors))
            .addFilterBefore(new TrafficFilter(false), BearerTokenAuthenticationFilter.class)
            .addFilterAfter(new TrafficFilter(true), BearerTokenAuthenticationFilter.class)
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            // Session restoration requires a custom header and strict CORS. Other private APIs require bearer auth.
            .csrf(c -> c.ignoringRequestMatchers("/api/**"))
            .authorizeHttpRequests(a -> {
                if (docs) a.requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll();
                a.requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login",
                    "/api/auth/session", "/api/auth/session/logout").permitAll()
                 .requestMatchers(HttpMethod.GET, "/api/markets/overview", "/api/markets/search",
                    "/api/stocks/*/quote", "/api/stocks/*/profile", "/api/stocks/*/metrics",
                    "/api/stocks/*/history").authenticated()
                 .requestMatchers(HttpMethod.GET, "/api/portfolios", "/api/portfolios/*").authenticated()
                 .requestMatchers(HttpMethod.POST, "/api/planner", "/api/portfolios", "/api/portfolios/*/entries",
                    "/api/portfolios/*/undo", "/api/portfolios/*/remove").authenticated()
                 .requestMatchers(HttpMethod.PATCH, "/api/portfolios/*/entries/*").authenticated()
                 .requestMatchers(HttpMethod.GET, "/api/intelligence").authenticated()
                 .requestMatchers(HttpMethod.PATCH, "/api/intelligence/watch", "/api/intelligence/read").authenticated()
                 .requestMatchers("/api/users/**").authenticated().anyRequest().denyAll();
            })
            .oauth2ResourceServer(o -> o.jwt(j -> {})).build();
    }
}
