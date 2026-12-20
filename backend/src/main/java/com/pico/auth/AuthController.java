package com.pico.auth;

import com.pico.user.*;
import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseCookie;
import org.springframework.beans.factory.annotation.Value;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.*;
import java.nio.charset.StandardCharsets;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class AuthController {
    private final Accounts accounts;
    private final BCryptPasswordEncoder passwords;
    private final JwtEncoder encoder;
    private final JwtDecoder decoder;
    @Value("${pico.secure-cookie:true}")
    private boolean secure;
    private final String dummyHash;

    AuthController(Accounts accounts, BCryptPasswordEncoder passwords, JwtEncoder encoder, JwtDecoder decoder) {
        this.decoder = decoder;
        this.accounts = accounts;
        this.passwords = passwords;
        this.encoder = encoder;
        dummyHash = passwords.encode(UUID.randomUUID().toString());
    }

    static final String THEMES = "midnight|sage|editorial";
    record Registration(@NotBlank @Size(max=100) String fullName,
                        @NotBlank @Email @Size(max=254) String email,
                        @NotBlank @Size(min=12,max=72) String password,
                        @NotNull @Pattern(regexp=THEMES) String theme) {}
    record Login(@NotBlank @Email @Size(max=254) String email,
                 @NotBlank @Size(max=72) String password) {}
    record Preferences(@NotNull @Pattern(regexp=THEMES) String theme) {}
    record Session(String token, Instant expiresAt, Account.Profile user) {}

    private void checkLength(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Session register(@Valid @RequestBody Registration input, HttpServletResponse response) {
        checkLength(input.password());
        var account = new Account(input.fullName(), input.email().toLowerCase(Locale.ROOT),
            passwords.encode(input.password()), input.theme());
        return session(accounts.saveAndFlush(account), response);
    }

    @PostMapping("/auth/login")
    public Session login(@Valid @RequestBody Login input, HttpServletResponse response) {
        checkLength(input.password());
        var account = accounts.findByEmail(input.email().toLowerCase(Locale.ROOT));
        if (!passwords.matches(input.password(), account.map(Account::hash).orElse(dummyHash))
                || account.isEmpty()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return session(account.get(), response);
    }

    private void cookie(HttpServletResponse response, String token) {
        response.addHeader("Set-Cookie", ResponseCookie.from("pico_session",token)
            .path("/api/auth/session").httpOnly(true).secure(secure).sameSite("Strict")
            .maxAge(token.isEmpty()?0:900).build().toString());
    }

    @PostMapping(value="/auth/session", headers="X-Pico-Session=1")
    public Session restore(@CookieValue(name="pico_session",defaultValue="") String token) {
        if (token.isEmpty()) return null;
        try {
            var jwt = decoder.decode(token);
            return new Session(token, jwt.getExpiresAt(), current(jwt).profile());
        } catch (JwtException | IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
    }

    @PostMapping(value="/auth/session/logout", headers="X-Pico-Session=1")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletResponse response) {
        cookie(response, "");
    }

    private Session session(Account account, HttpServletResponse response) {
        var now = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.SECONDS);
        var claims = JwtClaimsSet.builder().subject(account.id().toString())
            .issuedAt(now).expiresAt(now.plusSeconds(900)).build();
        var header = JwsHeader.with(MacAlgorithm.HS256).build();
        var token = encoder.encode(JwtEncoderParameters.from(header, claims));
        cookie(response, token.getTokenValue());
        return new Session(token.getTokenValue(), claims.getExpiresAt(), account.profile());
    }

    private Account current(Jwt jwt) {
        return accounts.findById(UUID.fromString(jwt.getSubject()))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    @GetMapping("/users/me")
    public Account.Profile me(@AuthenticationPrincipal Jwt jwt) {
        return current(jwt).profile();
    }

    @PatchMapping("/users/preferences")
    @Transactional
    public Account.Profile update(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody Preferences input) {
        var account = current(jwt);
        account.changeTheme(input.theme());
        return account.profile();
    }
}
