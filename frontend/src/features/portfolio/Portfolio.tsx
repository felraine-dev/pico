import { useText } from "@/services/translate";
import { Analytics } from "../analytics/Analytics";
import { ValueHistory, Allocation, PriceStatus } from "./Charts";
import { displayDate } from "./data";
import { useState } from "react";
import { Dialog } from "radix-ui";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { ArrowUpRight, ChevronLeft, Plus, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PicoLoader } from "@/components/common/PicoLoader";
import { Failure, Info } from "../markets/Shared";
import { money } from "../markets/data";
import {
  field,
  shares,
  unitPrice,
  useBooks,
  usePortfolio,
  useSave,
  type Book,
  type Detail,
} from "./data";
import { Transactions } from "./Transactions";

function Create({ empty }: { empty: boolean }) {
  const tr = useText();

  const save = useSave();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (save.isPending) return;
        save.reset();
        setOpen(next);
      }}
    >
      <Dialog.Trigger asChild>
        <Button>
          <Plus size={16} />
          {tr("New portfolio")}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm" />
        <Dialog.Content className="panel fixed z-50 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(28rem,92vw)] max-h-[90dvh] overflow-y-auto p-6">
          <Dialog.Title className="market-heading">
            {empty ? "Create your first portfolio" : tr("New portfolio")}
          </Dialog.Title>
          <Dialog.Description className="text-sm muted mt-2">
            {tr(
              "Give your portfolio a name you’ll recognize when recording transactions.",
            )}
          </Dialog.Description>
          <form
            className="mt-5 grid gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              const name = String(
                new FormData(e.currentTarget).get("name"),
              ).trim();
              if (name)
                save.mutate(
                  { path: "", body: { name } },
                  {
                    onSuccess: async (response) => {
                      const book: Book = await response.json();
                      navigate("/portfolios/" + book.id);
                    },
                  },
                );
            }}
          >
            <label className="text-sm">
              {tr("Portfolio name")}
              <input
                className={field}
                name="name"
                maxLength={60}
                required
                pattern={String.raw`.*\S.*`}
                placeholder={tr("e.g. Long-term savings")}
              />
            </label>
            {save.error && <p role="alert">{save.error.message}</p>}
            <div className="flex gap-3 flex-wrap">
              <Button disabled={save.isPending}>
                {tr("Create portfolio")}
              </Button>
              <Dialog.Close asChild>
                <Button
                  type="button"
                  variant="outline"
                  disabled={save.isPending}
                >
                  {tr("Cancel")}
                </Button>
              </Dialog.Close>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Portfolios() {
  const tr = useText();

  const books = useBooks();
  if (books.error) return <Failure error={books.error} retry={books.refetch} />;
  if (!books.data) return <PicoLoader />;
  return (
    <article className="market">
      <div className="flex justify-between flex-wrap items-start gap-6">
        <div>
          <h1 className="market-title">{tr("Portfolios")}</h1>
          <p className="muted mt-3 max-w-md">
            {tr(
              "Track your investments in USD. Entries are private records and never place orders.",
            )}
          </p>
        </div>
        <Create empty={!books.data.length} />
      </div>
      <div className="divide-y mt-7">
        {books.data.map((b) => (
          <Link
            key={b.id}
            to={"/portfolios/" + b.id}
            className="flex gap-4 py-6 items-center hover:text-primary"
          >
            <Wallet size={19} className="shrink-0" />
            <strong className="text-xl break-all">{b.name}</strong>
            <ArrowUpRight size={18} className="ml-auto shrink-0" />
          </Link>
        ))}
      </div>
    </article>
  );
}

function Amount({ value }: { value: number | null }) {
  const tr = useText();

  return (
    <span
      className={
        value === null
          ? "muted"
          : value < 0
            ? "decline"
            : value > 0
              ? "text-primary"
              : ""
      }
    >
      {value === null ? tr("Unavailable") : money(value)}
    </span>
  );
}

function GainPercent({ value }: { value: number | null }) {
  return value === null ? null : (
    <span className="text-xs muted whitespace-nowrap">
      {value > 0 ? "+" : ""}
      {value.toFixed(2)}%
    </span>
  );
}

const explanations: Record<string, string> = {
  Cash: "Money in this portfolio that is available to invest or withdraw.",
  "Net deposits":
    "Deposits minus withdrawals. Moving your own money in or out does not count as investment profit.",
  "Realized P&L":
    "Profit or loss on shares you sold. Pico subtracts selling fees and the cost of those shares from the sale proceeds.",
  "Unrealized P&L":
    "Profit or loss on shares you still own. This changes as prices move.",
  Dividends: "Payments you recorded from companies or funds you own.",
  "Avg. cost":
    "Your remaining cost basis divided by the number of shares you own.",
  "Cost basis":
    "The purchase cost of the shares you still own, including buy fees. Pico uses the average cost when you sell part of a holding.",
  "Open P&L":
    "The current value of these shares minus their cost basis. This is also called unrealized profit or loss.",
};
function Term({ name }: { name: string }) {
  return <Info label={name} copy={explanations[name]} />;
}
function Overview({ detail }: { detail: Detail }) {
  const tr = useText();

  const { book, summary: s, source, entries } = detail;
  const url = "/transactions?portfolio=" + book.id;
  return (
    <>
      <div className="flex justify-between gap-4 flex-wrap items-center">
        <h1 className="market-title">{book.name}</h1>
        <Button asChild>
          <Link to={url}>
            <Plus size={16} />
            {tr("Record transaction")}
          </Link>
        </Button>
      </div>
      <p className="text-sm muted mt-3">
        {source} · USD ·{" "}
        <Link className="underline" to={"/analytics?portfolio=" + book.id}>
          {tr("View analytics")}
        </Link>
      </p>
      <section className="panel p-5 sm:p-7 mt-7">
        <p className="muted text-sm">{tr("Portfolio value")}</p>
        <p className="text-3xl sm:text-4xl font-medium tracking-tight my-2 break-all">
          {s.value === null ? tr("Unavailable") : money(s.value)}
        </p>
        <p className="text-sm">
          {tr("Total gain or loss ·")} <Amount value={s.gain} />{" "}
          <GainPercent value={s.gainPct} />
        </p>
        <dl className="grid gap-5 grid-cols-2 lg:grid-cols-5 mt-6 pt-5 border-t">
          {Object.entries({
            Cash: s.cash,
            "Net deposits": s.contributions,
            "Realized P&L": s.realized,
            "Unrealized P&L": s.unrealized,
            Dividends: s.dividends,
          }).map(([name, value]) => (
            <div key={name}>
              <dt className="muted text-sm">
                <Term name={name} />
              </dt>
              <dd className="mt-1 font-medium break-all">
                {name.endsWith("P&L") ? (
                  <>
                    <Amount value={value} />
                    <div>
                      <GainPercent
                        value={
                          name === "Realized P&L" ? s.realizedPct : s.openPct
                        }
                      />
                    </div>
                  </>
                ) : (
                  money(value!)
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <PriceStatus detail={detail} />
      {!entries.length ? (
        <section className="mt-9">
          <h2 className="market-heading">{tr("Start with a deposit")}</h2>
          <p className="muted my-3">
            {tr(
              "Record cash before adding a purchase. You can use the same date for both.",
            )}
          </p>
          <Link className="underline" to={url}>
            {tr("Add your first entry")}
          </Link>
        </section>
      ) : (
        <>
          <ValueHistory points={detail.history} />
          <h2 className="market-heading mt-9 mb-3">{tr("Holdings")}</h2>
          {!s.holdings.length ? (
            <p className="text-sm muted">{tr("No shares held.")}</p>
          ) : (
            <div className="divide-y border-y">
              <div className="hidden lg:grid grid-cols-6 gap-x-3 py-3 text-sm muted text-right">
                <span className="text-left">{tr("Holding")}</span>
                <span>
                  <Term name="Avg. cost" />
                </span>
                <span>
                  <Term name="Cost basis" />
                </span>
                <span>{tr("Market price")}</span>
                <span>{tr("Value")}</span>
                <span>
                  <Term name="Open P&L" />
                </span>
              </div>
              {s.holdings.map((h) => (
                <section
                  key={h.symbol}
                  className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-3 gap-y-4 py-5 text-sm lg:text-right"
                >
                  <div className="text-left">
                    <Link
                      className="text-lg font-semibold hover:underline"
                      to={"/markets/" + h.symbol}
                    >
                      {h.symbol}
                    </Link>
                    <p className="muted">
                      {shares(h.shares)} {tr("shares")}
                    </p>
                  </div>
                  <div>
                    <p className="muted mb-1 lg:hidden">
                      <Term name="Avg. cost" />
                    </p>
                    {unitPrice(h.average)}
                  </div>
                  <div>
                    <p className="muted mb-1 lg:hidden">
                      <Term name="Cost basis" />
                    </p>
                    {money(h.basis)}
                  </div>
                  <div>
                    <p className="muted mb-1 lg:hidden">{tr("Market price")}</p>
                    {h.quote ? (
                      <>
                        {unitPrice(h.quote.price)}
                        <p className="text-xs muted mt-1">
                          {displayDate(h.quote.day)}
                        </p>
                      </>
                    ) : (
                      "Unavailable"
                    )}
                  </div>
                  <div>
                    <p className="muted mb-1 lg:hidden">{tr("Value")}</p>
                    {h.value === null ? tr("Unavailable") : money(h.value)}
                  </div>
                  <div>
                    <p className="muted mb-1 lg:hidden">
                      <Term name="Open P&L" />
                    </p>
                    <Amount value={h.unrealized} />
                    <div>
                      <GainPercent value={h.gainPct} />
                    </div>
                  </div>
                </section>
              ))}
            </div>
          )}
          <Allocation summary={s} />
        </>
      )}
      <details className="text-sm muted mt-8 max-w-2xl leading-relaxed">
        <summary className="cursor-pointer">
          {tr("How Pico calculates your results")}
        </summary>
        <p className="mt-3">
          {tr(
            "Average cost includes purchase fees. Each sale releases a proportional share of that cost. Realized profit subtracts that cost and sale fees from proceeds. Open profit compares the latest available close with the remaining cost.",
          )}
        </p>
        <p className="mt-2">
          {tr(
            "Total gain includes dividends and excludes net deposits. Its percentage uses positive net deposits as the denominator. Realized and open percentages use sold and remaining cost basis respectively. Percentages are omitted when the denominator is zero or negative. Quotes can be delayed or from different days. Record split-adjusted quantities and prices manually. These estimates are for tracking only.",
          )}
        </p>
      </details>
    </>
  );
}

type View = "overview" | "transactions" | "analytics";
function Selected({ id, view }: { id: string; view: View }) {
  const query = usePortfolio(id, view === "analytics");
  if (query.error) return <Failure error={query.error} retry={query.refetch} />;
  if (!query.data) return <PicoLoader />;
  if (view === "analytics")
    return <Analytics detail={query.data} pending={query.isPlaceholderData} />;
  return view === "transactions" ? (
    <Transactions detail={query.data} />
  ) : (
    <Overview detail={query.data} />
  );
}

export function PortfolioPage({ view = "overview" }: { view?: View }) {
  const tr = useText();

  const { id } = useParams();
  const [params, set] = useSearchParams();
  const books = useBooks();
  if (books.error) return <Failure error={books.error} retry={books.refetch} />;
  if (!books.data) return <PicoLoader />;
  const selected =
    view !== "overview" ? (params.get("portfolio") ?? books.data[0]?.id) : id;
  return (
    <article className="market [overflow-wrap:anywhere]">
      <Link
        to="/portfolios"
        className="inline-flex items-center muted text-sm mb-6"
      >
        <ChevronLeft size={16} /> {tr("Portfolios")}
      </Link>
      {view !== "overview" && (
        <div className="flex justify-between items-center flex-wrap gap-4 mb-5">
          <h1 className="market-title">
            {view === "analytics" ? tr("Analytics") : tr("Transactions")}
          </h1>
          {selected && (
            <label className="flex items-center gap-3 max-w-full min-w-0">
              <span className="text-sm muted">{tr("Portfolio")}</span>
              <select
                className="bg-background border p-3 rounded-lg min-w-0 max-w-full sm:max-w-72"
                value={selected}
                onChange={(e) => set({ portfolio: e.target.value })}
              >
                {books.data.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
      {selected && books.data.some((b) => b.id === selected) ? (
        <Selected
          key={view === "analytics" ? "analytics" : selected}
          id={selected}
          view={view}
        />
      ) : (
        <Link to="/portfolios" className="block underline">
          {tr("Choose or create a portfolio")}
        </Link>
      )}
    </article>
  );
}
