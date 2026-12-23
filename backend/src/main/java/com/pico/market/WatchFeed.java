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

    WatchFeed(MarketService market, @Value("${PICO_MARKET_USER:}") String owner) {
        this.market = market;
        this.owner = owner;
    }

    public static String sector(String symbol) {
        return Catalog.ALL.stream().filter(c -> c.symbol().equals(symbol))
            .map(Catalog::sector).findFirst().orElse("Unclassified");
    }

    public boolean personal() { return market.personalOnly(); }
    public String source() { return market.source(); }
    public boolean permitted(UUID user) { return !personal() || user.toString().equals(owner); }

    public void validate(UUID user, String symbol) {
        if (!permitted(user)) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if (symbol != null) Catalog.find(symbol);
    }

    public record Close(LocalDate day, BigDecimal price, BigDecimal previous) {}

    public SortedMap<LocalDate,Map<String,Close>> recent(UUID user, Set<String> requested) {
        validate(user, null);
        var days = new TreeMap<LocalDate,Map<String,Close>>();
        var series = new HashMap<>(market.load(MarketFeed.Batch.OVERVIEW, ""));
        if (personal()) {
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

    public Map<String, Close> snapshot() {
        var result = new HashMap<String, Close>();
        market.load(MarketFeed.Batch.OVERVIEW, "").forEach((symbol, bars) -> {
            if (bars.size() < 2) return;
            var last = bars.getLast();
            result.put(symbol, new Close(last.day(), last.close(), bars.get(bars.size()-2).close()));
        });
        return result;
    }
}
