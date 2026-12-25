package com.pico.intelligence;

import com.pico.market.WatchFeed;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

@Service
class Monitor {
    private final JdbcTemplate db;
    private final WatchFeed feed;
    private final TransactionTemplate transactions;

    Monitor(JdbcTemplate db, WatchFeed feed, TransactionTemplate transactions) {
        this.db = db;
        this.feed = feed;
        this.transactions = transactions;
    }

    @org.springframework.beans.factory.annotation.Value("${pico.on-demand:false}")
    private boolean onDemand;

    void onInbox(UUID user) {
        if (!onDemand) return;
        var prices = feed.snapshot(user);
        transactions.executeWithoutResult(status -> evaluate(user, prices));
    }

    @Scheduled(fixedDelayString="PT1M", initialDelayString="PT30S")
    void check() {
        if (onDemand) return;
        var users = db.queryForList("SELECT DISTINCT user_id FROM watches", UUID.class);
        // Evaluate demo accounts first so provider downtime cannot block them.
        for (boolean personal : new boolean[]{false, true}) {
            Map<String, WatchFeed.Close> batch = null;
            for (var user : users) {
                if (!feed.permitted(user) || feed.personal(user) != personal) continue;
                if (batch == null) batch = feed.snapshot(user);
                var prices = batch;
                transactions.executeWithoutResult(status -> evaluate(user, prices));
            }
        }
    }

    void evaluate(UUID user, Map<String, WatchFeed.Close> prices) {
        boolean personal = feed.personal(user);
        var prefs = db.queryForMap("""
            SELECT coalesce(p.alerts,true) AS alerts, coalesce(p.moves,true) AS moves
            FROM users u LEFT JOIN user_preferences p ON p.user_id=u.id WHERE u.id=?
            """,user);
        var rules = db.query("""
            SELECT symbol,direction,target FROM watches WHERE user_id=? AND personal=? FOR UPDATE
            """, (r,i) -> new IntelligenceController.Watch(r.getString(1),r.getString(2),r.getBigDecimal(3)),
            user, personal);
        for (var rule : rules) {
            var bar = prices.get(rule.symbol());
            if (bar == null || bar.previous().signum() <= 0) continue;
            var delta = bar.price().subtract(bar.previous());
            if (Boolean.TRUE.equals(prefs.get("moves")) && delta.abs().compareTo(bar.previous().multiply(new BigDecimal("0.03"))) >= 0)
                notifyUser(user, rule.symbol(), delta.signum()>0 ? "GAIN" : "LOSS", null, bar);
            if (!Boolean.TRUE.equals(prefs.get("alerts")) || rule.target() == null) continue;
            int comparison = bar.price().compareTo(rule.target());
            if ("ABOVE".equals(rule.direction()) ? comparison >= 0 : comparison <= 0) {
                notifyUser(user, rule.symbol(), rule.direction(), rule.target(), bar);
                db.update("""
                    UPDATE watches SET direction=null,target=null WHERE user_id=? AND personal=? AND symbol=?
                    """, user, personal, rule.symbol());
            }
        }
    }

    private void notifyUser(UUID user, String symbol, String kind, BigDecimal target, WatchFeed.Close bar) {
        db.update("""
            INSERT INTO notifications(id,user_id,personal,symbol,kind,target,bar_day)
            VALUES (?,?,?,?,?,?,?) ON CONFLICT DO NOTHING
            """, UUID.randomUUID(), user, feed.personal(user), symbol, kind, target, bar.day());
    }
}
