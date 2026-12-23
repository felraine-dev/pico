package com.pico.portfolio;

import com.pico.market.WatchFeed;
import com.pico.market.WatchFeed.Close;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import static com.pico.portfolio.Ledger.*;

record Analytics(Map<String,List<Point>> comparisons, Map<String,BigDecimal> sectors, Map<String,BigDecimal> income) {
    record Point(LocalDate day, BigDecimal portfolio, BigDecimal benchmark) {}

    static Analytics build(Summary summary, List<Entry> entries, List<Valuation> history,
                           Map<LocalDate,Map<String,Close>> days) {
        var income = new TreeMap<String,BigDecimal>();

        for (var entry : entries) {
            if (entry.kind() == Kind.DIVIDEND)
                income.merge(entry.symbol(), entry.amount(), BigDecimal::add);
        }
        var sectors = new TreeMap<String,BigDecimal>();
        if (summary.value() != null && summary.value().signum() > 0) {
            sectors.put("Cash", summary.cash());
            for (var h : summary.holdings())
                sectors.merge(WatchFeed.sector(h.symbol()), h.value(), BigDecimal::add);
            sectors.replaceAll((key, amount) -> weight(amount, summary.value()));
        }

        var comparisons = new LinkedHashMap<String,List<Point>>();
        for (String symbol : List.of("SPY","QQQ","DIA","VTI","VOO","VXUS")) {
            var points = compare(symbol, entries, history, days);
            if (!points.isEmpty()) comparisons.put(symbol, points);
        }
        return new Analytics(comparisons, sectors, income);
    }

    private static List<Point> compare(String symbol, List<Entry> entries, List<Valuation> history,
                                       Map<LocalDate,Map<String,Close>> days) {
        var points = new ArrayList<Point>();
        var growth = BigDecimal.ONE;
        BigDecimal previous = null, initialPrice = null;
        int cursor = 0;
        for (var row : history) {
            var close = days.getOrDefault(row.day(), Map.of()).get(symbol);
            if (row.value() == null || close == null || close.price().signum() <= 0) continue;
            // Carry transfers over missing closes. Deposits enter before the interval,
            // withdrawals leave after it. The first valuation already includes both.
            var deposits = BigDecimal.ZERO;
            var withdrawals = BigDecimal.ZERO;
            while (cursor < entries.size() && !entries.get(cursor).day().isAfter(row.day())) {
                var entry = entries.get(cursor++);
                if (entry.kind() == Kind.DEPOSIT) deposits = deposits.add(entry.amount());
                if (entry.kind() == Kind.WITHDRAW) withdrawals = withdrawals.add(entry.amount());
            }
            if (previous == null) {
                if (row.value().signum() <= 0) continue;
                initialPrice = close.price();
            } else {
                var capital = previous.add(deposits);
                if (capital.signum() > 0)
                    growth = growth.multiply(row.value().add(withdrawals))
                        .divide(capital, java.math.MathContext.DECIMAL128);
            }
            previous = row.value();
            points.add(new Point(row.day(), weight(growth.subtract(BigDecimal.ONE), BigDecimal.ONE),
                weight(close.price().subtract(initialPrice), initialPrice)));
        }
        return points;
    }
}
