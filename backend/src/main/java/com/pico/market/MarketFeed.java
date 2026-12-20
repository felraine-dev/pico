package com.pico.market;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

interface MarketFeed {
    ZoneId NY = ZoneId.of("America/New_York");
    enum Batch { OVERVIEW, DAILY, INTRADAY }
    record Bar(Instant time, BigDecimal open, BigDecimal high, BigDecimal low, BigDecimal close, long volume) {
        LocalDate day() { return time.atZone(NY).toLocalDate(); }
    }
    Map<String,List<Bar>> load(Batch batch, String symbol) throws Exception;
    String source();
}
