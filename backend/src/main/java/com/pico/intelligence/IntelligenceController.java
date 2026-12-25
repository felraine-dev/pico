package com.pico.intelligence;

import com.pico.market.WatchFeed;
import java.math.BigDecimal;
import java.security.Principal;
import java.time.LocalDate;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/intelligence")
class IntelligenceController {
    private final JdbcTemplate db;
    private final WatchFeed feed;

    private final Monitor monitor;
    IntelligenceController(JdbcTemplate db, WatchFeed feed, Monitor monitor) {
        this.monitor = monitor;
        this.db = db;
        this.feed = feed;
    }

    enum Action { WATCH, REMOVE, ALERT, CANCEL }
    enum Direction { ABOVE, BELOW }
    record Edit(@NotNull Action action, @NotBlank @Pattern(regexp="[A-Z][A-Z0-9.-]{0,11}") String symbol,
                Direction direction, @Positive @Digits(integer=10, fraction=2) BigDecimal target) {}
    record Watch(String symbol, String direction, BigDecimal target) {}
    record Notice(UUID id, String symbol, String kind, BigDecimal target, LocalDate day, boolean seen) {}
    record State(String source, List<Watch> watches, List<Notice> notices) {}
    record Read(@NotNull UUID id) {}

    @GetMapping
    State state(Principal principal) {
        var user = UUID.fromString(principal.getName());
        feed.validate(user, null);
        monitor.onInbox(user);
        var watches = db.query("""
            SELECT symbol,direction,target FROM watches
            WHERE user_id=? AND personal=? ORDER BY created_at DESC
            """, (r,i) -> new Watch(r.getString(1), r.getString(2), r.getBigDecimal(3)), user, feed.personal(user));
        var notices = db.query("""
            SELECT id,symbol,kind,target,bar_day,seen FROM notifications
            WHERE user_id=? AND personal=? ORDER BY created_at DESC, id LIMIT 50
            """, (r,i) -> new Notice(r.getObject(1,UUID.class), r.getString(2), r.getString(3),
            r.getBigDecimal(4), r.getObject(5,LocalDate.class), r.getBoolean(6)), user, feed.personal(user));
        return new State(feed.source(user), watches, notices);
    }

    @PatchMapping("/read")
    void read(Principal principal, @Valid @RequestBody Read read) {
        var user = UUID.fromString(principal.getName());
        feed.validate(user, null);
        db.update("UPDATE notifications SET seen=true WHERE user_id=? AND personal=? AND id=?",
            user, feed.personal(user), read.id());
    }

    @PatchMapping("/watch")
    @Transactional
    public void edit(Principal principal, @Valid @RequestBody Edit edit) {
        var user = UUID.fromString(principal.getName());
        var symbol = edit.symbol();
        feed.validate(user, symbol);
        boolean personal = feed.personal(user);
        boolean alert = edit.action() == Action.ALERT;
        if ((edit.target()!=null) != alert || (edit.direction()!=null) != alert)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        switch (edit.action()) {
            case WATCH -> {
                // Serialize additions to enforce the account limit even with concurrent requests.
                db.queryForObject("SELECT id FROM users WHERE id=? FOR UPDATE", UUID.class, user);
                if (db.queryForObject("SELECT count(*) FROM watches WHERE user_id=? AND personal=?",
                        Integer.class, user, personal) >= 20)
                    throw new ResponseStatusException(HttpStatus.CONFLICT);
                db.update("INSERT INTO watches(user_id,personal,symbol) VALUES (?,?,?) ON CONFLICT DO NOTHING",
                    user, personal, symbol);
            }
            case REMOVE -> db.update("DELETE FROM watches WHERE user_id=? AND personal=? AND symbol=?",
                user, personal, symbol);
            case CANCEL, ALERT -> {
                int changed = db.update("""
                    UPDATE watches SET direction=?,target=? WHERE user_id=? AND personal=? AND symbol=?
                    """, alert ? edit.direction().name() : null, edit.target(), user, personal, symbol);
                if (changed == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
            }
        }
    }
}
