package com.pico.market;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static com.pico.market.DirectorySync.*;

@Service
class Directory implements ApplicationRunner {
    private final JdbcTemplate db;
    private static final Map<String,Catalog> featured = new HashMap<>();
    static { Catalog.ALL.forEach(c->featured.put(c.symbol(),c)); }

    Directory(JdbcTemplate db) { this.db=db; }

    @Transactional
    public void run(ApplicationArguments args) {
        db.queryForObject("select singleton from directory_state for update", Boolean.class);
        if(db.queryForObject("select count(*) from instruments",Integer.class)==0)
            write(Catalog.ALL.stream().map(c->new Listing(c.symbol(),c.name(),"US",
                c.sector().equals("ETF")?"ETF":"Stock")).toList());
        seedAliases();
    }

    boolean due() {
        return db.queryForObject("""
            select checked_at is null or checked_at < now()-interval '24 hours'
            or (now() at time zone 'America/New_York')::date >
               (checked_at at time zone 'America/New_York')::date
               and extract(hour from now() at time zone 'America/New_York')>=19
            from directory_state
            """, Boolean.class);
    }

    private void seedAliases() {
        List<Object[]> args=new ArrayList<>();
        for(var c:Catalog.ALL) for(String a:c.aliases())
            args.add(new Object[]{a,Catalog.normalize(a),c.symbol()});
        db.batchUpdate("""
            insert into instrument_aliases(instrument_id,alias,normalized)
            select id,?,? from instruments where symbol=? on conflict do nothing
            """,args);
    }

    private void write(List<Listing> listings) {
        db.batchUpdate("""
            insert into instruments(symbol,name,exchange,kind,search_name) values(?,?,?,?,?)
            on conflict(symbol) do update set name=excluded.name, exchange=excluded.exchange,
            kind=excluded.kind,search_name=excluded.search_name,active=true
            """,listings,500,(ps,i)->{
            ps.setString(1,i.symbol()); ps.setString(2,i.name()); ps.setString(3,i.exchange());
            ps.setString(4,i.kind()); ps.setString(5,Catalog.normalize(i.name()));
        });
    }

    @Transactional
    public void replace(Snapshot snapshot) {
        var previous=db.queryForObject("select source_time from directory_state for update",Timestamp.class);
        var timestamp=Timestamp.from(snapshot.timestamp());
        if(previous!=null && previous.after(timestamp)) throw new IllegalArgumentException("Older snapshot");
        if(!timestamp.equals(previous)) {
            var symbols=snapshot.listings().stream().map(Listing::symbol).collect(java.util.stream.Collectors.toSet());
            var active=db.queryForList("select symbol from instruments where active",String.class);
            if(previous!=null && active.stream().filter(s->!symbols.contains(s)).count()>active.size()*0.05)
                throw new IllegalArgumentException("Unexpected directory shrinkage");
            db.update("update instruments set active=false where active");
            write(snapshot.listings());
            seedAliases();
        }
        db.update("update directory_state set source_time=?,checked_at=now()",timestamp);
    }

    record Page(List<Catalog> items,int total,int page,Instant asOf) {}

    Catalog find(String symbol) {
        return db.query("select * from instruments where active and symbol=?", (rs,n)->company(
            rs.getString("symbol"),rs.getString("name"),rs.getString("kind"),rs.getString("exchange"),new String[0]),
            symbol.toUpperCase(Locale.ROOT)).stream().findFirst()
            .orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private Catalog company(String symbol,String name,String kind,String exchange,String[] aliases) {
        var item=featured.get(symbol);
        if(item!=null) return new Catalog(symbol,item.name(),item.sector(),item.about(),aliases.length==0?item.aliases():aliases);
        return new Catalog(symbol,name,kind,kind+" listed on "+exchange+" under "+symbol+".",aliases);
    }

    @Transactional(readOnly=true)
    public Page search(String q,int page,String kind) {
        String term=Catalog.normalize(q);
        if(q.length()>50 || (!q.isBlank()&&term.isEmpty()) || page<1 || page>2000 || !Set.of("","ETF","Stock").contains(kind))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String sql="""
            from instruments i where active and (?='' or kind=?) and
            (?='' or replace(lower(symbol),'.','') like ? or search_name like ?
            or exists(select 1 from instrument_aliases a where a.instrument_id=i.id and normalized like ?))
            """;
        String like="%"+term+"%";
        var params=new ArrayList<Object>(List.of(kind,kind,term,like,like,like));
        int total=db.queryForObject("select count(*) "+sql,Integer.class,params.toArray());
        params.addAll(List.of(term,term,term,term+"%",(page-1)*25));
        var items=db.query("""
            select i.*,array(select alias from instrument_aliases a where a.instrument_id=i.id) aliases
            """+sql+"""
            order by case when replace(lower(symbol),'.','')=? then 0 when search_name=? then 1
            when exists(select 1 from instrument_aliases a where a.instrument_id=i.id and normalized=?) then 2
            when search_name like ? then 3 else 4 end, symbol
            limit 25 offset ?
            """,(rs,n)->company(rs.getString("symbol"),rs.getString("name"),rs.getString("kind"),
            rs.getString("exchange"),(String[])rs.getArray("aliases").getArray()),params.toArray());
        var stamp=db.queryForObject("select source_time from directory_state",Timestamp.class);
        return new Page(items,total,page,stamp==null?null:stamp.toInstant());
    }
}
