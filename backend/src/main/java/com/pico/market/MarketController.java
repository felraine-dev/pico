package com.pico.market;

import java.math.BigDecimal;
import java.util.*;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static com.pico.market.MarketFeed.*;

@RestController
@RequestMapping("/api")
class MarketController {
    private final WatchFeed feeds;
    private final Directory directory;
    private final Fundamentals fundamentals;

    MarketController(WatchFeed feeds, Fundamentals fundamentals, Directory directory) {
        this.directory = directory;
        this.fundamentals = fundamentals;
        this.feeds = feeds;
    }

    private MarketService service(Principal principal) {
        return feeds.forUser(UUID.fromString(principal.getName()));
    }

    @ModelAttribute
    void checkAccess(Principal principal) {
        service(principal);
    }

    record Quote(Catalog company, Bar latest, BigDecimal previous, List<BigDecimal> trend) {}
    record Overview(String source, List<Quote> stocks) {}
    record Metrics(BigDecimal low, BigDecimal high, BigDecimal averageVolume, String source,
                   java.time.LocalDate through, Fundamentals.Values fundamentals) {}
    record History(String source,List<MarketService.Point> points) {}

    private Quote quote(Catalog c,List<Bar> bars) {
        if(bars==null || bars.size()<2) return new Quote(c,null,null,List.of());
        return new Quote(c,bars.getLast(),bars.get(bars.size()-2).close(),bars.stream().map(Bar::close).toList());
    }

    @GetMapping("/markets/overview")
    Overview overview(Principal principal) {
        var service = service(principal);
        var data = service.load(Batch.OVERVIEW,"");
        return new Overview(service.source(),Catalog.ALL.stream().map(c -> quote(c,data.get(c.symbol()))).toList());
    }

    @GetMapping("/markets/search")
    Object search(@RequestParam(defaultValue="") String q, @RequestParam(required=false) Integer page,
                  @RequestParam(defaultValue="") String kind) {
        var result = directory.search(q,page==null?1:page,kind);
        return page==null?result.items():result;
    }

    @GetMapping("/stocks/{symbol}/profile")
    Catalog profile(@PathVariable String symbol) { return directory.find(symbol); }

    @GetMapping("/stocks/{symbol}/quote")
    Overview quote(Principal principal, @PathVariable String symbol) {
        var service = service(principal);
        var c = directory.find(symbol);
        var bars = service.load(Batch.OVERVIEW,"").get(c.symbol());
        if (bars==null && service.personalOnly()) {
            var daily = service.bars(Batch.DAILY,c.symbol());
            bars = daily.subList(Math.max(0,daily.size()-10),daily.size());
        }
        return new Overview(service.source(),List.of(quote(c,bars)));
    }

    @GetMapping("/stocks/{symbol}/metrics")
    Metrics metrics(Principal principal, @PathVariable String symbol) {
        var service = service(principal);
        String ticker = directory.find(symbol).symbol();
        var data = service.bars(Batch.DAILY,ticker);
        var end = data.getLast().day();
        var year = data.stream().filter(b -> b.day().isAfter(end.minusWeeks(52))).toList();
        var month = data.subList(Math.max(0,data.size()-30),data.size());
        return new Metrics(year.stream().map(Bar::low).min(BigDecimal::compareTo).orElseThrow(),
            year.stream().map(Bar::high).max(BigDecimal::compareTo).orElseThrow(),
            month.stream().map(b -> BigDecimal.valueOf(b.volume())).reduce(BigDecimal.ZERO,BigDecimal::add)
                .divide(BigDecimal.valueOf(month.size()),0,java.math.RoundingMode.HALF_UP),service.source(),end,
            service.personalOnly() && !directory.find(ticker).sector().equals("ETF") ? fundamentals.fetch(ticker) : null);
    }

    @GetMapping("/stocks/{symbol}/history")
    History history(Principal principal, @PathVariable String symbol,@RequestParam String range) {
        var service = service(principal);
        if(!Set.of("1D","1W","1M","3M","6M","1Y","5Y","Lifetime").contains(range))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return new History(service.source(),service.history(directory.find(symbol).symbol(),range));
    }
}
