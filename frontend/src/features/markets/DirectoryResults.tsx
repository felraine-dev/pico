import { useText } from "@/services/translate";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { searchMatch, useMarket, type Company } from "./data";
import { Failure } from "./Shared";
import { LoadingState } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";

type Page = {
  items: Company[];
  total: number;
  page: number;
  asOf: string | null;
};

export function DirectoryResults({ term }: { term: string }) {
  const tr = useText();

  const [query, setQuery] = useState("");
  const [kind, filter] = useState("");
  const [page, go] = useState(1);
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      go(1);
      setQuery(term);
    }, 300);
    return () => clearTimeout(timer);
  }, [term]);
  return (
    <section ref={section} className="my-5">
      <div
        role="group"
        aria-label={tr("Listing type")}
        className="flex flex-wrap border-b mb-4"
      >
        {["", "Stock", "ETF"].map((t) => (
          <button
            className="period"
            key={t}
            aria-pressed={kind === t}
            onClick={() => {
              filter(t);
              go(1);
            }}
          >
            {tr(t ? t + "s" : "All listings")}
          </button>
        ))}
      </div>
      {query !== term ? (
        <LoadingState />
      ) : term.trim() && !/[a-z0-9]/i.test(term) ? (
        <p>{tr("Enter a company name or ticker.")}</p>
      ) : (
        <Results
          query={query}
          page={page}
          kind={kind}
          go={(next) => {
            go(next);
            section.current?.scrollIntoView({ block: "start" });
          }}
        />
      )}
    </section>
  );
}
function Results({
  query,
  page,
  kind,
  go,
}: {
  query: string;
  page: number;
  kind: string;
  go: (page: number) => void;
}) {
  const tr = useText();

  const params = new URLSearchParams({ q: query, page: String(page), kind });
  const result = useMarket<Page>("/markets/search?" + params);
  if (result.error)
    return <Failure error={result.error} retry={result.refetch} />;
  if (!result.data) return <LoadingState />;
  const { total, items, asOf } = result.data;
  const pages = Math.ceil(total / 25);
  return (
    <>
      <div className="flex flex-wrap justify-between gap-2 text-sm muted">
        <span role="status">
          {total.toLocaleString(
            document.documentElement.dataset.locale || "en-US",
          )}{" "}
          {tr(total === 1 ? "listing" : "listings")}
        </span>
        <span>
          {asOf
            ? tr("Nasdaq directory") +
              " · " +
              new Date(asOf).toLocaleDateString(
                document.documentElement.dataset.locale || "en-US",
                {
                  timeZone: "America/New_York",
                },
              )
            : tr("Offline collection")}
        </span>
      </div>
      <p className="text-sm muted my-3">
        {tr(
          "Open a listing for details. Prices are available for selected symbols.",
        )}
      </p>
      <div className="divide-y">
        {items.map((company) => {
          const { alias } = searchMatch(company, query);
          return (
            <Link
              to={"/markets/" + company.symbol}
              key={company.symbol}
              className="quote-row directory-link"
            >
              <div className="min-w-0">
                <strong>{company.symbol}</strong>
                <div className="muted break-words">{company.name}</div>
                {alias && (
                  <span className="text-primary text-xs">
                    {tr("Matched on")} {alias}
                  </span>
                )}
              </div>
              <span className="muted text-sm">{company.sector}</span>
              <ArrowUpRight size={16} />
            </Link>
          );
        })}
      </div>
      {!items.length && (
        <p className="py-8">
          {tr("No matches. Try a different name or ticker.")}
        </p>
      )}
      {pages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-1 text-sm mt-4">
          <Button
            variant="outline"
            className="px-2"
            disabled={page <= 1}
            onClick={() => go(page - 1)}
          >
            {tr("Previous")}
          </Button>
          <span aria-live="polite">
            {page} / {pages}
          </span>
          <Button
            variant="outline"
            className="px-2"
            disabled={page >= pages}
            onClick={() => go(page + 1)}
          >
            {tr("Next")}
          </Button>
        </div>
      )}
    </>
  );
}
