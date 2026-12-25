import { useText } from "@/services/translate";
import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bookmark,
  BookmarkCheck,
  ArrowUp,
  Bell,
  ArrowUpRight,
  MessagesSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PicoLoader } from "@/components/common/PicoLoader";
import {
  useMarket,
  money,
  movement,
  date,
  searchStocks,
  type Overview,
  type Quote,
} from "../markets/data";
import { Change, Failure } from "../markets/Shared";
import {
  useEdit,
  useInbox,
  alertText,
  noticeText,
  answer,
  insight,
  suggestions,
  type State,
  type Watch,
} from "./data";

export function WatchButton({ symbol }: { symbol: string }) {
  const tr = useText();

  const { data } = useInbox();
  const { data: overview } = useMarket<Overview>("/markets/overview");
  const edit = useEdit();
  if (
    !data?.watches ||
    !overview?.stocks.some((s) => s.company.symbol === symbol)
  )
    return null;
  const watch = data.watches.find((w) => w.symbol === symbol);
  return (
    <div>
      <Button
        variant="outline"
        disabled={edit.isPending}
        onClick={() => {
          if (
            watch?.target &&
            !window.confirm("Remove " + symbol + " and its price alert?")
          )
            return;
          edit.mutate({ symbol, action: watch ? "REMOVE" : "WATCH" });
        }}
      >
        {watch ? (
          <BookmarkCheck size={17} className="text-primary" />
        ) : (
          <Bookmark size={17} />
        )}
        {watch ? tr("Remove from watchlist") : tr("Add to watchlist")}
      </Button>
      {edit.error && <p role="alert">{edit.error.message}</p>}
    </div>
  );
}

export function WatchSummary({ stocks }: { stocks: Quote[] }) {
  const tr = useText();

  const watches = useInbox().data?.watches;
  if (!watches?.length) return null;
  return (
    <section className="mb-8">
      <div className="flex justify-between gap-3 items-center">
        <Link className="market-heading" to="/watchlist">
          {tr("Your watchlist")}
        </Link>
        <Link
          className="inline-flex gap-1 text-sm items-center"
          to="/assistant"
        >
          {tr("Ask Pico")} <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 mt-4">
        {watches.slice(0, 5).map((w) => {
          const q = stocks.find((s) => s.company.symbol === w.symbol);
          return (
            <Link
              className="flex gap-2 items-center"
              key={w.symbol}
              to={"/markets/" + w.symbol}
            >
              <strong>{w.symbol}</strong>
              {q?.latest && q.previous && <Change amount={movement(q)} />}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function Rule({ watch }: { watch: Watch }) {
  const tr = useText();

  const edit = useEdit();
  const [open, setOpen] = useState(false);
  return (
    <div className="text-sm">
      <div className="flex items-center gap-4 flex-wrap">
        <button
          className="inline-flex gap-2 items-center hover:underline"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Bell size={15} />
          {watch.target
            ? alertText(watch, tr) + " · " + tr("Edit")
            : tr("Set price alert")}
        </button>
        {watch.target && (
          <button
            disabled={edit.isPending}
            className="muted underline"
            onClick={() =>
              edit.mutate(
                { action: "CANCEL", symbol: watch.symbol },
                { onSuccess: () => setOpen(false) },
              )
            }
          >
            {tr("Cancel alert")}
          </button>
        )}
      </div>
      {open && (
        <form
          className="mt-4 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            edit.mutate(
              {
                action: "ALERT",
                symbol: watch.symbol,
                direction:
                  form.get("direction") === "ABOVE" ? "ABOVE" : "BELOW",
                target: Number(form.get("target")),
              },
              { onSuccess: () => setOpen(false) },
            );
          }}
        >
          <div className="flex gap-2 flex-wrap">
            <select
              className="border rounded-lg bg-background p-3"
              aria-label={tr("Alert condition")}
              name="direction"
              defaultValue={watch.direction ?? "ABOVE"}
            >
              <option value="ABOVE">{tr("At or above")}</option>
              <option value="BELOW">{tr("At or below")}</option>
            </select>
            <input
              required
              min="0.01"
              max="9999999999.99"
              step="0.01"
              type="number"
              inputMode="decimal"
              name="target"
              aria-label={tr("Target in USD")}
              placeholder="USD"
              defaultValue={watch.target ?? ""}
              className="border rounded-lg bg-background p-3 w-36"
            />
            <Button disabled={edit.isPending}>{tr("Save alert")}</Button>
          </div>
          <p className="muted">
            {tr(
              "One alert per symbol. It fires once, even if the first check already meets your target.",
            )}
          </p>
        </form>
      )}
      {edit.error && <p role="alert">{edit.error.message}</p>}
    </div>
  );
}

function usePages<T>(items: T[], size: number, label: string) {
  const tr = useText();
  const [selected, select] = useState(1);
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(selected, pages);
  if (selected !== page) select(page);
  const start = (page - 1) * size;
  const controls = pages > 1 && (
    <nav
      aria-label={tr(label)}
      className="inline-flex flex-wrap items-center gap-2 text-sm"
    >
      <button
        className="border rounded-lg px-3 py-2 hover:bg-accent disabled:opacity-40"
        disabled={page === 1}
        onClick={() => select(page - 1)}
      >
        {tr("Previous")}
      </button>
      <span
        aria-live="polite"
        aria-atomic="true"
        className="tabular-nums muted"
      >
        <span className="sr-only">{tr("Page")} </span>
        {page} / {pages}
      </span>
      <button
        className="border rounded-lg px-3 py-2 hover:bg-accent disabled:opacity-40"
        disabled={page === pages}
        onClick={() => select(page + 1)}
      >
        {tr("Next")}
      </button>
    </nav>
  );
  return { visible: items.slice(start, start + size), controls };
}

function List({ state, stocks }: { state: State; stocks: Quote[] }) {
  const tr = useText();

  const { visible, controls } = usePages(state.watches, 5, "Watchlist pages");
  const [term, setTerm] = useState("");
  const matches = term.trim() ? searchStocks(stocks, term).slice(0, 6) : [];
  return (
    <>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
        <input
          className="p-3 rounded-lg border bg-background w-full sm:max-w-sm"
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          aria-label={tr("Find a featured stock or ETF")}
          placeholder={tr("Find a featured stock or ETF")}
        />
        <div className="flex flex-wrap gap-3 items-center">
          <span className="text-sm muted">
            {state.watches.length} {tr("/ 20 watched")}
          </span>
          {controls}
        </div>
      </div>
      {term.trim() && (
        <div className="panel p-4 mb-6 divide-y">
          {!matches.length && (
            <p>{tr("No featured matches. Try Apple or VOO.")}</p>
          )}
          {matches.map(({ company: c }) => (
            <div
              key={c.symbol}
              className="py-3 flex justify-between gap-3 items-center flex-wrap"
            >
              <Link to={"/markets/" + c.symbol}>
                {c.symbol} · {c.name}
              </Link>
              <WatchButton symbol={c.symbol} />
            </div>
          ))}
        </div>
      )}
      {!state.watches.length && !term.trim() && (
        <div className="panel p-7">
          <Bookmark size={23} />
          <h2 className="market-heading mt-4">
            {tr("Follow your first company")}
          </h2>
          <p className="muted mt-2 max-w-lg">
            {tr(
              "Search above or add a symbol from its stock page. Pico will flag daily moves of 3% or more.",
            )}
          </p>
          <Link
            className="inline-block mt-5 underline"
            to="/markets?view=featured"
          >
            {tr("Browse featured prices")}
          </Link>
        </div>
      )}
      <div className="divide-y">
        {visible.map((w) => {
          const q = stocks.find((s) => s.company.symbol === w.symbol);
          return (
            <section key={w.symbol} className="py-6 grid gap-4">
              <div className="grid grid-cols-[minmax(0,1fr)_8rem] lg:grid-cols-[minmax(0,1fr)_13rem_minmax(0,1fr)] gap-4 items-center">
                <Link
                  className="min-w-0 [overflow-wrap:anywhere]"
                  to={"/markets/" + w.symbol}
                >
                  <strong className="text-xl">{w.symbol}</strong>
                  <p className="muted text-sm">{q?.company.name}</p>
                </Link>
                {q?.latest ? (
                  <div className="grid text-right tabular-nums lg:grid-cols-[7rem_1fr] lg:gap-x-3">
                    <strong>{money(q.latest.close)}</strong>
                    {q.previous && <Change amount={movement(q)} />}
                    <p className="muted text-xs lg:col-start-1">
                      {date(q.latest.time)}
                    </p>
                  </div>
                ) : (
                  <span className="text-right lg:text-center">
                    {tr("Price unavailable")}
                  </span>
                )}
                <div className="col-span-full lg:col-span-1 lg:justify-self-end">
                  <WatchButton symbol={w.symbol} />
                </div>
              </div>
              <Rule watch={w} />
            </section>
          );
        })}
      </div>
      <p className="text-sm muted mt-5">
        {tr(
          "Pico checks the latest available daily bars every minute while the server runs. Prices may be cached for three minutes. Daily moves of 3% or more appear in",
        )}{" "}
        <Link to="/notifications" className="underline">
          {tr("Notifications")}
        </Link>
        .
      </p>
    </>
  );
}

function Assistant({ state, stocks }: { state: State; stocks: Quote[] }) {
  const tr = useText();

  const [draft, setDraft] = useState("");
  const [chat, setChat] = useState<{ question: string; reply: string }[]>([]);
  const history = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // Newest replies appear first. Leave the document scroll position alone.
    if (history.current) history.current.scrollTop = 0;
  }, [chat]);
  const watched = stocks.filter((q) =>
    state.watches.some((w) => w.symbol === q.company.symbol),
  );
  const { visible, controls } = usePages(
    [...watched].sort((a, b) => Math.abs(movement(b)) - Math.abs(movement(a))),
    3,
    "Insight pages",
  );
  function ask(text: string) {
    const question = text.trim();
    if (!question) return;
    setChat((old) =>
      [
        { question, reply: answer(question, state.watches, watched, tr) },
        ...old,
      ].slice(0, 10),
    );
    setDraft("");
  }
  return (
    <div className="grid gap-8 lg:grid-cols-2 items-start lg:h-[clamp(23rem,100svh-20rem,31rem)] lg:grid-rows-[minmax(0,1fr)]">
      <section className="panel p-5 sm:p-7 min-w-0 flex flex-col min-h-[32rem] lg:min-h-0 lg:h-full lg:p-5">
        <h2 className="market-heading flex items-center gap-2">
          <MessagesSquare size={20} />
          {tr("Ask Pico")}
        </h2>
        <p className="muted text-sm mt-2">
          {tr(
            "Ask about a watched ticker, daily changes or price alerts. Replies use simple rules and stay on this page.",
          )}
        </p>
        <form
          className="my-5 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            ask(draft);
          }}
        >
          <input
            maxLength={180}
            className="bg-background border rounded-lg p-3 min-w-0 flex-1"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={tr("Ask about your watchlist")}
            aria-label={tr("Ask Pico")}
          />
          <Button
            aria-label={tr("Send question")}
            disabled={!draft.trim()}
            className="px-3"
          >
            <ArrowUp size={18} />
          </Button>
        </form>
        <div className="flex flex-wrap gap-2">
          {suggestions.map((q) => (
            <button
              className="border rounded-full py-2 px-3 text-sm hover:bg-accent"
              key={q}
              onClick={() => ask(tr(q))}
            >
              {tr(q)}
            </button>
          ))}
        </div>
        <div
          ref={history}
          role="log"
          aria-label={tr("Pico conversation")}
          tabIndex={0}
          className="mt-4 min-h-24 basis-36 grow-0 lg:flex-1 lg:min-h-0 overflow-y-auto overscroll-contain [overflow-wrap:anywhere] [scrollbar-gutter:stable] pr-2"
        >
          {chat.map((m, i) => (
            <div key={chat.length - i} className="mt-6 first:mt-0 text-sm">
              <p className="ml-auto bg-accent rounded-xl px-4 py-3 w-fit max-w-full">
                {m.question}
              </p>
              <p className="mt-4 leading-relaxed whitespace-pre-line">
                {m.reply}
              </p>
            </div>
          ))}
        </div>
      </section>
      <section className="lg:max-h-full lg:flex lg:flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="market-heading">{tr("Watchlist insights")}</h2>
          {controls}
        </div>
        {!watched.length && (
          <p className="muted mt-4">
            {tr("Add a symbol to")}{" "}
            <Link className="underline" to="/watchlist">
              {tr("your watchlist")}
            </Link>{" "}
            {tr("to see daily changes here.")}
          </p>
        )}
        <div
          key={visible[0]?.company.symbol}
          className="divide-y mt-2 lg:overflow-y-auto"
        >
          {visible.map((q) => (
            <Link
              className="block py-3"
              key={q.company.symbol}
              to={"/markets/" + q.company.symbol}
            >
              <strong>{q.company.name}</strong>
              <p className="text-sm muted mt-2 leading-relaxed">
                {insight(q, tr)}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function Notices({ state }: { state: State }) {
  const tr = useText();

  const edit = useEdit();
  const { visible, controls } = usePages(
    state.notices,
    5,
    "Notification pages",
  );
  return (
    <>
      {controls && (
        <div className="flex items-center justify-between flex-wrap gap-3 mb-2">
          <span className="text-sm muted">
            {state.notices.length === 50
              ? tr("Latest 50")
              : state.notices.length}{" "}
            {tr("notifications")}
          </span>
          {controls}
        </div>
      )}
      {!state.notices.length && (
        <p className="panel p-6">
          {tr("No notifications yet.")}{" "}
          <Link className="underline" to="/watchlist">
            {tr("Manage your watchlist and alerts")}
          </Link>
        </p>
      )}
      {edit.error && <p role="alert">{edit.error.message}</p>}
      <div className="divide-y">
        {visible.map((n) => (
          <div
            className="py-5 flex justify-between gap-4 flex-wrap items-center"
            key={n.id}
          >
            <Link to={"/markets/" + n.symbol}>
              <strong>{n.symbol}</strong>
              <span className="ml-3 text-sm muted">
                {n.day} {tr("· Daily bar")}
              </span>
              <p className="mt-2">{noticeText(n, tr)}</p>
            </Link>
            {!n.seen && (
              <Button
                variant="outline"
                disabled={edit.isPending}
                onClick={() => edit.mutate({ id: n.id })}
              >
                {tr("Mark as read")}
              </Button>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

function WithPrices({
  state,
  assistant,
}: {
  state: State;
  assistant: boolean;
}) {
  const query = useMarket<Overview>("/markets/overview", 180000);
  if (query.error) return <Failure error={query.error} retry={query.refetch} />;
  if (!query.data) return <PicoLoader />;
  return assistant ? (
    <Assistant state={state} stocks={query.data.stocks} />
  ) : (
    <List state={state} stocks={query.data.stocks} />
  );
}

const titles = {
  watchlist: "Watchlist",
  assistant: "Pico Assistant",
  notifications: "Notifications",
};
export function Intelligence({ page }: { page: keyof typeof titles }) {
  const tr = useText();

  const query = useInbox();
  if (query.error) return <Failure error={query.error} retry={query.refetch} />;
  if (!query.data) return <PicoLoader />;
  return (
    <article className="market">
      <h1 className="market-title">{tr(titles[page])}</h1>
      <p className="muted text-sm mt-3 mb-8">
        {query.data.source} {tr("· USD · Daily bars")}
      </p>
      {page === "notifications" ? (
        <Notices state={query.data} />
      ) : (
        <WithPrices state={query.data} assistant={page === "assistant"} />
      )}
    </article>
  );
}
