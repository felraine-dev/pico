import { useText } from "@/services/translate";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { money } from "../markets/data";
import { SymbolSearch } from "./SymbolSearch";
import {
  field,
  displayDate,
  type Entry,
  shares,
  unitPrice,
  kinds,
  useSave,
  type Detail,
  type Kind,
} from "./data";

function today() {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

export function Transactions({ detail }: { detail: Detail }) {
  const tr = useText();

  const { book, summary, entries } = detail;
  const save = useSave();
  const [kind, setKind] = useState<Kind>("DEPOSIT");
  const [message, setMessage] = useState("");
  const [page, setPage] = useState(0);
  const [confirm, setConfirm] = useState<{
    id: number;
    revision: number;
  } | null>(null);
  const [editing, setEditing] = useState<{
    entry: Entry;
    revision: number;
  } | null>(null);
  const original = editing?.entry;
  function closeEditor() {
    setKind("DEPOSIT");
    setEditing(null);
    setConfirm(null);
  }
  const trade = kind === "BUY" || kind === "SELL";
  const current = Math.min(
    page,
    Math.max(0, Math.ceil(entries.length / 10) - 1),
  );
  return (
    <>
      <div className="flex justify-between flex-wrap gap-3 items-center mb-6 text-sm">
        <p>
          {tr("Available cash ·")} <strong>{money(summary.cash)}</strong>
        </p>
        <Link className="underline" to={"/portfolios/" + book.id}>
          {tr("View holdings")}
        </Link>
      </div>
      <form
        key={original?.id ?? "new"}
        id="transaction-form"
        style={{ scrollMarginTop: "6rem" }}
        className="panel p-5 sm:p-6 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const data = new FormData(form);
          const read = (key: string) => String(data.get(key) ?? "").trim();
          if (
            original &&
            !window.confirm(
              "Save changes to the " +
                displayDate(original.day) +
                " " +
                kinds[original.kind].toLowerCase() +
                " and recalculate all balances?",
            )
          )
            return;
          setMessage("");
          setConfirm(null);
          save.mutate(
            {
              path:
                "/" +
                book.id +
                "/entries" +
                (original ? "/" + original.id : ""),
              body: {
                revision: editing?.revision ?? book.revision,
                day: read("day"),
                kind,
                symbol: read("symbol").toUpperCase() || null,
                quantity: read("quantity") || null,
                amount: read("amount"),
                fee: read("fee") || "0",
              },
            },
            {
              onSuccess: () => {
                form.reset();
                closeEditor();
                setMessage(
                  original
                    ? "Transaction updated."
                    : kinds[kind] + " recorded.",
                );
                setPage(0);
              },
            },
          );
        }}
      >
        <h2 className="market-heading mb-4">
          {original ? tr("Edit transaction") : tr("Record a transaction")}
        </h2>
        <fieldset
          disabled={save.isPending}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 min-w-0"
        >
          <label>
            Type
            <select
              value={kind}
              className={field}
              onChange={(e) => {
                setKind(e.target.value as Kind);
                save.reset();
                setMessage("");
                setConfirm(null);
              }}
            >
              {Object.entries(kinds).map(([key, name]) => (
                <option key={key} value={key}>
                  {tr(name)}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-0">
            Date
            <input
              type="date"
              name="day"
              required
              max={today()}
              defaultValue={original?.day ?? today()}
              className={field}
            />
          </label>
          {(trade || kind === "DIVIDEND") && (
            <SymbolSearch
              initial={original?.symbol ?? ""}
              holdings={summary.holdings}
            />
          )}
          {trade && (
            <label>
              {tr("Shares")}
              <input
                required
                name="quantity"
                defaultValue={original?.quantity ?? ""}
                className={field}
                type="number"
                inputMode="decimal"
                min="0.000001"
                step="0.000001"
                max="999999999.999999"
              />
            </label>
          )}
          <label>
            {trade ? tr("Price per share") : tr("Amount")} (USD)
            <input
              required
              key={kind}
              className={field}
              type="number"
              name="amount"
              defaultValue={original?.kind === kind ? original.amount : ""}
              inputMode="decimal"
              min={trade ? "0.000001" : "0.01"}
              step={trade ? "0.000001" : "0.01"}
              max="9999999999.99"
            />
          </label>
          {trade && (
            <label>
              {tr("Fee (USD)")}
              <input
                required
                className={field}
                name="fee"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                defaultValue={original?.fee ?? 0}
              />
            </label>
          )}
        </fieldset>
        <p className="my-4 muted">
          {tr("Manual record only.")}{" "}
          {trade
            ? tr(
                "Search by company, brand or ticker and enter your executed price.",
              )
            : tr("Use the amount credited or withdrawn.")}{" "}
          {tr("Same-day entries follow the order you add them.")}
        </p>
        <Button disabled={save.isPending || !!confirm}>
          {original
            ? tr("Save changes")
            : tr("Record " + kinds[kind].toLowerCase())}
        </Button>
        {original && (
          <Button
            type="button"
            className="ml-2"
            variant="outline"
            disabled={save.isPending}
            onClick={() => {
              closeEditor();
              save.reset();
            }}
          >
            {tr("Cancel")}
          </Button>
        )}
      </form>
      {message && (
        <p role="status" className="mt-4">
          {message}
        </p>
      )}
      {save.error && (
        <p className="text-destructive mt-4" role="alert">
          {save.error.message}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4 justify-between mt-9 mb-4">
        <h2 className="market-heading">{tr("History")}</h2>
        {entries.length > 10 && (
          <div className="flex text-sm gap-4">
            <button
              disabled={!current || !!confirm}
              onClick={() => setPage(current - 1)}
            >
              {tr("Previous")}
            </button>
            <span>
              {current + 1} / {Math.ceil(entries.length / 10)}
            </span>
            <button
              disabled={!!confirm || (current + 1) * 10 >= entries.length}
              onClick={() => setPage(current + 1)}
            >
              {tr("Next")}
            </button>
          </div>
        )}
      </div>
      {!entries.length && (
        <p className="muted">
          {tr("Start with a deposit to fund your first purchase.")}
        </p>
      )}
      <div className="divide-y">
        {entries.slice(current * 10, current * 10 + 10).map((e) => (
          <section
            key={e.id}
            className="py-4 grid grid-cols-2 lg:grid-cols-[1fr_1fr_10rem] gap-3 items-center text-sm"
          >
            <div>
              <strong>
                {tr(kinds[e.kind])} {e.symbol}
              </strong>
              <p className="muted">{displayDate(e.day)}</p>
            </div>
            <div className="text-right tabular-nums">
              {e.quantity
                ? shares(e.quantity) + " × " + unitPrice(e.amount)
                : money(e.amount)}
              {e.quantity && (
                <p className="muted">
                  {tr("Fee")} {money(e.fee)}
                </p>
              )}
            </div>
            <div className="col-span-full lg:col-span-1 flex items-center justify-end gap-4 flex-wrap">
              <button
                className="underline"
                disabled={save.isPending || !!editing || !!confirm}
                onClick={() => {
                  setMessage("");
                  save.reset();
                  setKind(e.kind);
                  setEditing({ entry: e, revision: book.revision });
                  requestAnimationFrame(() =>
                    document
                      .getElementById("transaction-form")
                      ?.scrollIntoView({ block: "start" }),
                  );
                }}
              >
                {tr("Edit")}
              </button>
              <button
                disabled={save.isPending || !!editing || !!confirm}
                className="text-destructive underline"
                onClick={() => {
                  save.reset();
                  setMessage("");
                  setConfirm({
                    id: e.id,
                    revision: book.revision,
                  });
                }}
              >
                {tr("Delete")}
              </button>
            </div>
            {confirm?.id === e.id && (
              <div className="col-span-full bg-accent p-4 rounded-lg flex flex-wrap gap-4 items-center">
                <span>
                  {tr(
                    "Remove this transaction and recalculate balances? This cannot be undone.",
                  )}
                </span>
                <Button
                  variant="outline"
                  disabled={save.isPending}
                  onClick={() => {
                    setMessage("");
                    save.mutate(
                      {
                        path: "/" + book.id + "/remove",
                        body: { revision: confirm.revision, entryId: e.id },
                      },
                      {
                        onSuccess: () => {
                          setConfirm(null);
                          setMessage("Transaction deleted.");
                        },
                        onError: () => setConfirm(null),
                      },
                    );
                  }}
                >
                  {tr("Confirm removal")}
                </Button>
                <button
                  disabled={save.isPending}
                  onClick={() => setConfirm(null)}
                >
                  {tr("Cancel")}
                </button>
              </div>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
