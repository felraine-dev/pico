package com.pico.market;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pico.security.WindowLimit;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class FeedTest {
    @Test void fundamentalsKeepUnavailableValuesMissing() throws Exception {
        var mapper = new ObjectMapper();
        assertTrue(Fundamentals.parse(mapper.readTree("{}")).isEmpty());
        var values = Fundamentals.parse(mapper.readTree("{\"peTTM\":20,\"epsTTM\":-1}")).orElseThrow();
        assertEquals(-1,values.eps().intValue());
        assertNull(values.netMargin());
    }

    @Test void rejectedInputsNeverReachFeed() {
        var count = new AtomicInteger();
        var service = new MarketService(new ExampleFeed() {
            @Override public Map<String,List<Bar>> load(Batch batch,String symbol) {
                count.incrementAndGet();
                return Map.of();
            }
        });
        var api = new MarketController(service,"",new Fundamentals("",new ObjectMapper()),new Directory(null){
            @Override Catalog find(String symbol){return Catalog.find(symbol);}
        });
        assertThrows(org.springframework.web.server.ResponseStatusException.class,()->api.history("AAPL","2D"));
        assertThrows(org.springframework.web.server.ResponseStatusException.class,()->api.quote("UNKNOWN"));
        assertEquals(0,count.get());
    }
    @Test void requestsRecover() {
        var clock = new AtomicLong();
        var limit = new WindowLimit(clock::get);
        var minute = Duration.ofMinutes(1);
        assertEquals(0,limit.retrySeconds(1,minute));
        assertEquals(60,limit.retrySeconds(1,minute));
        clock.set(minute.toNanos());
        assertEquals(0,limit.retrySeconds(1,minute));
    }

    @Test void concurrentRequestsShareLoad() throws Exception {
        var count = new AtomicInteger();
        var service = new MarketService(new ExampleFeed() {
            @Override public Map<String,List<Bar>> load(Batch batch,String symbol) {
                count.incrementAndGet();
                return super.load(batch,symbol);
            }
        });
        try(var pool = Executors.newFixedThreadPool(6)) {
            var calls = new ArrayList<Future<List<MarketService.Point>>>();
            for(int i=0;i<12;i++) calls.add(pool.submit(()->service.history("AAPL","Lifetime")));
            for(var result:calls) assertTrue(result.get().size()<=601);
        }
        assertEquals(1,count.get());
        assertEquals(service.history("AAPL","1D").getLast().value(),service.history("AAPL","1M").getLast().value());
    }

    @Test void decodeProviderResponse() throws Exception {
        var mapper = new ObjectMapper();
        var root = mapper.readTree("""
            {"bars":{"AAPL":[{"t":"2025-03-12T04:00:00Z","o":20,"h":25,"l":19,"c":21,"v":200}]}}
            """);
        assertEquals(21,AlpacaFeed.parse(root).get("AAPL").getFirst().close().intValue());
        assertThrows(java.io.IOException.class,()->AlpacaFeed.parse(mapper.readTree("{\"next_page_token\":\"more\"}")));
    }
}
