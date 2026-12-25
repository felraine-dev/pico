package com.pico.market;

import tools.jackson.databind.*;
import java.io.IOException;
import java.net.URI;
import java.net.http.*;
import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name="pico.feed", havingValue="alpaca")
class AlpacaFeed implements MarketFeed {
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
    private final ObjectMapper mapper;
    private final String key, secret;

    AlpacaFeed(ObjectMapper mapper, @Value("${ALPACA_KEY}") String key, @Value("${ALPACA_SECRET}") String secret) {
        if (key.isBlank() || secret.isBlank()) throw new IllegalArgumentException("Missing Alpaca credentials");
        this.mapper = mapper;
        this.key = key;
        this.secret = secret;
    }

    public String source() { return "Alpaca SIP · Delayed at least 16 min"; }

    public Map<String,List<Bar>> load(Batch batch, String symbol) throws Exception {
        var end = Instant.now().minus(Duration.ofMinutes(16));
        LocalDate today = end.atZone(NY).toLocalDate();
        var start = switch(batch) {
            case DAILY -> LocalDate.of(2016,1,1);
            case INTRADAY -> today.minusDays(8);
            case OVERVIEW -> today.minusDays(16);
        };
        String symbols = batch == Batch.OVERVIEW && symbol.isEmpty()
            ? String.join(",",Catalog.ALL.stream().map(Catalog::symbol).toList()) : symbol;
        String url = "https://data.alpaca.markets/v2/stocks/bars?feed=sip&adjustment=split&limit=10000"
            + "&symbols=" + symbols + "&start=" + start + "&end=" + end
            + "&timeframe=" + (batch == Batch.INTRADAY ? "5Min" : "1Day");
        var request = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(7))
            .header("APCA-API-KEY-ID",key).header("APCA-API-SECRET-KEY",secret).build();
        var response = client.send(request,HttpResponse.BodyHandlers.ofByteArray());
        if(response.statusCode()!=200) throw new IOException("Market feed unavailable");
        return parse(mapper.readTree(response.body()));
    }

    static Map<String,List<Bar>> parse(JsonNode root) throws IOException {
        if(root.hasNonNull("next_page_token") || !root.path("bars").isObject())
            throw new IOException("Incomplete history");
        var result = new HashMap<String,List<Bar>>();
        for(String ticker : root.path("bars").propertyNames()) {
            var bars = new ArrayList<Bar>();
            for(var row : root.path("bars").path(ticker)) {
                for(String field : List.of("o","h","l","c","v"))
                    if(!row.path(field).isNumber()) throw new IOException("Missing price field");
                bars.add(new Bar(Instant.parse(row.path("t").asText()),row.get("o").decimalValue(),
                    row.get("h").decimalValue(),row.get("l").decimalValue(),row.get("c").decimalValue(),
                    row.get("v").longValue()));
            }
            if(!bars.isEmpty()) result.put(ticker,bars);
        }
        return result;
    }
}
