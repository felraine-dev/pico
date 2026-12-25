import { useText } from "@/services/translate";
import { useTheme } from "@/providers/ThemeProvider";
import { PicoLoader } from "@/components/common/PicoLoader";
import { useEffect, useState } from "react";
import { Link, useParams, useOutletContext } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { LoadingState } from "@/components/layout/Layout";
import { Change, Info, Failure } from "./Shared";
import {
  money,
  percent,
  movement,
  date,
  useMarket,
  type Overview,
  type History,
  type Metrics,
  type Quote,
} from "./data";
import { PriceChart } from "./PriceChart";
import { WatchButton } from "../intelligence/Intelligence";

function HistoryView({ symbol }: { symbol: string }) {
  const tr = useText();

  const { session } = useTheme();
  const [range, choose] = useState(session?.user.chartRange ?? "1M");
  const query = useMarket<History>(
    "/stocks/" + symbol + "/history?range=" + range,
  );
  const [last, setLast] = useState<{
    range: string;
    points: History["points"];
  }>();
  useEffect(() => {
    if (query.data && query.data.points.length > 1)
      setLast({ range, points: query.data.points });
  }, [range, query.data]);
  const points = query.data?.points ?? last?.points;
  const displayed = query.data ? range : last?.range;

  return (
    <section className="my-9">
      <div
        role="group"
        aria-label={tr("Chart period")}
        className="flex flex-wrap gap-1 border-b"
      >
        {["1D", "1W", "1M", "3M", "6M", "1Y", "5Y", "Lifetime"].map((r) => (
          <button
            key={tr(r)}
            className="period"
            aria-pressed={range === r}
            onClick={() => choose(r)}
          >
            {r}
          </button>
        ))}
      </div>
      {query.error && <Failure error={query.error} retry={query.refetch} />}
      {query.error && last && (
        <p>
          {tr("Still showing")} {last.range}
        </p>
      )}
      {!points ? (
        query.error ? null : (
          <div className="price-chart">
            <LoadingState />
          </div>
        )
      ) : points.length < 2 ? (
        <p>{tr("Too few prices for this period.")}</p>
      ) : (
        <>
          <PriceChart
            points={points}
            intraday={displayed === "1D"}
            pending={
              query.isPending
                ? "Showing " + displayed + " · Updating to " + range
                : undefined
            }
          />
          <p className="muted text-xs mt-5">
            {displayed === "1D"
              ? "Five-minute bars · " +
                date(points[0].time * 1000) +
                " · May include extended hours."
              : "Daily closes · Longer ranges show a sample of trading days."}{" "}
            {displayed === "Lifetime" &&
              "Earliest available data shown. History may start after the company went public."}
          </p>
        </>
      )}
    </section>
  );
}

function Statistics({ quote }: { quote: Quote }) {
  const tr = useText();

  const query = useMarket<Metrics>(
    "/stocks/" + quote.company.symbol + "/metrics",
  );
  const bar = quote.latest!;
  const ratios = query.data?.fundamentals;
  const rows = [
    [
      "Open",
      money(bar.open),
      "The first recorded trade price in this daily bar.",
    ],
    [
      "Previous close",
      money(quote.previous!),
      "The closing price of the preceding session. Pico uses it to calculate the daily percentage change.",
    ],
    [
      "Day range",
      money(bar.low) + " – " + money(bar.high),
      "The lowest and highest prices recorded in this daily bar.",
    ],
    [
      "Volume",
      bar.volume.toLocaleString(
        document.documentElement.dataset.locale || "en-US",
      ),
      "The number of shares traded in this session. One share can trade many times.",
    ],
  ];
  if (query.data) {
    rows.push(
      [
        "52-week range",
        money(query.data.low) + " – " + money(query.data.high),
        "The lowest and highest prices in up to 52 weeks of available history. These are historical observations, not price targets.",
      ],
      [
        "Average volume",
        query.data.averageVolume.toLocaleString(
          document.documentElement.dataset.locale || "en-US",
        ),
        "The average daily share volume over the last 30 available sessions. Compare it with today’s volume to gauge activity.",
      ],
    );
  }
  return (
    <section className="border-t pt-7">
      <h2 className="market-heading">{tr("Trading activity")}</h2>
      <dl className="grid sm:grid-cols-2 gap-x-12 mt-3">
        {rows.map(([label, value, copy]) => (
          <div
            className="flex flex-wrap gap-2 justify-between py-4 border-b"
            key={label}
          >
            <dt>
              <Info label={label} copy={copy} />
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {quote.company.sector !== "ETF" && (
        <section className="mt-8">
          <h2 className="market-heading">{tr("Company fundamentals")}</h2>
          {ratios ? (
            <>
              <p className="muted text-sm my-3">
                {tr("Finnhub · Trailing 12 months · Retrieved")}{" "}
                {date(ratios.fetchedAt)}
              </p>
              <dl className="grid sm:grid-cols-3 gap-5">
                <div>
                  <dt>
                    <Info
                      label="P/E ratio"
                      copy="The price-to-earnings ratio divides the share price by annual earnings per share. A P/E of 20 means investors pay $20 per dollar of annual earnings. A loss can make this comparison misleading."
                    />
                  </dt>
                  <dd>{ratios.pe?.toFixed(2) ?? tr("Unavailable")}</dd>
                </div>
                <div>
                  <dt>
                    <Info
                      label="Earnings per share"
                      copy="Profit attributable to common shareholders divided by the weighted average share count."
                    />
                  </dt>
                  <dd>
                    {ratios.eps == null ? tr("Unavailable") : money(ratios.eps)}
                  </dd>
                </div>
                <div>
                  <dt>
                    <Info
                      label="Net margin"
                      copy="The share of revenue left after expenses and taxes. A margin of 10% means $10 in profit for every $100 of revenue."
                    />
                  </dt>
                  <dd>
                    {ratios.netMargin == null
                      ? tr("Unavailable")
                      : percent(ratios.netMargin / 100)}
                  </dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="muted mt-3">
              {query.isPending ? (
                <PicoLoader compact />
              ) : (
                "Earnings and valuation figures are unavailable for this feed."
              )}
            </p>
          )}
        </section>
      )}
      {query.error && <Failure error={query.error} retry={query.refetch} />}
    </section>
  );
}
export function Details() {
  const tr = useText();

  const { symbol = "" } = useParams();
  const query = useMarket<Overview>(
    "/stocks/" + encodeURIComponent(symbol) + "/quote",
  );
  const stock = query.data?.stocks[0];
  const { remember } = useOutletContext<{ remember: (name: string) => void }>();
  useEffect(() => {
    if (stock) remember(stock.company.symbol);
  }, [stock, remember]);
  return (
    <article className="market">
      <Link
        className="inline-flex gap-1 items-center muted text-sm mb-7"
        to="/markets"
      >
        <ChevronLeft size={17} /> {tr("Markets")}
      </Link>
      {query.error ? (
        <Failure error={query.error} retry={query.refetch} />
      ) : !stock ? (
        <LoadingState />
      ) : (
        <>
          <p className="muted text-sm mb-2">
            {stock.company.symbol} · {stock.company.sector}
          </p>
          <div className="flex flex-wrap items-center gap-4 justify-between">
            <h1 className="market-title">{stock.company.name}</h1>
            <WatchButton symbol={stock.company.symbol} />
          </div>
          <p className="muted mt-3 max-w-xl">{stock.company.about}</p>
          {stock.latest ? (
            <>
              <div className="flex items-baseline gap-3 flex-wrap mt-8">
                <strong className="text-4xl tracking-tight font-medium">
                  {money(stock.latest.close)}
                </strong>
                <Change amount={movement(stock)} />
                <span className="muted text-sm">{tr("daily change")}</span>
              </div>
              <p className="muted text-sm mt-2">
                {query.data?.source} {tr("· USD · Daily close")}{" "}
                {date(stock.latest.time)}
              </p>
              <HistoryView key={symbol} symbol={stock.company.symbol} />
              <Statistics quote={stock} />
              <p className="mt-8 text-xs muted">
                {tr("Charts by")}{" "}
                <a className="underline" href="https://www.tradingview.com/">
                  TradingView Lightweight Charts™
                </a>
                {tr(". For education only.")}
              </p>
            </>
          ) : (
            <p>{tr("Pricing unavailable for this symbol.")}</p>
          )}
        </>
      )}
    </article>
  );
}
