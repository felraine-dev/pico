package com.pico.market;

import tools.jackson.databind.ObjectMapper;
import com.pico.security.WindowLimit;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class FeedTest {
    @Test void mixedFeedsSeparateQuotesFundamentalsAlertsAndPortfolioPrices() {
        var owner = UUID.randomUUID();
        var visitor = UUID.randomUUID();
        var mapper = new ObjectMapper();
        var calls = new AtomicInteger();
        var provider = new AlpacaFeed(mapper, "test", "test") {
            @Override public Map<String,List<Bar>> load(Batch batch, String symbol) {
                calls.incrementAndGet();
                var value = new java.math.BigDecimal("9999");
                var bar = new Bar(Instant.now(), value, value, value, value, 1);
                return Map.of("AAPL", List.of(bar, bar));
            }
        };
        var market = new MarketService(provider);
        var feeds = new WatchFeed(market, owner.toString(), true);
        var requests = new AtomicInteger();
        var basics = new Fundamentals("", mapper) {
            @Override Values fetch(String symbol) { requests.incrementAndGet(); return null; }
        };
        var controller = new MarketController(feeds, basics, new Directory(null) {
            @Override Catalog find(String symbol) { return Catalog.find(symbol); }
        });
        assertThrows(IllegalArgumentException.class, () -> new WatchFeed(market, "", true));
        assertThrows(org.springframework.web.server.ResponseStatusException.class,
            () -> new WatchFeed(market, owner.toString(), false).forUser(visitor));
        assertTrue(feeds.personal(owner));
        assertFalse(feeds.personal(visitor));
        assertTrue(controller.quote(owner::toString, "AAPL").source().contains("Alpaca"));
        controller.metrics(owner::toString, "AAPL");
        assertEquals(9999, feeds.snapshot(owner).get("AAPL").price().intValue());
        assertTrue(controller.quote(visitor::toString, "AAPL").source().contains("Fictional"));
        controller.metrics(visitor::toString, "AAPL");
        assertEquals(1, requests.get());
        assertNotEquals(9999, feeds.snapshot(visitor).get("AAPL").price().intValue());
        var days = feeds.recent(visitor, Set.of("AAPL"));
        assertEquals(feeds.snapshot(visitor).get("AAPL"), days.get(days.lastKey()).get("AAPL"));
        assertEquals(2, calls.get());
    }

    @Test void demoRollsForwardWithoutRepricingHistory() {
        var date = new AtomicReference<>(LocalDate.of(2026,12,27));
        var feed = new ExampleFeed() {
            @Override LocalDate today() { return date.get(); }
        };
        var friday = feed.load(MarketFeed.Batch.OVERVIEW, "").get("SPY").getLast();
        assertEquals(date.get().minusDays(2), friday.day());
        assertEquals(friday.day(), feed.load(MarketFeed.Batch.INTRADAY, "SPY").get("SPY").getLast().day());
        date.set(date.get().plusDays(1));
        var daily = feed.load(MarketFeed.Batch.DAILY, "SPY").get("SPY");
        assertEquals(friday, daily.get(daily.size()-2));
        assertEquals(date.get(), daily.getLast().day());
    }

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
        var api = new MarketController(new WatchFeed(service,"",false),new Fundamentals("",new ObjectMapper()),new Directory(null){
            @Override Catalog find(String symbol){return Catalog.find(symbol);}
        });
        assertThrows(org.springframework.web.server.ResponseStatusException.class,()->api.history(()->UUID.randomUUID().toString(),"AAPL","2D"));
        assertThrows(org.springframework.web.server.ResponseStatusException.class,()->api.quote(()->UUID.randomUUID().toString(),"UNKNOWN"));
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
