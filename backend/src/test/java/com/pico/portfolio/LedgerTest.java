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
    @Test void fullWithdrawalLeavesNoPercentageDenominator() {
        var result = Ledger.replay(List.of(deposit,entry(WITHDRAW,"0","1000","0"))).summarize(Map.of());
        equalsMoney("0",result.value());
        equalsMoney("0",result.gain());
        assertNull(result.gainPct());
        assertNull(result.cashWeight());
    }

    @Test void halfCentRoundingAndFullSaleReconcile() {
        var result = Ledger.replay(List.of(deposit,entry(BUY,"0.5","10.01","0"),
            entry(SELL,"0.5","10.03","0.01"))).summarize(Map.of());
        equalsMoney("0.01",result.realized());
        equalsMoney("1000.01",result.cash());
        assertTrue(result.holdings().isEmpty());
    }

    void equalsMoney(String expected,BigDecimal actual) {
        assertEquals(0,new BigDecimal(expected).compareTo(actual),expected+" vs "+actual);
    }

    @Test void fractionalSaleAndDividendsReconcileAfterWithdrawal() {
        var rows = List.of(deposit,entry(BUY,"1.5","80","0.30"),
            entry(SELL,"0.5","70","0.10"),entry(DIVIDEND,"0","2.50","0"),
            entry(WITHDRAW,"0","100","0"));
        var result = Ledger.replay(rows).summarize(Map.of("AAPL",new Close(day,new BigDecimal("95"),null)));
        equalsMoney("817.10",result.cash());
        equalsMoney("900",result.contributions());
        equalsMoney("-5.20",result.realized());
        equalsMoney("14.80",result.unrealized());
        equalsMoney("912.10",result.value());
        equalsMoney("12.10",result.gain());
        equalsMoney("12.10",result.realized().add(result.unrealized()).add(result.dividends()));
    }

    @Test void analyticsUsesSharedDatesAfterTransfers() {
        var later = day.plusDays(1);
        var end = day.plusDays(2);
        var rows = List.of(deposit, buy, new Entry(3,later,DEPOSIT,null,null,BigDecimal.TEN,BigDecimal.ZERO),
            new Entry(4,end,DIVIDEND,"AAPL",null,new BigDecimal("2"),BigDecimal.ZERO));
        var days = new TreeMap<LocalDate,Map<String,Close>>();
        for (var d : List.of(day,later,end))
            days.put(d,Map.of("AAPL",new Close(d,new BigDecimal(d.equals(end)?"110":"100"),null),
                "SPY",new Close(d,new BigDecimal(d.equals(end)?"95":"100"),null)));
        var summary = Ledger.replay(rows).summarize(days.get(end));
        var values = Ledger.history(rows,days);
        var a = Analytics.build(summary,rows,values,days);
        assertEquals(3,a.comparisons().get("SPY").size());
        equalsMoney("0",a.comparisons().get("SPY").get(1).portfolio());
        equalsMoney("2.18",a.comparisons().get("SPY").getLast().portfolio());
        equalsMoney("-5",a.comparisons().get("SPY").getLast().benchmark());
        equalsMoney("2",a.income().get("AAPL"));
        equalsMoney("21.36",a.sectors().get("Technology"));
        assertTrue(Analytics.build(summary,rows,values,Map.of()).comparisons().isEmpty());
    }

    @Test void transfersAcrossMissingClosesPreserveGrowth() {
        var end = day.plusDays(3);
        var rows = List.of(deposit,
            new Entry(2,day.plusDays(2),DEPOSIT,null,null,new BigDecimal("1000"),BigDecimal.ZERO),
            new Entry(3,end,WITHDRAW,null,null,new BigDecimal("250"),BigDecimal.ZERO));
        var days = new TreeMap<LocalDate,Map<String,Close>>();
        for (var d : List.of(day,day.plusDays(1),end))
            days.put(d,Map.of("QQQ",new Close(d,BigDecimal.TEN,null)));
        var values = List.of(new Valuation(day,new BigDecimal("1000")),
            new Valuation(day.plusDays(1),new BigDecimal("1100")),new Valuation(end,new BigDecimal("1850")));
        var points = Analytics.build(replay(rows).summarize(Map.of()),rows,values,days).comparisons().get("QQQ");
        assertEquals(3,points.size());
        equalsMoney("10",points.getLast().portfolio());
        equalsMoney("0",points.getLast().benchmark());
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

    @Test void transfersDuringMarketClosureWaitForNextCloseInHistory() {
        var next = day.plusDays(4);
        var days = new TreeMap<LocalDate,Map<String,Close>>();
        days.put(day,Map.of("AAPL",new Close(day,new BigDecimal("110"),null)));
        var rows = List.of(deposit,buy,
            new Entry(3,day.plusDays(1),DEPOSIT,null,null,BigDecimal.TEN,BigDecimal.ZERO),
            new Entry(4,day.plusDays(3),WITHDRAW,null,null,BigDecimal.ONE,BigDecimal.ZERO));
        var current = replay(rows).summarize(days.get(day));
        equalsMoney("1027",current.value());
        equalsMoney("202",current.holdings().getFirst().basis());
        assertEquals(1,history(rows,days).size());
        days.put(next,Map.of("AAPL",new Close(next,new BigDecimal("115"),null)));
        var values = history(rows,days);
        assertEquals(2,values.size());
        equalsMoney("1018",values.getFirst().value());
        equalsMoney("1037",values.getLast().value());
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
