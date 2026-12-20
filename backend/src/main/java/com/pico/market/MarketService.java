package com.pico.market;

import com.github.benmanes.caffeine.cache.*;
import com.pico.security.WindowLimit;
import java.time.*;
import java.util.*;
import java.util.concurrent.Semaphore;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import static com.pico.market.MarketFeed.*;

@Service
class MarketService {
    private final MarketFeed feed;
    private final Semaphore slots = new Semaphore(4);
    private final WindowLimit budget = new WindowLimit();
    private record Key(Batch batch,String symbol) {}
    private final Cache<Key,Map<String,List<Bar>>> cache = Caffeine.newBuilder()
        .maximumSize(64).expireAfterWrite(Duration.ofMinutes(3)).build();

    MarketService(MarketFeed feed) { this.feed = feed; }

    boolean personalOnly() { return feed instanceof AlpacaFeed; }
    String source() { return feed.source(); }

    Map<String,List<Bar>> load(Batch batch, String symbol) {
        return cache.get(new Key(batch,symbol), key -> {
            if(!slots.tryAcquire()) throw unavailable();
            try {
                if(budget.retrySeconds(100,Duration.ofMinutes(1))>0) throw unavailable();
                return feed.load(batch,symbol);
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                throw unavailable();
            } catch (Exception ex) {
                throw unavailable();
            } finally {
                slots.release();
            }
        });
    }

    private ResponseStatusException unavailable() {
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
    }

    List<Bar> bars(Batch batch,String symbol) {
        var list = load(batch,batch==Batch.OVERVIEW?"":symbol).get(symbol);
        if(list==null || list.isEmpty()) throw unavailable();
        return list;
    }

    record Point(long time, java.math.BigDecimal value) {}

    List<Point> history(String symbol,String range) {
        boolean intraday = range.equals("1D");
        var data = bars(intraday?Batch.INTRADAY:Batch.DAILY,symbol);
        var end = data.getLast().day();
        var first = switch(range) {
            case "1D" -> end;
            case "1W" -> end.minusDays(6);
            case "1M" -> end.minusMonths(1);
            case "3M" -> end.minusMonths(3);
            case "6M" -> end.minusMonths(6);
            case "1Y" -> end.minusYears(1);
            case "5Y" -> end.minusYears(5);
            default -> data.getFirst().day();
        };
        var filtered = data.stream().filter(b -> !b.day().isBefore(first)).toList();
        var points = new ArrayList<Point>();
        int stride = Math.ceilDiv(filtered.size(),600);
        for(int i=0;i<filtered.size();i+=stride) points.add(point(filtered.get(i)));
        if((filtered.size()-1)%stride!=0) points.add(point(filtered.getLast()));
        return points;
    }

    private Point point(Bar bar) { return new Point(bar.time().getEpochSecond(),bar.close()); }
}
