package com.pico.security;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
final class AuthLimits {
    private final JdbcTemplate db;

    AuthLimits(JdbcTemplate db) { this.db = db; }

    // PostgreSQL serializes updates per bucket. Keep only the newest max timestamps.
    long retrySeconds(String key, int max, int minutes) {
        int admitted = db.update("""
            INSERT INTO auth_limits(bucket,hits)
            VALUES (sha256(convert_to(?, 'UTF8')), ARRAY[clock_timestamp()])
            ON CONFLICT (bucket) DO UPDATE
            SET hits = array_prepend(clock_timestamp(), auth_limits.hits[1:?])
            WHERE auth_limits.hits[?] IS NULL
               OR auth_limits.hits[?] <= clock_timestamp() - make_interval(mins => ?)
            """, key, max-1, max, max, minutes);
        if (admitted == 1) return 0;
        return db.queryForObject("""
            SELECT greatest(1, ceil(extract(epoch FROM
                max(hits[?]) + make_interval(mins => ?) - clock_timestamp())))::bigint
            FROM auth_limits WHERE bucket=sha256(convert_to(?, 'UTF8'))
            """, Long.class, max, minutes, key);
    }

    @Scheduled(fixedDelayString="PT15M", initialDelayString="PT1M")
    void expire() {
        db.update("DELETE FROM auth_limits WHERE hits[1] < now() - interval '15 minutes'");
    }
}
