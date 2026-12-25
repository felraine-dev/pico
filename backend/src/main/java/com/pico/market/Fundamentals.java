package com.pico.market;

import tools.jackson.databind.*;
import com.github.benmanes.caffeine.cache.*;
import com.pico.security.WindowLimit;
import java.io.IOException;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.*;
import java.time.*;
import java.util.Optional;
import java.util.concurrent.Semaphore;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
class Fundamentals {
    record Values(BigDecimal pe, BigDecimal eps, BigDecimal netMargin, Instant fetchedAt) {}
    private final String token;
    private final ObjectMapper mapper;
    private final WindowLimit budget = new WindowLimit();
    private final Semaphore slots = new Semaphore(2);
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
    private final Cache<String,Optional<Values>> cache = Caffeine.newBuilder()
        .maximumSize(32).expireAfterWrite(Duration.ofMinutes(3)).build();

    Fundamentals(@Value("${FINNHUB_KEY:}") String token, ObjectMapper mapper) {
        this.token = token;
        this.mapper = mapper;
    }

    Values fetch(String symbol) {
        if(token.isBlank()) return null;
        return cache.get(symbol,this::load).orElse(null);
    }

    private Optional<Values> load(String symbol) {
        if(!slots.tryAcquire()) return Optional.empty();
        try {
            if(budget.retrySeconds(30,Duration.ofMinutes(1))>0) return Optional.empty();
            var uri = URI.create("https://finnhub.io/api/v1/stock/metric?metric=all&symbol="+symbol);
            var request = HttpRequest.newBuilder(uri).header("X-Finnhub-Token",token)
                .timeout(Duration.ofSeconds(5)).build();
            var response = client.send(request,HttpResponse.BodyHandlers.ofByteArray());
            if(response.statusCode()!=200) return Optional.empty();
            return parse(mapper.readTree(response.body()).path("metric"));
        } catch(IOException | tools.jackson.core.JacksonException e) {
            return Optional.empty();
        } catch(InterruptedException e) {
            Thread.currentThread().interrupt();
            return Optional.empty();
        } finally {
            slots.release();
        }
    }

    static Optional<Values> parse(JsonNode metric) {
        var pe = number(metric,"peTTM");
        var eps = number(metric,"epsTTM");
        var margin = number(metric,"netProfitMarginTTM");
        if(pe==null && eps==null && margin==null) return Optional.empty();
        return Optional.of(new Values(pe,eps,margin,Instant.now()));
    }

    private static BigDecimal number(JsonNode node,String name) {
        return node.path(name).isNumber()?node.get(name).decimalValue():null;
    }
}
