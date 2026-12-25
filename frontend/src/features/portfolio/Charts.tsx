import { useText } from "@/services/translate";
import { useState } from "react";
import { money } from "../markets/data";
import { displayDate, type Detail } from "./data";

export function PriceStatus({ detail }: { detail: Detail }) {
  const tr = useText();

  const holdings = detail.summary.holdings;
  if (!holdings.length) return null;
  const dates = holdings.flatMap((h) => (h.quote ? [h.quote.day] : [])).sort();
  const first = dates[0],
    last = dates.at(-1);
  const missing = holdings.filter((h) => !h.quote).map((h) => h.symbol);
  const newer = last && detail.entries.some((e) => e.day > last);
  return (
    <div className="muted text-sm my-4 space-y-1" role="status">
      {last && (
        <p>
          {tr("Latest available closes ·")}{" "}
          {first !== last ? displayDate(first) + " – " : ""}
          {displayDate(last)}
          {tr(
            ". Weekends and market holidays use the previous available close.",
          )}
        </p>
      )}
      {newer && (
        <p>
          {tr(
            "Recent transactions are included in your balance. The chart will reflect them when new closes arrive.",
          )}
        </p>
      )}
      {missing.length > 0 && (
        <p>
          {tr("Missing closing prices for")} {missing.join(", ")}
          {tr(
            ". Totals and allocation need a price for every holding. Cash and recorded costs are still available.",
          )}
        </p>
      )}
    </div>
  );
}

export function ValueHistory({ points }: { points: Detail["history"] }) {
  const tr = useText();

  const [selected, setSelected] = useState<number | null>(null);
  const values = points.flatMap((p) => (p.value === null ? [] : [p.value]));
  const latest = points.reduce(
    (last, p, i) => (p.value === null ? last : i),
    -1,
  );
  const active = points[selected ?? latest] ?? points[latest];
  const low = Math.min(...values),
    high = Math.max(...values);
  const x = (i: number) => (i * 100) / (points.length - 1);
  const y = (v: number) =>
    high === low ? 50 : 90 - (80 * (v - low)) / (high - low);
  return (
    <section className="mt-8" aria-label={tr("Portfolio value history")}>
      <div className="flex justify-between items-baseline gap-2 flex-wrap">
        <h2 className="market-heading">{tr("Value history")}</h2>
        {active && (
          <p className="text-sm">
            <span className="muted">{displayDate(active.day)}</span> ·{" "}
            <strong>
              {active.value === null ? tr("Unavailable") : money(active.value)}
            </strong>
          </p>
        )}
      </div>
      {values.length < 2 ? (
        <p className="text-sm muted mt-3">
          {values.length === 1 && "One valuation is available. "}
          {tr(
            "The chart will appear when two dates have complete prices. Your recorded transaction prices stay unchanged.",
          )}
        </p>
      ) : (
        <>
          <div className="flex items-stretch gap-3 mt-4">
            <div className="flex flex-col justify-between text-xs muted py-2.5 max-w-[32%]">
              {high === low ? (
                <span className="my-auto">{money(high)}</span>
              ) : (
                <>
                  <span>{money(high)}</span>
                  <span>{money((high + low) / 2)}</span>
                  <span>{money(low)}</span>
                </>
              )}
            </div>
            <div
              className="relative h-40 mx-2 flex-1"
              onMouseLeave={() => setSelected(null)}
            >
              <svg
                aria-hidden="true"
                className="absolute inset-0 size-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient
                    id="portfolio-fill"
                    gradientUnits="userSpaceOnUse"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="100"
                  >
                    <stop stopColor="var(--primary)" stopOpacity=".18" />
                    <stop
                      offset="1"
                      stopColor="var(--primary)"
                      stopOpacity="0"
                    />
                  </linearGradient>
                </defs>
                {[10, 50, 90].map((n) => (
                  <path
                    key={n}
                    d={"M0 " + n + " H100"}
                    stroke="var(--border)"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                {points.map((p, i) => {
                  const prev = points[i - 1];
                  if (p.value === null || !prev || prev.value === null)
                    return null;
                  const d =
                    "M" +
                    x(i - 1) +
                    " " +
                    y(prev.value) +
                    " L" +
                    x(i) +
                    " " +
                    y(p.value);
                  return (
                    <g key={p.day}>
                      <path
                        d={d + " V100 H" + x(i - 1) + "Z"}
                        fill="url(#portfolio-fill)"
                      />
                      <path
                        d={d}
                        fill="none"
                        stroke="var(--primary)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    </g>
                  );
                })}
              </svg>
              {points.map((p, i) => (
                <button
                  key={p.day}
                  type="button"
                  aria-label={
                    displayDate(p.day) +
                    " " +
                    (p.value === null ? tr("Unavailable") : money(p.value))
                  }
                  className="absolute top-0 h-full"
                  style={{
                    left: Math.max(0, x(i) - 50 / (points.length - 1)) + "%",
                    width:
                      (i === 0 || i === points.length - 1 ? 50 : 100) /
                        (points.length - 1) +
                      "%",
                  }}
                  onMouseEnter={() => setSelected(i)}
                  onClick={() => setSelected(i)}
                  onFocus={() => setSelected(i)}
                  onBlur={() => setSelected(null)}
                >
                  {p.value !== null && (
                    <span
                      className={
                        "absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary " +
                        (active === p
                          ? "size-3 ring-2 ring-background"
                          : "size-1.5")
                      }
                      style={{
                        left:
                          i === 0
                            ? "0%"
                            : i === points.length - 1
                              ? "100%"
                              : "50%",
                        top: y(p.value) + "%",
                      }}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-between text-xs muted mt-1">
            <span>{displayDate(points[0].day)}</span>
            <span>{displayDate(points.at(-1)!.day)}</span>
          </div>
          <p className="mt-3 text-xs muted">
            {tr(
              "Recent daily values include deposits and withdrawals. Select a date to inspect it.",
            )}{" "}
            {points.some((p) => p.value === null) &&
              "Gaps mark dates with missing prices."}
          </p>
        </>
      )}
    </section>
  );
}

export function Allocation({ summary: s }: { summary: Detail["summary"] }) {
  const tr = useText();

  if (s.cashWeight === null) return null;
  const items = [
    ...s.holdings.map((h) => ({ name: h.symbol, weight: h.weight! })),
    { name: "Cash", weight: s.cashWeight },
  ];
  const colors = [
    "var(--primary)",
    "var(--portfolio-blue)",
    "var(--portfolio-gold)",
    "var(--portfolio-purple)",
    "var(--portfolio-coral)",
  ];
  const rows = items.map((item, i) => ({
    ...item,
    color:
      item.name === "Cash"
        ? "var(--secondary-text)"
        : colors[i % colors.length],
  }));
  const sum = rows.reduce((n, r) => n + r.weight, 0);
  return (
    <section className="mt-9">
      <h2 className="market-heading">{tr("Allocation by asset")}</h2>
      <div className="mt-5 grid gap-8 items-center sm:grid-cols-[11rem_1fr]">
        <div className="relative size-40 mx-auto grid place-items-center">
          <svg
            viewBox="0 0 120 120"
            className="absolute inset-0 size-full -rotate-90"
            aria-hidden="true"
          >
            {rows.map((r, i) => (
              <circle
                key={r.name}
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke={r.color}
                strokeWidth="15"
                pathLength={sum}
                strokeDasharray={r.weight + " " + sum}
                strokeDashoffset={
                  -rows.slice(0, i).reduce((n, row) => n + row.weight, 0)
                }
              />
            ))}
          </svg>
          <span className="text-center text-sm muted">
            <strong className="block text-2xl text-foreground">
              {s.holdings.length}
            </strong>
            {s.holdings.length === 1 ? tr("Holding") : tr("Holdings")}
          </span>
        </div>
        <div className="grid gap-4">
          {rows.map((r) => (
            <div
              key={r.name}
              className="grid grid-cols-[5rem_1fr_5rem] items-center gap-2 text-sm"
            >
              <span className="flex items-center gap-2">
                <span
                  className="size-2 rounded-full shrink-0"
                  style={{ background: r.color }}
                />
                {r.name}
              </span>
              <div className="h-2 bg-accent rounded-full">
                <div
                  className="h-full rounded-full"
                  style={{ width: r.weight + "%", background: r.color }}
                />
              </div>
              <span className="text-right">{r.weight.toFixed(2)}%</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
