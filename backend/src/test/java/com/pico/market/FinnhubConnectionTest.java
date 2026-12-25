package com.pico.market;

import tools.jackson.databind.ObjectMapper;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

@EnabledIfEnvironmentVariable(named="PICO_CHECK_FINNHUB",matches="true")
class FinnhubConnectionTest {
    @Test void personalMetrics() {
        var mapper = new ObjectMapper();
        var basics = new Fundamentals(System.getenv("FINNHUB_KEY"),mapper);
        var prices = new AlpacaFeed(mapper,System.getenv("ALPACA_KEY"),System.getenv("ALPACA_SECRET"));
        var directory = new Directory(null) {
            @Override Catalog find(String symbol) { return Catalog.find(symbol); }
        };
        var owner = java.util.UUID.randomUUID().toString();
        var controller = new MarketController(new WatchFeed(new MarketService(prices),owner,false),basics,directory);
        assertThrows(ResponseStatusException.class,()->controller.checkAccess(()->java.util.UUID.randomUUID().toString()));
        controller.checkAccess(()->owner);
        for(String symbol : List.of("AAPL","MSFT","NVDA","VOO")) {
            var metrics = controller.metrics(()->owner,symbol);
            assertNotNull(metrics.through());
            var values = metrics.fundamentals();
            if(symbol.equals("VOO")) {
                assertNull(values);
                continue;
            }
            assertNotNull(values,symbol);
            assertNotNull(values.pe());
            assertNotNull(values.eps());
            assertNotNull(values.netMargin());
            assertSame(values,basics.fetch(symbol));
            System.out.println(symbol+" "+values);
        }
    }
}
