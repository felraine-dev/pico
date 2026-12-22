package com.pico.portfolio;

import com.pico.market.WatchFeed.Close;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import org.junit.jupiter.api.Test;
import static com.pico.portfolio.Ledger.*;
import static com.pico.portfolio.Ledger.Kind.*;
import static org.junit.jupiter.api.Assertions.*;

class LedgerTest {
    final LocalDate day = LocalDate.of(2026,1,2);
    Entry entry(Kind kind, String shares, String amount, String fee) {
        return new Entry(1,day,kind,"AAPL",new BigDecimal(shares),new BigDecimal(amount),new BigDecimal(fee));
    }
    final Entry deposit=entry(DEPOSIT,"0","1000","0");
    final Entry buy=entry(BUY,"2","100","2");
    void equalsMoney(String expected,BigDecimal actual) {
        assertEquals(0,new BigDecimal(expected).compareTo(actual),expected+" vs "+actual);
    }

    @Test void weightedAveragePartialSaleFeesAndCashFlows() {
        var result = Ledger.replay(List.of(deposit,buy,entry(BUY,"2","150","2"),
            entry(SELL,"1.5","140","1"),entry(DIVIDEND,"0","10","0"),entry(WITHDRAW,"0","15","0")))
            .summarize(Map.of("AAPL",new Close(day,new BigDecimal("130"),BigDecimal.ONE)));
        equalsMoney("985",result.contributions());
        equalsMoney("700",result.cash());
        equalsMoney("126",result.holdings().getFirst().average());
        equalsMoney("20",result.realized());
        equalsMoney("10",result.unrealized());
        equalsMoney("40",result.gain());
        equalsMoney("4.06",result.gainPct());
        equalsMoney("10.58",result.realizedPct());
        equalsMoney("3.17",result.openPct());
        equalsMoney("3.17",result.holdings().getFirst().gainPct());
        equalsMoney("1025",result.value());
        equalsMoney("31.71",result.holdings().getFirst().weight());
    }

    @Test void historyUsesOnlySameDayPricesAndAppliesFlowsInOrder() {
        var days = new TreeMap<LocalDate,Map<String,Close>>();
        days.put(day, Map.of("AAPL",new Close(day,new BigDecimal("110"),null)));
        days.put(day.plusDays(1),Map.of());
        days.put(day.plusDays(2),Map.of("AAPL",new Close(day.plusDays(2),new BigDecimal("105"),null)));
        var withdrawal = new Entry(3,day.plusDays(2),WITHDRAW,null,null,new BigDecimal("100"),BigDecimal.ZERO);
        var history=Ledger.history(List.of(deposit,buy,withdrawal),days);
        equalsMoney("1018",history.getFirst().value());
        assertNull(history.get(1).value());
        equalsMoney("908",history.getLast().value());
    }

    @Test void liquidationReleasesRoundingRemainder() {
        var result = Ledger.replay(List.of(deposit,entry(BUY,"3","1","0.01"),
            entry(SELL,"1","1","0"),entry(SELL,"2","1","0"))).summarize(Map.of());
        assertTrue(result.holdings().isEmpty());
        equalsMoney("-0.01",result.realized());
        equalsMoney("100",result.cashWeight());
    }

    @Test void missingPricesDoNotTurnIntoLosses() {
        var result = Ledger.replay(List.of(deposit,buy)).summarize(Map.of());
        assertNull(result.gain());
        assertNull(result.value());
        assertNull(result.cashWeight());
        equalsMoney("202",result.holdings().getFirst().basis());
    }

    @Test void rejectsOverdraftOversellAndSubcentTrade() {
        assertThrows(Invalid.class,()->Ledger.replay(List.of(buy)));
        assertThrows(Invalid.class,()->Ledger.replay(List.of(deposit,buy,entry(SELL,"2.01","99","0"))));
        assertThrows(Invalid.class,()->Ledger.replay(List.of(deposit,entry(BUY,"0.000001","1","0"))));
    }
}
