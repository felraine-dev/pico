package com.pico.intelligence;

import com.pico.market.WatchFeed;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
@EnabledIfEnvironmentVariable(named="PICO_TEST_DB", matches="true")
class IntelligenceTest {
    @Autowired JdbcTemplate db;
    @Autowired Monitor monitor;
    @Autowired IntelligenceController api;

    @Test void scopedAlertsAndDailyMoves() {
        var a = UUID.randomUUID();
        var b = UUID.randomUUID();
        for (var id : List.of(a,b))
            db.update("INSERT INTO users(id,full_name,email,password_hash) VALUES (?,'Test',?,'unused')",
                id,id+"@example.com");
        api.edit(a::toString,new IntelligenceController.Edit(IntelligenceController.Action.WATCH,"AAPL",null,null));
        api.edit(a::toString,new IntelligenceController.Edit(IntelligenceController.Action.ALERT,"AAPL",
            IntelligenceController.Direction.ABOVE,new BigDecimal("103")));
        api.edit(b::toString,new IntelligenceController.Edit(IntelligenceController.Action.REMOVE,"AAPL",null,null));
        var prices = Map.of("AAPL",new WatchFeed.Close(LocalDate.of(2026,1,5),new BigDecimal("103"),new BigDecimal("100")));
        db.update("INSERT INTO user_preferences(user_id,theme,alerts,moves) VALUES (?,'sage',false,false)",a);
        monitor.evaluate(a,prices);
        assertTrue(api.state(a::toString).notices().isEmpty());
        assertNotNull(api.state(a::toString).watches().getFirst().target());
        db.update("UPDATE user_preferences SET alerts=true,moves=true WHERE user_id=?",a);
        monitor.evaluate(a,Map.of());
        assertTrue(api.state(a::toString).notices().isEmpty());
        monitor.evaluate(a,prices);
        monitor.evaluate(a,prices);
        var state = api.state(a::toString);
        assertEquals(2,state.notices().size());
        assertNull(state.watches().getFirst().target());
        assertTrue(api.state(b::toString).notices().isEmpty());
        assertTrue(api.state(b::toString).watches().isEmpty());
        var read = new IntelligenceController.Read(state.notices().getFirst().id());
        api.read(b::toString,read);
        assertFalse(api.state(a::toString).notices().getFirst().seen());
        api.read(a::toString,read);
        assertTrue(api.state(a::toString).notices().getFirst().seen());
    }
}
