package com.pico.security;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@EnabledIfEnvironmentVariable(named="PICO_TEST_DB", matches="true")
class AuthLimitsTest {
    @Autowired JdbcTemplate db;

    @Test void newInstanceSharesLimitsAndExpiredRequestsRecover() {
        var first = new AuthLimits(db);
        var next = new AuthLimits(db);
        String key = UUID.randomUUID()+":login";
        for (int i=0; i<5; i++) assertEquals(0,first.retrySeconds(key,5,1));
        assertTrue(next.retrySeconds(key,5,1)>0);
        db.update("UPDATE auth_limits SET hits[5]=now()-interval '61 seconds' WHERE bucket=sha256(convert_to(?, 'UTF8'))",key);
        assertEquals(0,next.retrySeconds(key,5,1));
        assertTrue(first.retrySeconds(key,5,1)>0);
    }
}
