package com.pico.market;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import static org.junit.jupiter.api.Assertions.*;

@EnabledIfEnvironmentVariable(named="PICO_CHECK_ALPACA", matches="true")
class AlpacaConnectionTest {
    @Test void checkPersonalFeed() {
        var feed = new AlpacaFeed(new ObjectMapper(), System.getenv("ALPACA_KEY"), System.getenv("ALPACA_SECRET"));
        var service = new MarketService(feed);
        assertTrue(service.personalOnly());
        var overview = service.load(MarketFeed.Batch.OVERVIEW,"");
        System.out.println("Alpaca daily series: " + overview.size());
        for (String ticker : List.of("AAPL","MSFT","VOO")) {
            var latest = overview.get(ticker).getLast();
            System.out.println(ticker+" "+latest.day()+" "+latest.close());
            assertTrue(latest.close().signum()>0);
        }
        for (String range : List.of("1D","1M","Lifetime")) {
            var points = service.history("AAPL",range);
            System.out.println(range+" points: "+points.size());
            assertTrue(points.size()>1);
        }
    }
}
