package com.pico.portfolio;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.UUID;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@EnabledIfEnvironmentVariable(named="PICO_TEST_DB",matches="true")
class PortfolioTest {
    @Autowired MockMvc api;
    @Autowired JwtEncoder encoder;
    @Autowired JdbcTemplate db;
    @Autowired ObjectMapper mapper;

    String user() {
        UUID id = UUID.randomUUID();
        db.update("INSERT INTO users(id,full_name,email,password_hash) VALUES (?,'Test',?,'unused')",
            id,id+"@example.com");
        var session=UUID.randomUUID();
        db.update("INSERT INTO login_sessions(id,user_id,expires_at) VALUES (?,?,now()+interval '5 minutes')",session,id);
        var claims=JwtClaimsSet.builder().id(session.toString()).subject(id.toString()).expiresAt(Instant.now().plusSeconds(300)).build();
        return "Bearer "+encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(),claims)).getTokenValue();
    }

    @Test void privatePlannerNeverCreatesPortfolio() throws Exception {
        var token = user();
        var body = """
            {"budget":"101","entry":"3","buyFee":"1","held":"1","basis":"4","exit":"0","sellFee":"0"}
            """;
        var req = post("/api/planner").contentType("application/json").content(body);
        api.perform(req).andExpect(status().isUnauthorized());
        req.header("Authorization",token);
        api.perform(req).andExpect(status().isOk()).andExpect(jsonPath("$.shares").value(33.333333))
            .andExpect(jsonPath("$.totalBasis").value(105)).andExpect(jsonPath("$.profit").value(-105))
            .andExpect(jsonPath("$.percent").value(-100));
        api.perform(req.content(body.replace("101","1"))).andExpect(status().isUnprocessableEntity());
        api.perform(req.content(body.replace("101","-1"))).andExpect(status().isBadRequest());
        api.perform(get("/api/portfolios").header("Authorization",token)).andExpect(content().json("[]"));
    }

    @Test void ownershipReplayAndRollback() throws Exception {
        String a=user(), b=user(), path="/api/portfolios", auth="Authorization", json="application/json";
        var sessions = "/api/users/sessions";
        var list = api.perform(get(sessions).header(auth,b)).andExpect(jsonPath("$.length()").value(1))
            .andReturn().getResponse().getContentAsString();
        var otherId = mapper.readTree(list).get(0).get("id");
        api.perform(patch(sessions).header(auth,a).contentType(json).content("{\"id\":"+otherId+"}"))
            .andExpect(status().isOk());
        api.perform(get(sessions).header(auth,b)).andExpect(status().isOk());
        api.perform(get(path)).andExpect(status().isUnauthorized());
        var book=api.perform(post(path).header(auth,a).contentType(json).content("{\"name\":\"Savings\"}"))
            .andExpect(status().isOk()).andReturn().getResponse();
        String url=path+"/"+mapper.readTree(book.getContentAsString()).get("id").asText();
        api.perform(get(url).header(auth,b)).andExpect(status().isNotFound());
        var deposit="""
          {"revision":0,"kind":"DEPOSIT","day":"2025-02-03","amount":"200","fee":"0"}
          """;
        api.perform(post(url+"/entries").header(auth,b).contentType(json).content(deposit)).andExpect(status().isNotFound());
        api.perform(post(url+"/entries").header(auth,a).contentType(json).content(deposit)).andExpect(status().isOk());
        api.perform(post(url+"/entries").header(auth,a).contentType(json).content(deposit)).andExpect(status().isConflict());
        var buy="""
          {"revision":1,"day":"2025-02-04","kind":"BUY","symbol":"AAPL","quantity":"1.5","amount":"100","fee":"1"}
          """;
        api.perform(post(url+"/entries").header(auth,a).contentType(json).content(buy.replace("02-04","02-01")))
            .andExpect(status().isUnprocessableEntity());
        api.perform(post(url+"/entries").header(auth,a).contentType(json).content(buy)).andExpect(status().isOk());
        var result=api.perform(get(url).header(auth,a)).andExpect(jsonPath("$.summary.cash").value(49))
            .andExpect(jsonPath("$.summary.holdings[0].basis").value(151)).andReturn().getResponse();
        long entryId=mapper.readTree(result.getContentAsString()).at("/entries/0/id").asLong();
        long funding=mapper.readTree(result.getContentAsString()).at("/entries/1/id").asLong();
        String remove="{\"revision\":2,\"entryId\":"+funding+"}";
        api.perform(post(url+"/remove").header(auth,b).contentType(json).content(remove)).andExpect(status().isNotFound());
        api.perform(post(url+"/remove").header(auth,a).contentType(json).content(remove)).andExpect(status().isUnprocessableEntity());
        var edit=deposit.replace("\"revision\":0","\"revision\":2");
        api.perform(patch(url+"/entries/"+funding).header(auth,b).contentType(json).content(edit)).andExpect(status().isNotFound());
        api.perform(patch(url+"/entries/"+funding).header(auth,a).contentType(json).content(edit.replace("200","100")))
            .andExpect(status().isUnprocessableEntity());
        api.perform(patch(url+"/entries/"+funding).header(auth,a).contentType(json).content(edit.replace("200","300")))
            .andExpect(status().isOk());
        api.perform(get(url).header(auth,a)).andExpect(jsonPath("$.summary.cash").value(149));
        api.perform(post(url+"/undo").header(auth,a).contentType(json).content("{\"revision\":3,\"entryId\":"+entryId+"}"))
            .andExpect(status().isOk());
        api.perform(get(url).header(auth,a)).andExpect(jsonPath("$.summary.cash").value(300))
            .andExpect(jsonPath("$.summary.holdings").isEmpty());
        api.perform(post(url+"/remove").header(auth,a).contentType(json).content(remove.replace(":2,",":4,")))
            .andExpect(status().isOk());
        api.perform(get(url).header(auth,a)).andExpect(jsonPath("$.summary.cash").value(0));
    }
}
