package com.pico.market;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name="pico.feed", havingValue="demo", matchIfMissing=true)
class ExampleFeed implements MarketFeed {
    // Keep the seeded sequence anchored so yesterday's prices never shift.
    private static final LocalDate START = LocalDate.of(2018,6,30);

    LocalDate today() { return LocalDate.now(NY); }

    public String source() { return "Illustrative data · Fictional prices"; }

    public Map<String,List<Bar>> load(Batch batch, String symbol) {
        var end = today();
        var first = batch == Batch.OVERVIEW ? end.minusDays(16) : end.minusYears(8);
        Map<String,List<Bar>> result = new HashMap<>();
        for (var item : Catalog.ALL) {
            if (batch != Batch.OVERVIEW && !item.symbol().equals(symbol)) continue;
            var rng = new Random(item.symbol().hashCode());
            var bars = new ArrayList<Bar>();
            long cents = 5000 + rng.nextInt(25000);
            for (var date = START; !date.isAfter(end); date = date.plusDays(1)) {
                if (date.getDayOfWeek().getValue() > 5) continue;
                long open = cents;
                cents = Math.max(1200, cents + rng.nextInt(501) - 246);
                long high = Math.max(open,cents)+rng.nextInt(180);
                long low = Math.min(open,cents)-rng.nextInt(150);
                long volume = 1000000L + rng.nextInt(25000000);
                if (date.isBefore(first)) continue;
                bars.add(new Bar(date.atStartOfDay(NY).toInstant(), price(open),
                    price(high), price(low), price(cents), volume));
            }
            result.put(item.symbol(), switch(batch) {
                case DAILY -> bars;
                case OVERVIEW -> bars.subList(bars.size()-10,bars.size());
                case INTRADAY -> intraday(bars.getLast(),rng);
            });
        }
        return result;
    }

    private BigDecimal price(long cents) { return BigDecimal.valueOf(cents,2); }

    private List<Bar> intraday(Bar day, Random rng) {
        var bars = new ArrayList<Bar>();
        var start = day.day().atTime(9,30).atZone(NY);
        double a = day.open().doubleValue(), b = day.close().doubleValue();
        for(int i=0;i<79;i++){
            double f = i/78.0;
            double value = a+(b-a)*f + Math.sin(f*Math.PI)*(Math.sin(f*13)+rng.nextGaussian()*.25);
            var point = price(Math.round(value*100)).min(day.high()).max(day.low());
            bars.add(new Bar(start.plusMinutes(i*5).toInstant(),point,point,point,point,0));
        }
        return bars;
    }
}
