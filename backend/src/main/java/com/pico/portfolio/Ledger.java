package com.pico.portfolio;

import com.pico.market.WatchFeed.Close;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import static java.math.BigDecimal.ZERO;
import static java.math.RoundingMode.HALF_EVEN;

final class Ledger {
    enum Kind { DEPOSIT, WITHDRAW, BUY, SELL, DIVIDEND }
    record Entry(long id, LocalDate day, Kind kind, String symbol, BigDecimal quantity,
                 BigDecimal amount, BigDecimal fee) {}
    record Holding(String symbol, BigDecimal shares, BigDecimal basis, BigDecimal average,
                   Close quote, BigDecimal value, BigDecimal unrealized, BigDecimal weight, BigDecimal gainPct) {}
    record Summary(BigDecimal cash, BigDecimal contributions, BigDecimal realized,
                   BigDecimal dividends, BigDecimal unrealized, BigDecimal value,
                   BigDecimal gain, BigDecimal cashWeight, List<Holding> holdings,
                   BigDecimal gainPct, BigDecimal realizedPct, BigDecimal openPct) {}
    record Valuation(LocalDate day, BigDecimal value) {}
    private BigDecimal soldBasis = ZERO;
    static class Invalid extends RuntimeException {
        Invalid(String message) { super(message); }
    }
    private static class Position {
        BigDecimal shares = ZERO;
        BigDecimal basis = ZERO;
    }

    private BigDecimal cash = ZERO, contributions = ZERO, realized = ZERO, dividends = ZERO;
    private final Map<String, Position> positions = new TreeMap<>();

    Set<String> openSymbols() { return Set.copyOf(positions.keySet()); }

    static Ledger replay(List<Entry> ordered) {
        var ledger = new Ledger();
        for (var entry : ordered) ledger.apply(entry);
        return ledger;
    }

    private void apply(Entry e) {
        switch (e.kind) {
            case DEPOSIT, WITHDRAW -> {
                var flow = e.kind == Kind.DEPOSIT ? e.amount : e.amount.negate();
                cash = cash.add(flow);
                contributions = contributions.add(flow);
            }
            case DIVIDEND -> {
                dividends = dividends.add(e.amount);
                cash = cash.add(e.amount);
            }
            case BUY, SELL -> {
                var p = positions.computeIfAbsent(e.symbol, ignored -> new Position());
                var gross = e.quantity.multiply(e.amount).setScale(2, HALF_EVEN);
                if (gross.signum() == 0) throw new Invalid("Trade value must round to at least one cent.");
                if (e.kind == Kind.BUY) {
                    var cost = gross.add(e.fee);
                    cash = cash.subtract(cost);
                    p.shares = p.shares.add(e.quantity);
                    p.basis = p.basis.add(cost);
                } else {
                    if (e.quantity.compareTo(p.shares) > 0)
                        throw new Invalid("Insufficient " + e.symbol + " shares on " + e.day + ".");
                    // Release remaining cents on a full sale, including prior rounding differences.
                    var released = e.quantity.compareTo(p.shares) == 0 ? p.basis :
                        p.basis.multiply(e.quantity).divide(p.shares, 2, HALF_EVEN);
                    var net = gross.subtract(e.fee);
                    realized = realized.add(net.subtract(released));
                    soldBasis = soldBasis.add(released);
                    cash = cash.add(net);
                    p.shares = p.shares.subtract(e.quantity);
                    p.basis = p.basis.subtract(released);
                    if (p.shares.signum() == 0) positions.remove(e.symbol);
                }
            }
        }
        if (cash.signum() < 0)
            throw new Invalid("Insufficient cash on " + e.day + ". Check deposits, dates and fees.");
    }

    static List<Valuation> history(List<Entry> entries, SortedMap<LocalDate,Map<String,Close>> days) {
        if (entries.isEmpty()) return List.of();
        var dates = new TreeSet<>(days.keySet());
        // Include recorded cash balances even when market history is unavailable.
        for (var e : entries) dates.add(e.day);
        var ledger = new Ledger();
        var result = new ArrayList<Valuation>();
        int index = 0;
        for (var day : dates.tailSet(entries.getFirst().day)) {
            while (index < entries.size() && !entries.get(index).day.isAfter(day))
                ledger.apply(entries.get(index++));
            if (ledger.positions.isEmpty()) result.add(new Valuation(day, ledger.cash));
            else if (days.containsKey(day))
                result.add(new Valuation(day, ledger.summarize(days.get(day)).value));
        }
        return result.subList(Math.max(0,result.size()-16),result.size());
    }

    static BigDecimal weight(BigDecimal amount, BigDecimal total) {
        return amount == null || total == null || total.signum() <= 0 ? null :
            amount.multiply(BigDecimal.valueOf(100)).divide(total, 2, HALF_EVEN);
    }

    Summary summarize(Map<String, Close> quotes) {
        var values = new HashMap<String, BigDecimal>();
        var total = cash;
        var open = ZERO;
        for (var item : positions.entrySet()) {
            var quote = quotes.get(item.getKey());
            if (quote == null) continue;
            var p = item.getValue();
            var value = quote.price().multiply(p.shares).setScale(2, HALF_EVEN);
            values.put(item.getKey(), value);
            total = total.add(value);
            open = open.add(value.subtract(p.basis));
        }
        if (values.size() != positions.size()) {
            total = null;
            open = null;
        }
        var rows = new ArrayList<Holding>();
        var heldBasis = ZERO;
        for (var item : positions.entrySet()) {
            var symbol = item.getKey();
            var p = item.getValue();
            var value = values.get(symbol);
            heldBasis = heldBasis.add(p.basis);
            var change = value == null ? null : value.subtract(p.basis);
            rows.add(new Holding(symbol, p.shares, p.basis, p.basis.divide(p.shares, 6, HALF_EVEN),
                quotes.get(symbol), value, change, weight(value, total), weight(change,p.basis)));
        }
        var gain = total == null ? null : total.subtract(contributions);
        return new Summary(cash, contributions, realized, dividends, open, total,
            gain, weight(cash,total), rows, weight(gain,contributions), weight(realized,soldBasis), weight(open,heldBasis));
    }
}
