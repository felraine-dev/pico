import { useText } from "@/services/translate";
import { useState, useLayoutEffect, useRef, useMemo } from "react";
import { Link } from "react-router-dom";
import { money } from "../markets/data";
import { Info } from "../markets/Shared";
import { Allocation, ValueHistory, PriceStatus } from "../portfolio/Charts";
import { displayDate, type Detail } from "../portfolio/data";

const pct = (n: number) => (n > 0 ? "+" : "") + n.toFixed(2) + "%";
const ranked = (data: Record<string, number>) =>
  Object.entries(data).sort((a, b) => b[1] - a[1]);

const names: Record<string, string> = {
  SPY: "S&P 500",
  QQQ: "Nasdaq-100",
  DIA: "Dow Jones Industrial Average",
  VTI: "Total US market",
  VOO: "Vanguard S&P 500",
  VXUS: "International ex-US",
};
type Series = Detail["analytics"]["comparisons"][string];
type Vertex = { x: number; portfolio: number; benchmark: number };
type Line = "portfolio" | "benchmark";

function geometry(points: Series) {
  const all = points.flatMap((p) => [p.portfolio, p.benchmark]);
  const low = Math.min(...all),
    high = Math.max(...all);
  const y = (n: number) =>
    high === low ? 50 : 92 - (84 * (n - low)) / (high - low);
  return {
    zero: y(0),
    vertices: points.map((p, i) => ({
      x: (100 * i) / (points.length - 1),
      portfolio: y(p.portfolio),
      benchmark: y(p.benchmark),
    })),
  };
}

function sample(vertices: Vertex[], x: number, key: Line) {
  const i = vertices.findIndex((p) => p.x >= x);
  if (i < 0) return vertices[vertices.length - 1][key];
  if (i === 0) return vertices[0][key];
  const a = vertices[i - 1],
    b = vertices[i];
  return a[key] + ((b[key] - a[key]) * (x - a.x)) / (b.x - a.x);
}

function useChartMotion(points: Series) {
  const target = useMemo(() => geometry(points), [points]);
  const current = useRef(target);
  const [transition, draw] = useState<typeof target | null>(null);
  useLayoutEffect(() => {
    const from = current.current;
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    if (from === target) {
      current.current = target;
      return;
    }
    // Include both sets of turns, even when the portfolios cover different dates.
    const xs = [
      ...new Set([...from.vertices, ...target.vertices].map((p) => p.x)),
    ].sort((a, b) => a - b);
    const start = performance.now();
    let frame: number;
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / 560));
      if (t === 1 || !motion.matches) {
        current.current = target;
        draw(null);
        return;
      }
      const k = t * t * (3 - 2 * t);
      const mix = (a: number, b: number) => a + (b - a) * k;
      const at = (x: number, key: Line) =>
        mix(sample(from.vertices, x, key), sample(target.vertices, x, key));
      current.current = {
        zero: mix(from.zero, target.zero),
        vertices: xs.map((x) => ({
          x,
          portfolio: at(x, "portfolio"),
          benchmark: at(x, "benchmark"),
        })),
      };
      draw(current.current);
      frame = requestAnimationFrame(tick);
    }
    tick(start);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return transition ?? target;
}

function Comparison({
  points,
  symbol,
}: {
  symbol: string;
  points: Detail["analytics"]["comparisons"][string];
}) {
  const tr = useText();

  if (points.length < 2)
    return (
      <p className="muted mt-4">
        {points.length === 1
          ? tr(
              "One matching date so far. Check back after the next close with complete prices.",
            )
          : tr(
              "No matching dates yet. The chart needs two dates with both a portfolio value and a benchmark price. For a new portfolio, check back after two weekday closes.",
            )}
      </p>
    );
  return <Plot points={points} symbol={symbol} />;
}
function Plot({ points, symbol }: { points: Series; symbol: string }) {
  const tr = useText();

  const [index, select] = useState<number>();
  const { zero, vertices } = useChartMotion(points);
  const last = points.length - 1;
  const active = points[index ?? last] ?? points[last];
  const x = (i: number) => (100 * i) / last;
  return (
    <>
      <div
        className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-4 tabular-nums"
        aria-live="polite"
      >
        <span className="inline-flex items-center gap-2">
          <span className="w-6 border-t-2 border-primary" />
          {tr("Portfolio")} <strong>{pct(active.portfolio)}</strong>
        </span>
        <span className="inline-flex items-center gap-2">
          <span
            className="w-6 border-t-2 border-dashed"
            style={{ borderColor: "var(--portfolio-blue)" }}
          />
          {symbol} <strong>{pct(active.benchmark)}</strong>
        </span>
        <span className="muted text-sm sm:ml-auto">
          {displayDate(active.day)}
        </span>
      </div>
      <div
        className="relative h-48 my-4"
        onMouseLeave={() => select(undefined)}
      >
        <svg
          aria-hidden="true"
          className="size-full overflow-visible"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <path
            d={"M0 " + zero + " H100"}
            stroke="var(--border)"
            vectorEffect="non-scaling-stroke"
          />
          {(["portfolio", "benchmark"] as const).map((key) => (
            <polyline
              key={key}
              fill="none"
              stroke={
                key === "benchmark" ? "var(--portfolio-blue)" : "var(--primary)"
              }
              strokeWidth={key === "benchmark" ? 2.5 : 3}
              strokeDasharray={key === "benchmark" ? "6 5" : undefined}
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              points={vertices.map((p) => p.x + "," + p[key]).join(" ")}
            />
          ))}
        </svg>
        {points.map((p, i) => (
          <button
            key={p.day}
            aria-label={
              displayDate(p.day) +
              ", Portfolio " +
              pct(p.portfolio) +
              ", " +
              symbol +
              " " +
              pct(p.benchmark)
            }
            className="absolute top-0 h-full"
            style={{
              left: Math.max(0, x(i) - 50 / last) + "%",
              width: (i === 0 || i === last ? 50 : 100) / last + "%",
            }}
            onFocus={() => select(i)}
            onBlur={() => select(undefined)}
            onMouseEnter={() => select(i)}
            onClick={() => select(i)}
          />
        ))}
        <div
          className="absolute top-0 h-full border-l pointer-events-none"
          style={{ left: x(points.indexOf(active)) + "%" }}
        >
          {(["portfolio", "benchmark"] as const).map((k) => (
            <span
              key={k}
              className={
                "absolute rounded-full size-2.5 -translate-x-1/2 -translate-y-1/2 " +
                (k === "benchmark"
                  ? "bg-[var(--portfolio-blue)]"
                  : "bg-primary")
              }
              style={{
                top: sample(vertices, x(points.indexOf(active)), k) + "%",
              }}
            />
          ))}
        </div>
      </div>
      <div className="flex justify-between muted text-xs">
        <span>{displayDate(points[0].day)}</span>
        <span>{displayDate(points[last].day)}</span>
      </div>
      <p className="text-sm muted mt-4">
        {tr(
          "Both start at 0% on the first shared close. Portfolio returns exclude deposits and withdrawals and include recorded dividends.",
        )}{" "}
        {symbol} {tr("shows price changes only.")}
      </p>
    </>
  );
}

export function Analytics({
  detail,
  pending,
}: {
  detail: Detail;
  pending: boolean;
}) {
  const tr = useText();

  const { summary: s, analytics: a, book } = detail;
  const [choice, choose] = useState("SPY");
  const options = Object.keys(names);
  const symbol = choice;
  const holdings = s.holdings
    .filter((h) => h.gainPct !== null)
    .sort((a, b) => b.gainPct! - a.gainPct!);
  const biggest = s.holdings.reduce<(typeof holdings)[number] | undefined>(
    (best, h) =>
      h.weight !== null && (!best || h.weight > best.weight!) ? h : best,
    undefined,
  );
  const income = ranked(a.income);
  return (
    <>
      <div className="flex justify-between flex-wrap gap-3 muted text-sm mb-6">
        <span role="status">
          {pending
            ? "Showing " + book.name + " while switching…"
            : detail.source + " · USD"}
        </span>
        <Link className="underline" to={"/portfolios/" + book.id}>
          {tr("View holdings")}
        </Link>
      </div>
      <section className="panel p-5 sm:p-7">
        <div className="flex flex-wrap items-baseline gap-3 justify-between">
          <h2 className="market-heading">
            {tr("Performance vs.")} {symbol}
          </h2>
          <div className="flex flex-wrap items-center gap-3 max-w-full">
            <Info
              label="Benchmark"
              copy="Compare your portfolio with an ETF over the same dates. Pico treats deposits as available at the start of each interval and withdrawals as leaving at the end."
            />

            <select
              aria-label={tr("Compare with")}
              value={symbol}
              onChange={(e) => choose(e.target.value)}
              className="min-w-0 max-w-full rounded-lg border bg-background p-2 text-sm"
            >
              {options.map((k) => (
                <option key={k} value={k}>
                  {k} · {names[k]}
                </option>
              ))}
            </select>
          </div>
        </div>
        {detail.entries.length > 0 && (
          <Comparison symbol={symbol} points={a.comparisons[symbol] ?? []} />
        )}
      </section>
      {!detail.entries.length ? (
        <div className="panel p-6 mt-6">
          {tr("Record your first transaction to see analytics.")}{" "}
          <Link className="underline" to={"/transactions?portfolio=" + book.id}>
            {tr("Add an entry")}
          </Link>
        </div>
      ) : (
        <>
          <PriceStatus detail={detail} />
          <ValueHistory points={detail.history} />
          <div className="grid lg:grid-cols-2 gap-x-12 gap-y-8 mt-9">
            <section>
              <h2 className="market-heading">
                {tr("Open holdings by return")}
              </h2>
              <p className="muted text-sm my-3">
                {tr(
                  "Highest to lowest gain on remaining cost, excluding dividends. Holding periods vary.",
                )}
              </p>
              {holdings.map((h) => (
                <Link
                  key={h.symbol}
                  className="flex justify-between gap-2 border-t py-3 hover:underline"
                  to={"/markets/" + h.symbol}
                >
                  <strong>{h.symbol}</strong>
                  <span className="ml-auto">{money(h.unrealized!)}</span>
                  <span className={h.gainPct! < 0 ? "decline" : "text-primary"}>
                    {pct(h.gainPct!)}
                  </span>
                </Link>
              ))}
              {!s.holdings.length && <p>{tr("No open holdings.")}</p>}
              {holdings.length < s.holdings.length && (
                <p className="muted">
                  Some returns are unavailable. Only priced holdings with a
                  positive cost basis are ranked.
                </p>
              )}
            </section>
            <section>
              <h2 className="market-heading">{tr("Dividend income")}</h2>
              <p className="text-2xl my-3">
                {money(s.dividends)}{" "}
                <span className="muted text-sm">{tr("Lifetime")}</span>
              </p>
              {income.length ? (
                income.map(([symbol, value]) => (
                  <div
                    className="flex justify-between border-t py-3"
                    key={symbol}
                  >
                    <strong>{symbol}</strong>
                    {money(value)}
                  </div>
                ))
              ) : (
                <p className="muted">{tr("No dividends recorded.")}</p>
              )}
            </section>
          </div>
          {s.cashWeight === null ? (
            <p className="muted mt-8">
              {tr(
                "Allocation needs a positive total and prices for all holdings.",
              )}
            </p>
          ) : (
            <>
              <Allocation summary={s} />
              <section className="mt-9">
                <h2 className="market-heading">{tr("Sector allocation")}</h2>
                <p className="muted my-3 text-sm">
                  {tr(
                    "ETFs are grouped together. Their underlying companies may overlap with your stocks.",
                  )}
                </p>
                {ranked(a.sectors).map(([label, value]) => (
                  <div
                    key={label}
                    className="grid grid-cols-[8rem_1fr_4.5rem] items-center gap-2 py-2 text-sm"
                  >
                    <span>{tr(label)}</span>
                    <div className="h-2 bg-accent rounded-full">
                      <div
                        className="bg-primary rounded-full h-full"
                        style={{ width: value + "%" }}
                      />
                    </div>
                    <span className="text-right">{value.toFixed(2)}%</span>
                  </div>
                ))}
                {biggest && (
                  <p className="mt-5 border-l-2 border-primary pl-4">
                    {tr("Your largest holding,")}{" "}
                    <strong>{biggest.symbol}</strong>
                    {tr(", accounts for")} {biggest.weight!.toFixed(2)}
                    {tr("% of your portfolio including cash.")}
                  </p>
                )}
              </section>
            </>
          )}
        </>
      )}
    </>
  );
}
