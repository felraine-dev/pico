package com.pico.market;

import java.net.URI;
import java.net.http.*;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Pattern;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.*;

@Configuration
@EnableScheduling
class DirectorySync {
    private final Directory directory;
    private final boolean enabled;
    private static final String URL = "https://www.nasdaqtrader.com/dynamic/SymDir/nasdaqtraded.txt";
    private static final Pattern OTHER = Pattern.compile(
        "(?i)\\b(warrants?|rights?|preferred|debentures?|notes?|units?|bonds?|ETN|test issue)\\b");
    private static final Map<String,String> EXCHANGES = Map.of(
        "Q","Nasdaq","N","NYSE","A","NYSE American","P","NYSE Arca","Z","Cboe BZX","V","IEX","L","LTSE");
    record Listing(String symbol,String name,String exchange,String kind) {}
    record Snapshot(Instant timestamp,List<Listing> listings) {}

    DirectorySync(Directory directory,@Value("${PICO_DIRECTORY_SYNC:false}") boolean enabled) {
        this.directory = directory;
        this.enabled = enabled;
    }

    @Scheduled(fixedDelayString="PT1H")
    void refresh() {
        if (!enabled) return;
        try {
            if (!directory.due()) return;
            var request = HttpRequest.newBuilder(URI.create(URL)).timeout(Duration.ofSeconds(35)).GET().build();
            var response = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build()
                .send(request,HttpResponse.BodyHandlers.ofString());
            if(response.statusCode()!=200) throw new IllegalStateException("Directory HTTP "+response.statusCode());
            var snapshot = parse(response.body());
            directory.replace(snapshot);
            LoggerFactory.getLogger(getClass()).info("Directory refreshed with {} listings",snapshot.listings.size());
        } catch(Exception e) {
            if(e instanceof InterruptedException) Thread.currentThread().interrupt();
            LoggerFactory.getLogger(getClass()).warn("Directory refresh failed. Keeping previous snapshot",e);
        }
    }

    static Snapshot parse(String body) {
        var lines = body.lines().filter(s->!s.isBlank()).toList();
        if(lines.size()<5000 || !lines.getFirst().startsWith("Nasdaq Traded|Symbol|Security Name|Listing Exchange|Market Category|ETF|Round Lot Size|Test Issue|")
            || !lines.getLast().startsWith("File Creation Time: ")) throw new IllegalArgumentException("Incomplete directory");
        var stamp = lines.getLast().split("\\|")[0].substring(20).trim();
        var time = LocalDateTime.parse(stamp,DateTimeFormatter.ofPattern("MMddyyyyHH:mm")).atZone(MarketFeed.NY).toInstant();
        var listings = new LinkedHashMap<String,Listing>();
        for(String line:lines.subList(1,lines.size()-1)) {
            var f=line.split("\\|",-1);
            if(f.length!=12 || f[2].isBlank()) throw new IllegalArgumentException("Malformed listing");
            if(!f[7].equals("N") || !f[1].matches("[A-Z][A-Z0-9.]{0,11}")) continue;
            boolean etf=f[5].equals("Y");
            if(!etf && (!f[5].equals("N") || OTHER.matcher(f[2]).find())) continue;
            var row=new Listing(f[1],f[2].strip(),EXCHANGES.getOrDefault(f[3],f[3]),etf?"ETF":"Stock");
            if(listings.put(f[1],row)!=null) throw new IllegalArgumentException("Duplicate symbol");
        }
        long funds=listings.values().stream().filter(i->i.kind.equals("ETF")).count();
        if(funds<1500 || listings.size()-funds<3000 || !listings.keySet().containsAll(List.of("AAPL","VOO","SPY")))
            throw new IllegalArgumentException("Unexpected listing coverage");
        return new Snapshot(time,List.copyOf(listings.values()));
    }
}
