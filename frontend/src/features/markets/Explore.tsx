import { useText } from "@/services/translate";
import { DirectoryResults } from "./DirectoryResults";
import { WatchSummary } from "../intelligence/Intelligence";
import { useState } from "react";
import { Link, useSearchParams, useOutletContext } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";
import { useTheme } from "@/providers/ThemeProvider";
import { LoadingState, EmptyState } from "@/components/layout/Layout";
import {
  date,
  money,
  movement,
  searchStocks,
  useMarket,
  type Overview,
  type Quote,
} from "./data";
import { Rows, Trend, Change, Info, Failure } from "./Shared";

function SearchField({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const tr = useText();

  return (
    <label className="flex flex-1 gap-3 items-center border px-4 rounded-lg bg-card focus-within:ring-1 min-w-0">
      <Search className="muted shrink-0" size={18} />
      <input
        className="py-3 min-w-0 w-full focus-visible:outline-none"
        type="search"
        placeholder={tr("Company, brand or ticker")}
        aria-label={tr("Company, brand or ticker")}
        maxLength={50}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
const benchmarks: Record<string, string> = {
  SPY: "S&P 500",
  QQQ: "Nasdaq 100",
  DIA: "Dow Jones",
};

function Dashboard({ stocks }: { stocks: Quote[] }) {
  const tr = useText();

  const { session } = useTheme();
  const { recent } = useOutletContext<{ recent: string[] }>();
  const [term, setTerm] = useState("");
  const companies = stocks.filter(
    (q) => q.latest && q.company.sector !== "ETF",
  );
  const ranked = companies.sort((a, b) => movement(b) - movement(a));
  const [rising, setRising] = useState(session?.user.rising ?? true);
  const movers = ranked.filter((q) =>
    rising ? movement(q) > 0 : movement(q) < 0,
  );
  const visible = (rising ? movers : movers.reverse()).slice(0, 5);
  return (
    <>
      <div className="flex justify-between gap-4 flex-wrap items-center mb-8">
        <h1 className="market-title">
          {tr("Hello,")} {session?.user.fullName.split(" ")[0]}.
        </h1>
        <div className="w-full sm:w-72">
          <SearchField value={term} onChange={setTerm} />
        </div>
      </div>
      {!term.trim() && (
        <>
          <WatchSummary stocks={stocks} />
          <div className="flex items-center gap-4">
            <h2 className="market-heading">{tr("US market overview")}</h2>
            <Info
              label="ETFs"
              copy="An exchange-traded fund holds a basket of investments. These three funds follow different US indexes. Their share prices differ from index levels."
            />
          </div>
          <div className="grid md:grid-cols-3 my-5 border-y divide-y md:divide-y-0 md:divide-x">
            {stocks
              .filter((q) => benchmarks[q.company.symbol])
              .map((q) => (
                <Link
                  className="py-6 md:px-4 first:pl-0 last:pr-0 hover:no-underline"
                  key={q.company.symbol}
                  to={"/markets/" + q.company.symbol}
                >
                  <div className="text-sm">
                    {benchmarks[q.company.symbol]}{" "}
                    <span className="muted ml-1">{q.company.symbol}</span>
                  </div>
                  {q.latest ? (
                    <div className="flex justify-between flex-wrap items-center gap-2 mt-3">
                      <div>
                        <div className="text-2xl font-medium tracking-tight">
                          {money(q.latest.close)}
                        </div>
                        <Change amount={movement(q)} />
                      </div>
                      <Trend quote={q} />
                    </div>
                  ) : (
                    "Unavailable"
                  )}
                  {q.latest && (
                    <p className="muted text-xs mt-2">{date(q.latest.time)}</p>
                  )}
                </Link>
              ))}
          </div>
        </>
      )}
      <div className="flex items-center justify-between gap-3 flex-wrap mt-9 mb-3">
        <h2 className="market-heading">
          {term.trim() ? tr("Search results") : tr("Daily movers")}
        </h2>
        {!term.trim() && (
          <div>
            {["Gainers", "Losers"].map((name, i) => (
              <button
                className="period"
                key={name}
                aria-pressed={rising === (i === 0)}
                onClick={() => setRising(i === 0)}
              >
                {tr(name)}
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="muted text-sm mb-3">
        {term.trim()
          ? tr("Search across US listings.")
          : tr(
              "From {count} companies with prices. Changes compare the latest two daily closes.",
            ).replace("{count}", String(companies.length))}
      </p>
      {term.trim() ? (
        <DirectoryResults term={term} />
      ) : visible.length ? (
        <Rows items={visible} term={term} />
      ) : (
        <EmptyState>{tr("No matching stocks in this group.")}</EmptyState>
      )}
      <Link
        className="inline-flex gap-2 items-center mt-6 text-primary font-medium"
        to="/markets"
      >
        {tr("Explore markets")} <ArrowRight size={16} />
      </Link>
      {!term.trim() && recent.length > 0 && (
        <section className="mt-10">
          <h2 className="market-heading mb-3">{tr("Recently viewed")}</h2>
          <Rows
            items={recent.flatMap((symbol) =>
              stocks.filter((q) => q.company.symbol === symbol),
            )}
          />
        </section>
      )}
      <aside className="mt-10 border-l-2 border-primary pl-5 max-w-xl">
        <strong>{tr("Why can two funds move in opposite directions?")}</strong>
        <p className="muted mt-2">
          {tr(
            "Each fund holds a different mix of companies. A move in technology shares may affect one fund more than another. Open a fund above to see what it tracks.",
          )}
        </p>
      </aside>
    </>
  );
}

function Featured({ stocks }: { stocks: Quote[] }) {
  const tr = useText();

  const [params, set] = useSearchParams();
  const term = params.get("q") || "",
    sector = params.get("sector") || "",
    sort = params.get("sort") || (term.trim() ? "relevance" : "symbol");

  function update(key: string, v: string) {
    const next = new URLSearchParams(params);
    if (v) next.set(key, v);
    else next.delete(key);
    set(next, { replace: true });
  }
  const visible = searchStocks(stocks, term)
    .filter((q) => !sector || q.company.sector === sector)
    .sort((a, b) =>
      sort === "relevance"
        ? 0
        : sort === "symbol"
          ? a.company.symbol.localeCompare(b.company.symbol)
          : !a.latest || !b.latest
            ? Number(!!b.latest) - Number(!!a.latest)
            : sort === "price"
              ? b.latest.close - a.latest.close
              : (sort === "down" ? -1 : 1) * (movement(b) - movement(a)),
    );
  return (
    <>
      <div className="grid lg:flex gap-3 my-7">
        <select
          aria-label={tr("Sector")}
          className="market-select"
          value={sector}
          onChange={(e) => update("sector", e.target.value)}
        >
          <option value="">{tr("All sectors")}</option>
          {[...new Set(stocks.map((q) => q.company.sector))].sort().map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label={tr("Sort by")}
          className="market-select"
          value={sort}
          onChange={(e) => update("sort", e.target.value)}
        >
          <option value="relevance">{tr("Best match")}</option>
          <option value="symbol">{tr("Symbol A–Z")}</option>
          <option value="price">{tr("Highest price")}</option>
          <option value="up">{tr("Biggest rise")}</option>
          <option value="down">{tr("Biggest fall")}</option>
        </select>
      </div>
      <div className="flex justify-between gap-3 items-center border-b pb-3">
        <span role="status" className="muted text-sm">
          {visible.length} {tr(visible.length === 1 ? "result" : "results")}
        </span>
        <Info
          label="Daily change"
          copy="The percentage difference between the last two daily closing prices. The small charts show recent daily closes and each has its own scale."
        />
      </div>
      {visible.length ? (
        <Rows items={visible} term={term} />
      ) : (
        <EmptyState>
          {tr("No matches in this collection.")}
          <button className="underline" onClick={() => set({})}>
            {tr("Clear filters")}
          </button>
        </EmptyState>
      )}
    </>
  );
}

export function Explore({ dashboard = false }: { dashboard?: boolean }) {
  const tr = useText();

  const [params, set] = useSearchParams();
  const term = params.get("q") || "";
  const featured = params.get("view") === "featured";
  if (dashboard) return <OverviewPanel dashboard />;
  return (
    <div className="market">
      <h1 className="market-title">{tr("Markets")}</h1>
      <p className="muted mt-3 mb-6">
        {tr("Search US stocks and ETFs by name, brand or ticker.")}
      </p>
      <SearchField
        value={term}
        onChange={(v) => set(v ? { q: v } : {}, { replace: true })}
      />
      <div className="mt-5 flex flex-wrap gap-5">
        <Link
          className={!featured ? "font-semibold text-primary" : "muted"}
          to="/markets"
        >
          {tr("Directory")}
        </Link>
        <Link
          className={featured ? "font-semibold text-primary" : "muted"}
          to="/markets?view=featured"
        >
          {tr("Featured prices")}
        </Link>
      </div>
      {featured ? (
        <OverviewPanel dashboard={false} />
      ) : (
        <DirectoryResults term={term} />
      )}
    </div>
  );
}
function OverviewPanel({ dashboard }: { dashboard: boolean }) {
  const query = useMarket<Overview>("/markets/overview");
  if (query.error) return <Failure error={query.error} retry={query.refetch} />;
  if (!query.data) return <LoadingState />;
  return (
    <div className="market">
      <p className="text-sm muted mb-4">{query.data.source} · USD</p>
      {dashboard ? (
        <Dashboard stocks={query.data.stocks} />
      ) : (
        <Featured stocks={query.data.stocks} />
      )}
    </div>
  );
}
