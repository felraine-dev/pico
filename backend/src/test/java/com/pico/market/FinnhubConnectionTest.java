package com.pico.market;

import com.fasterxml.jackson.databind.ObjectMapper;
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
        var controller = new MarketController(new MarketService(prices),"test-owner",basics,directory);
        assertThrows(ResponseStatusException.class,()->controller.checkAccess(()->"other"));
        controller.checkAccess(()->"test-owner");
        for(String symbol : List.of("AAPL","MSFT","NVDA","VOO")) {
            var metrics = controller.metrics(symbol);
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
