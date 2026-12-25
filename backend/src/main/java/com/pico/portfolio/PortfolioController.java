package com.pico.portfolio;

import com.pico.market.WatchFeed;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.security.Principal;
import java.time.LocalDate;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static com.pico.portfolio.Ledger.*;

@RestController
@RequestMapping("/api/portfolios")
public class PortfolioController {
    private final JdbcTemplate db;
    private final WatchFeed feed;
    PortfolioController(JdbcTemplate db, WatchFeed feed) {
        this.db = db;
        this.feed = feed;
    }

    record Name(@NotBlank @Size(max=60) String name) {}
    record Book(UUID id, String name, int revision) {}
    record Detail(Book book, Summary summary, String source, List<Entry> entries, List<Valuation> history, Analytics analytics) {}
    record RecordEntry(@NotNull @PositiveOrZero Integer revision, @NotNull @PastOrPresent LocalDate day,
        @NotNull Kind kind, @Pattern(regexp="[A-Z][A-Z0-9.-]{0,11}") String symbol,
        @Positive @Digits(integer=9,fraction=6) BigDecimal quantity,
        @NotNull @Positive @Digits(integer=10,fraction=6) BigDecimal amount,
        @NotNull @PositiveOrZero @Digits(integer=10,fraction=2) BigDecimal fee) {}
    record Undo(@NotNull @Positive Integer revision, @NotNull @Positive Long entryId) {}

    @ExceptionHandler(Invalid.class)
    @ResponseStatus(HttpStatus.UNPROCESSABLE_ENTITY)
    Map<String,String> invalid(Invalid error) { return Map.of("message",error.getMessage()); }

    @GetMapping
    List<Book> list(Principal principal) {
        return db.query("SELECT id,name,revision FROM portfolios WHERE user_id=? ORDER BY created_at DESC",
            (r,i)->new Book(r.getObject(1,UUID.class),r.getString(2),r.getInt(3)), UUID.fromString(principal.getName()));
    }

    @PostMapping
    @Transactional
    public Book create(Principal principal, @Valid @RequestBody Name input) {
        var user = UUID.fromString(principal.getName());
        db.queryForObject("SELECT id FROM users WHERE id=? FOR UPDATE", UUID.class, user);
        if (list(principal).size()>=20) throw new Invalid("You can track up to 20 portfolios.");
        var book = new Book(UUID.randomUUID(), input.name.strip(), 0);
        if (db.update("INSERT INTO portfolios(id,user_id,name) VALUES (?,?,?) ON CONFLICT DO NOTHING",
                book.id,user,book.name)==0) throw new Invalid("Choose a different portfolio name.");
        return book;
    }

    private Book book(UUID user, UUID id, boolean lock) {
        return db.query("SELECT name,revision FROM portfolios WHERE user_id=? AND id=?" + (lock ? " FOR UPDATE":""),
            (r,i)->new Book(id,r.getString(1),r.getInt(2)),user,id).stream().findFirst()
            .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private List<Entry> entries(UUID user, UUID id) {
        return db.query("""
            SELECT e.id,day,kind,symbol,quantity,amount,fee FROM portfolio_entries e
            JOIN portfolios p ON p.id=e.portfolio_id WHERE p.user_id=? AND p.id=? ORDER BY day,e.id
            """, (r,i)->new Entry(r.getLong(1),r.getObject(2,LocalDate.class),Kind.valueOf(r.getString(3)),
                r.getString(4),r.getBigDecimal(5),r.getBigDecimal(6),r.getBigDecimal(7)),user,id);
    }

    @GetMapping("/{id}")
    Detail detail(Principal principal, @PathVariable UUID id) {
        var user = UUID.fromString(principal.getName());
        var portfolio = book(user,id,false);
        var history = entries(user,id);
        var ledger = Ledger.replay(history);
        var quotes = new HashMap<String,WatchFeed.Close>();
        SortedMap<LocalDate,Map<String,WatchFeed.Close>> days = new TreeMap<>();
        String source = "Manual records";
        // Cash balances can also be compared with benchmark returns.
        if (!history.isEmpty()) {
            source = "Prices unavailable";
            if (feed.permitted(user)) {
                try {
                    var requested = new TreeSet<>(ledger.openSymbols());
                    var cutoff = LocalDate.now(java.time.ZoneId.of("America/New_York")).minusDays(16);
                    for (var entry : history) {
                        if (entry.kind() == Kind.SELL && !entry.day().isBefore(cutoff))
                            requested.add(entry.symbol());
                    }
                    days = feed.recent(user, requested);
                    days.values().forEach(quotes::putAll);
                    source = feed.source(user);
                } catch (ResponseStatusException e) {
                    if (e.getStatusCode().value()!=503) throw e;
                }
            }
        }
        var summary = ledger.summarize(quotes);
        var values = Ledger.history(history, days);
        return new Detail(portfolio, summary, source, history.reversed(), values,
            Analytics.build(summary, history, values, days));
    }

    private void advance(UUID user, UUID id, int revision) {
        if (book(user,id,true).revision != revision) throw new ResponseStatusException(HttpStatus.CONFLICT);
        db.update("UPDATE portfolios SET revision=revision+1 WHERE id=? AND user_id=?",id,user);
    }

    @PostMapping("/{id}/entries")
    @Transactional
    public void record(Principal principal, @PathVariable UUID id, @Valid @RequestBody RecordEntry input) {
        save(principal,id,null,input);
    }

    @PatchMapping("/{id}/entries/{entryId}")
    @Transactional
    public void edit(Principal principal, @PathVariable UUID id, @PathVariable long entryId,
                     @Valid @RequestBody RecordEntry input) {
        save(principal,id,entryId,input);
    }

    private void save(Principal principal, UUID id, Long entryId, RecordEntry input) {
        var user = UUID.fromString(principal.getName());
        advance(user,id,input.revision);
        boolean trade = input.kind==Kind.BUY || input.kind==Kind.SELL;
        boolean needsSymbol = trade || input.kind==Kind.DIVIDEND;
        if (needsSymbol != (input.symbol!=null) || trade != (input.quantity!=null) ||
            (!trade && (input.fee.signum()!=0 || input.amount.stripTrailingZeros().scale()>2)))
            throw new Invalid("Check the fields for this transaction type.");
        if (needsSymbol && !db.queryForObject("""
            SELECT EXISTS(SELECT FROM instruments WHERE symbol=? AND active)
            OR EXISTS(SELECT FROM portfolio_entries WHERE portfolio_id=? AND symbol=?)
            """,Boolean.class,input.symbol,id,input.symbol))
            throw new Invalid("Use a symbol from the US market directory.");
        if (entryId != null) {
            if (db.update("""
                UPDATE portfolio_entries SET day=?,kind=?,symbol=?,quantity=?,amount=?,fee=?
                WHERE portfolio_id=? AND id=?
                """,input.day,input.kind.name(),input.symbol,input.quantity,input.amount,input.fee,id,entryId)==0)
                throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        } else db.update("""
            INSERT INTO portfolio_entries(portfolio_id,day,kind,symbol,quantity,amount,fee)
            VALUES (?,?,?,?,?,?,?)
            """,id,input.day,input.kind.name(),input.symbol,input.quantity,input.amount,input.fee);
        var history = entries(user,id);
        if (history.size()>5000) throw new Invalid("This portfolio has reached 5,000 entries.");
        Ledger.replay(history);
    }

    @PostMapping("/{id}/remove")
    @Transactional
    public void remove(Principal principal, @PathVariable UUID id, @Valid @RequestBody Undo input) {
        var user = UUID.fromString(principal.getName());
        advance(user,id,input.revision);
        if (db.update("DELETE FROM portfolio_entries WHERE portfolio_id=? AND id=?",id,input.entryId)==0)
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        Ledger.replay(entries(user,id));
    }

    @PostMapping("/{id}/undo")
    @Transactional
    public void undo(Principal principal, @PathVariable UUID id, @Valid @RequestBody Undo input) {
        var user = UUID.fromString(principal.getName());
        advance(user,id,input.revision);
        if (db.update("""
            DELETE FROM portfolio_entries WHERE portfolio_id=? AND id=?
            AND id=(SELECT max(id) FROM portfolio_entries WHERE portfolio_id=?)
            """,id,input.entryId,id)==0) throw new Invalid("Only the last recorded entry can be undone.");
    }
}
