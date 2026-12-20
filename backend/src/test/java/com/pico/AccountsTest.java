package com.pico;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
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

    @Test void lifecycle() throws Exception {
        String email = UUID.randomUUID()+"@example.com";
        String credentials = """
            {"email":"%s","password":"twelve letters"}
            """.formatted(email).trim();
        String body = credentials.replace("{","{\"fullName\":\"Ada\",\"theme\":\"sage\",");
        String register = "/api/auth/register", login = "/api/auth/login", me = "/api/users/me";
        api.perform(get(me)).andExpect(status().isUnauthorized());
        api.perform(post(register).contentType("application/json").content("{}")).andExpect(status().isBadRequest());
        api.perform(post(register).contentType("application/json").content(body)).andExpect(status().isCreated());
        api.perform(post(register).contentType("application/json").content(body.replace(email,email.toUpperCase())))
            .andExpect(status().isConflict());
        api.perform(post(login).contentType("application/json").content(credentials.replace("letters","numbers")))
            .andExpect(status().isUnauthorized());
        var result = api.perform(post(login).contentType("application/json").content(credentials))
            .andExpect(status().isOk()).andExpect(jsonPath("$.user.theme").value("sage"))
            .andReturn().getResponse().getContentAsString();
        String auth = "Bearer "+new ObjectMapper().readTree(result).get("token").asText();
        api.perform(patch("/api/users/preferences").header("Authorization",auth)
            .contentType("application/json").content("{\"theme\":\"editorial\"}")).andExpect(status().isOk());
        api.perform(get(me).header("Authorization",auth)).andExpect(jsonPath("$.theme").value("editorial"))
            .andExpect(jsonPath("$.passwordHash").doesNotExist());
        var expired = encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(),
            JwtClaimsSet.builder().subject(UUID.randomUUID().toString()).issuedAt(Instant.now().minusSeconds(120))
            .expiresAt(Instant.now().minusSeconds(90)).build()));
        api.perform(get(me).header("Authorization","Bearer "+expired.getTokenValue())).andExpect(status().isUnauthorized());
    }
}
