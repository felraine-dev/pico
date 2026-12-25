package com.pico;

import tools.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.UUID;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@EnabledIfEnvironmentVariable(named="PICO_TEST_DB", matches="true")
class AccountsTest {
    @Autowired MockMvc api;
    @Autowired JwtEncoder encoder;
    @org.springframework.beans.factory.annotation.Value("${pico.secure-cookie:true}")
    boolean secure;

    @Test void privateRoutesRequireAuthentication() throws Exception {
        for (String path : List.of("markets/overview","markets/search","stocks/AAPL/quote",
                "stocks/AAPL/profile","stocks/AAPL/metrics","stocks/AAPL/history",
                "portfolios","portfolios/123","intelligence","users/me","users/sessions"))
            api.perform(get("/api/"+path)).andExpect(status().isUnauthorized());
        for (String path : List.of("planner","portfolios","portfolios/123/entries",
                "portfolios/123/undo","portfolios/123/remove"))
            api.perform(post("/api/"+path)).andExpect(status().isUnauthorized());
        for (String path : List.of("users/options","users/preferences","users/password","users/profile",
                "users/sessions","intelligence/watch","intelligence/read","portfolios/123/entries/1"))
            api.perform(patch("/api/"+path)).andExpect(status().isUnauthorized());
    }

    @Test void sessionOnlyAcceptsConfiguredBrowserOrigin() throws Exception {
        api.perform(options("/api/auth/session").header("Origin","https://other.example")
            .header("Access-Control-Request-Method","POST")
            .header("Access-Control-Request-Headers","X-Pico-Session"))
            .andExpect(status().isForbidden()).andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    }

    @Test void loginBudgetIsSeparateFromRegistration() throws Exception {
        for (int i=0; i<6; i++) {
            var response = api.perform(post("/api/auth/login").with(r -> {
                r.setRemoteAddr("192.0.2.10"); return r;
            }).contentType("application/json").content("{}"));
            if (i<5) response.andExpect(status().isBadRequest());
            else response.andExpect(status().isTooManyRequests()).andExpect(header().exists("Retry-After"));
        }
        api.perform(post("/api/auth/register").with(r -> {
            r.setRemoteAddr("192.0.2.10"); return r;
        }).contentType("application/json").content("{}")).andExpect(status().isBadRequest());
    }

    @Test void lifecycle() throws Exception {
        String email = UUID.randomUUID()+"@example.com";
        String credentials = """
            {"email":"%s","password":"twelve letters"}
            """.formatted(email).trim();
        String body = credentials.replace("{","{\"fullName\":\"Ada\",\"theme\":\"sage\",");
        String register = "/api/auth/register", login = "/api/auth/login", me = "/api/users/me";
        api.perform(get(me)).andExpect(status().isUnauthorized());
        api.perform(post(register).contentType("application/json").content("{}")).andExpect(status().isBadRequest());
        var signup = api.perform(post(register).contentType("application/json").content(body))
            .andExpect(status().isCreated()).andExpect(cookie().httpOnly("pico_session",true))
            .andExpect(cookie().secure("pico_session",secure)).andExpect(cookie().maxAge("pico_session",900))
            .andExpect(cookie().path("pico_session","/api/auth/session"))
            .andExpect(header().string("Set-Cookie",org.hamcrest.Matchers.containsString("SameSite=Strict")))
            .andReturn().getResponse().getCookie("pico_session");
        api.perform(post(register).contentType("application/json").content(body.replace(email,email.toUpperCase())))
            .andExpect(status().isConflict());
        api.perform(post(login).contentType("application/json").content(credentials.replace("letters","numbers")))
            .andExpect(status().isUnauthorized());
        var result = api.perform(post(login).contentType("application/json").content(credentials))
            .andExpect(status().isOk()).andExpect(jsonPath("$.user.theme").value("sage"))
            .andReturn().getResponse().getContentAsString();
        String auth = "Bearer "+new ObjectMapper().readTree(result).get("token").asText();
        api.perform(post(me).header("Authorization",auth)).andExpect(status().isForbidden());
        String restore = "/api/auth/session";
        var cookie = new jakarta.servlet.http.Cookie("pico_session",auth.substring(7));
        api.perform(post(restore).header("X-Pico-Session","1").cookie(cookie))
            .andExpect(status().isOk()).andExpect(jsonPath("$.user.email").value(email))
            .andExpect(jsonPath("$.expiresAt").value(new ObjectMapper().readTree(result).get("expiresAt").asText()));
        api.perform(post(restore).cookie(cookie)).andExpect(status().is4xxClientError());
        api.perform(post(restore+"/logout").header("X-Pico-Session","1").cookie(signup))
            .andExpect(status().isNoContent()).andExpect(cookie().maxAge("pico_session",0));
        api.perform(post(restore).header("X-Pico-Session","1").cookie(signup)).andExpect(status().isUnauthorized());
        api.perform(get(me).header("Authorization","Bearer "+signup.getValue())).andExpect(status().isUnauthorized());
        api.perform(patch("/api/users/preferences").header("Authorization",auth)
            .contentType("application/json").content("{\"theme\":\"editorial\"}")).andExpect(status().isOk());
        api.perform(get(me).header("Authorization",auth)).andExpect(jsonPath("$.theme").value("editorial"))
            .andExpect(jsonPath("$.passwordHash").doesNotExist());
        String history = "/api/stocks/AAPL/history";
        api.perform(get(history).param("range","1D")).andExpect(status().isUnauthorized());
        api.perform(get("/api/markets/overview").header("Authorization",auth))
            .andExpect(status().isOk()).andExpect(jsonPath("$.stocks.length()").value(131));
        api.perform(get("/api/markets/search").param("q","Face Book").header("Authorization",auth))
            .andExpect(jsonPath("$[0].symbol").value("META"));
        api.perform(get("/api/markets/search").param("q","Vanguard").header("Authorization",auth))
            .andExpect(jsonPath("$.length()").value(15));
        api.perform(get("/api/markets/search").param("q","voo").header("Authorization",auth))
            .andExpect(jsonPath("$[0].symbol").value("VOO"));
        api.perform(get("/api/markets/search").param("q","apple").header("Authorization",auth))
            .andExpect(jsonPath("$[0].symbol").value("AAPL"));
        api.perform(get("/api/stocks/INVALID/quote").header("Authorization",auth)).andExpect(status().isNotFound());
        api.perform(get(history).param("range","all").header("Authorization",auth)).andExpect(status().isBadRequest());
        for(String range: List.of("1D","1W","1M","3M","6M","1Y","5Y","Lifetime","1D"))
            api.perform(get(history).param("range",range).header("Authorization",auth))
                .andExpect(status().isOk()).andExpect(jsonPath("$.points[0].value").exists());
        api.perform(get(history).param("range","1D").header("Authorization",auth))
            .andExpect(status().isTooManyRequests()).andExpect(header().exists("Retry-After"));
        api.perform(patch("/api/users/password").header("Authorization",auth).contentType("application/json")
            .content("""
              {"currentPassword":"wrong","newPassword":"a replacement passphrase"}
              """)).andExpect(status().isForbidden());
        api.perform(patch("/api/users/password").header("Authorization",auth).contentType("application/json")
            .content("""
              {"currentPassword":"twelve letters","newPassword":"a replacement passphrase"}
              """)).andExpect(status().isOk());
        api.perform(get(me).header("Authorization",auth)).andExpect(status().isUnauthorized());
        api.perform(post(restore).header("X-Pico-Session","1").cookie(cookie)).andExpect(status().isUnauthorized());
        api.perform(post(login).contentType("application/json").content(credentials)).andExpect(status().isUnauthorized());
        api.perform(post(login).contentType("application/json").content(credentials.replace("twelve letters","a replacement passphrase")))
            .andExpect(status().isOk());
        var expired = encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(),
            JwtClaimsSet.builder().subject(UUID.randomUUID().toString()).issuedAt(Instant.now().minusSeconds(120))
            .expiresAt(Instant.now().minusSeconds(90)).build()));
        api.perform(get(me).header("Authorization","Bearer "+expired.getTokenValue())).andExpect(status().isUnauthorized());
    }
}
