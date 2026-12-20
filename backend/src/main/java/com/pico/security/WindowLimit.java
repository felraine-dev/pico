package com.pico.security;

import java.time.Duration;
import java.util.ArrayDeque;
import java.util.function.LongSupplier;

public final class WindowLimit {
    private final ArrayDeque<Long> hits = new ArrayDeque<>();
    private final LongSupplier clock;

    public WindowLimit() { this(System::nanoTime); }
    public WindowLimit(LongSupplier clock) { this.clock = clock; }

    public synchronized long retrySeconds(int maximum, Duration window) {
        long now = clock.getAsLong();
        long cutoff = now - window.toNanos();
        while (!hits.isEmpty() && hits.peek() <= cutoff) hits.remove();
        if (hits.size() >= maximum) return Math.ceilDiv(hits.peek() - cutoff, 1_000_000_000L);
        hits.add(now);
        return 0;
    }
}
