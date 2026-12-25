package com.pico.market;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
public class WatchFeed {
    private final MarketService market;
    private final String owner;
    private final MarketService demo;

    WatchFeed(MarketService market, @Value("${PICO_MARKET_USER:}") String owner,
              @Value("${PICO_PUBLIC_DEMO:false}") boolean publicDemo) {
        // Never share provider caches or request budgets with demo users.
        this.demo = publicDemo && market.personalOnly() ? new MarketService(new ExampleFeed()) : null;
        if (demo != null && !UUID.fromString(owner).toString().equals(owner))
            throw new IllegalArgumentException("Mixed feeds require a canonical owner UUID");
        this.market = market;
        this.owner = owner;
    }

    public static String sector(String symbol) {
        return Catalog.ALL.stream().filter(c -> c.symbol().equals(symbol))
            .map(Catalog::sector).findFirst().orElse("Unclassified");
    }

    MarketService forUser(UUID user) {
        if (!market.personalOnly() || user.toString().equals(owner)) return market;
        if (demo != null) return demo;
        throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    }

    public boolean personal(UUID user) { return forUser(user).personalOnly(); }
    public String source(UUID user) { return forUser(user).source(); }
    public boolean permitted(UUID user) { return demo != null || !market.personalOnly() || user.toString().equals(owner); }

    public void validate(UUID user, String symbol) {
        if (!permitted(user)) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if (symbol != null) Catalog.find(symbol);
    }

    public record Close(LocalDate day, BigDecimal price, BigDecimal previous) {}

    public SortedMap<LocalDate,Map<String,Close>> recent(UUID user, Set<String> requested) {
        var market = forUser(user);
        var days = new TreeMap<LocalDate,Map<String,Close>>();
        var series = new HashMap<>(market.load(MarketFeed.Batch.OVERVIEW, ""));
        if (market.personalOnly()) {
            // The shared overview covers featured tickers only. Cache additional batches by symbol set.
            var missing = requested.stream().filter(s -> !series.containsKey(s))
                .filter(s -> s.matches("[A-Z][A-Z0-9.-]{0,11}")).sorted().toList();
            for (int i = 0; i < missing.size(); i += 100) {
                var batch = missing.subList(i, Math.min(i + 100, missing.size()));
                try {
                    series.putAll(market.load(MarketFeed.Batch.OVERVIEW, String.join(",", batch)));
                } catch (ResponseStatusException ex) {
                    if (ex.getStatusCode().value() != 503) throw ex;
                    break; // Preserve other quotes when the provider is unavailable.
                }
            }
        }
        series.forEach((symbol, bars) -> {
            BigDecimal previous = null;
            for (var bar : bars) {
                days.computeIfAbsent(bar.day(), ignored -> new HashMap<>())
                    .put(symbol, new Close(bar.day(), bar.close(), previous));
                previous = bar.close();
            }
        });
        return days;
    }

    public Map<String, Close> snapshot(UUID user) {
        var market = forUser(user);
        var result = new HashMap<String, Close>();
        market.load(MarketFeed.Batch.OVERVIEW, "").forEach((symbol, bars) -> {
            if (bars.size() < 2) return;
            var last = bars.getLast();
            result.put(symbol, new Close(last.day(), last.close(), bars.get(bars.size()-2).close()));
        });
        return result;
    }
}
