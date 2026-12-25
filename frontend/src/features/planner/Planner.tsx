import { useText } from "@/services/translate";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTheme } from "@/providers/ThemeProvider";
import { Button } from "@/components/ui/button";
import { Info } from "../markets/Shared";
import { money } from "../markets/data";
import { field, shares, unitPrice } from "../portfolio/data";

type Estimate = {
  shares: number;
  cost: number;
  remaining: number | null;
  totalShares: number;
  totalBasis: number;
  average: number;
  proceeds: number | null;
  profit: number | null;
  percent: number | null;
};
const empty = {
  shares: "",
  budget: "",
  entry: "",
  exit: "",
  buyFee: "0",
  sellFee: "0",
  held: "",
  basis: "",
};
const example = {
  ...empty,
  shares: "10",
  entry: "100",
  exit: "120",
  buyFee: "1",
  sellFee: "1",
};

function Results({ result: r }: { result: Estimate }) {
  const tr = useText();

  const rows = [
    ["Shares to buy", shares(r.shares)],
    ["Purchase including fee", money(r.cost)],
    ...(r.remaining === null ? [] : [["Budget left", money(r.remaining)]]),
    ["Total shares", shares(r.totalShares)],
    ["Total cost basis", money(r.totalBasis)],
    ["Average cost per share", unitPrice(r.average)],
    ...(r.proceeds === null ? [] : [["Net sale proceeds", money(r.proceeds)]]),
  ];
  return (
    <>
      {r.profit !== null ? (
        <>
          <p className="muted">{tr("Profit or loss after fees")}</p>
          <p
            className={
              "text-3xl font-semibold my-2 " +
              (r.profit < 0 ? "decline" : r.profit > 0 ? "text-primary" : "")
            }
          >
            {money(r.profit)}
          </p>
          <p>
            {r.percent?.toFixed(2)}
            {tr("% return on total cost")}
          </p>
        </>
      ) : (
        <p className="muted">
          {tr("Add a sale price to estimate profit or loss.")}
        </p>
      )}
      <dl className="mt-6">
        {rows.map(([name, value]) => (
          <div
            key={name}
            className="flex flex-wrap justify-between gap-2 py-3 border-t"
          >
            <dt className="muted">{tr(name)}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <Info
        label="Average cost"
        copy="Pico adds the purchase and buy fee to your existing cost basis, then divides by the combined number of shares."
      />
    </>
  );
}

export default function Planner() {
  const tr = useText();

  const { session, logout } = useTheme();
  const [values, set] = useState(empty);
  const [budget, mode] = useState(false);
  const [existing, include] = useState(false);
  const calc = useMutation({
    retry: false,
    mutationFn: async (): Promise<Estimate> => {
      const response = await fetch(
        (import.meta.env.VITE_API_URL || "http://localhost:8080/api") +
          "/planner",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + session?.token,
          },
          signal: AbortSignal.timeout(15000),
          body: JSON.stringify({
            ...values,
            shares: budget ? null : values.shares,
            budget: budget ? values.budget : null,
            exit: values.exit || null,
            sellFee: values.exit ? values.sellFee : "0",
            held: existing ? values.held : "0",
            basis: existing ? values.basis : "0",
          }),
        },
      );
      if (response.status === 401) logout(true);
      if (!response.ok)
        throw Error(
          response.status === 422
            ? "Check that the budget covers the fee and the purchase rounds to at least one cent. Use fewer than one billion new shares."
            : response.status === 400
              ? "Check the amounts and decimal places."
              : response.status === 429
                ? "Too many requests. Try again in a minute."
                : "Couldn’t calculate this scenario. Please try again.",
        );
      return response.json();
    },
  });
  function input(key: keyof typeof empty, label: string) {
    const cents = ["buyFee", "sellFee", "basis", "budget"].includes(key);
    const step = cents ? "0.01" : "0.000001";
    return (
      <label className="text-sm min-w-0">
        {tr(label)}
        <input
          className={field}
          type="number"
          inputMode="decimal"
          step={step}
          min={["held", "shares", "entry", "budget"].includes(key) ? step : "0"}
          required={key !== "exit"}
          value={values[key]}
          onChange={(e) => {
            calc.reset();
            set({ ...values, [key]: e.target.value });
          }}
        />
      </label>
    );
  }
  function reset(sample: boolean) {
    calc.reset();
    mode(false);
    include(false);
    set(sample ? example : empty);
  }
  return (
    <article className="market [overflow-wrap:anywhere]">
      <h1 className="market-title">{tr("Trade Planner")}</h1>
      <p className="muted mt-3 mb-7">
        {tr(
          "Try a hypothetical purchase in USD. Nothing is saved to your portfolio and no orders are placed.",
        )}
      </p>
      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-8 items-start">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!calc.isPending) calc.mutate();
          }}
        >
          <div className="flex flex-wrap gap-2 mb-5">
            {["By shares", "By budget"].map((name, i) => (
              <Button
                type="button"
                key={name}
                variant={budget === !!i ? "default" : "outline"}
                aria-pressed={budget === !!i}
                onClick={() => {
                  mode(!!i);
                  calc.reset();
                }}
              >
                {tr(name)}
              </Button>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {budget
              ? input("budget", "Budget including fee")
              : input("shares", "Shares to buy")}
            {input("entry", "Buy price per share")}
            {input("buyFee", "Buy fee")}
          </div>
          {budget && (
            <p className="muted text-sm mt-3">
              {tr(
                "Share count rounds down to six decimal places to stay within budget.",
              )}
            </p>
          )}
          <label className="flex items-center gap-3 my-5">
            <input
              type="checkbox"
              className="accent-primary size-4"
              checked={existing}
              onChange={(e) => {
                include(e.target.checked);
                calc.reset();
              }}
            />
            {tr("Include shares I already own")}
          </label>
          {existing && (
            <div className="grid sm:grid-cols-2 gap-4 mb-5">
              {input("held", "Existing shares")}
              {input("basis", "Existing total cost basis")}
            </div>
          )}
          <section className="border-t pt-5">
            <h2 className="market-heading">{tr("What if I sell?")}</h2>
            <p className="muted text-sm mt-1 mb-4">
              {tr(
                "Optional. Enter your own price for selling the entire position.",
              )}
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              {input("exit", "Sale price per share")}
              {values.exit && input("sellFee", "Sale fee")}
            </div>
          </section>
          <div className="flex flex-wrap items-center gap-5 mt-6">
            <Button disabled={calc.isPending}>
              {calc.isPending ? tr("Calculating…") : tr("Calculate")}
            </Button>
            <button
              type="button"
              className="underline text-sm"
              onClick={() => reset(true)}
            >
              {tr("Try an example")}
            </button>
            <button
              type="button"
              className="underline muted text-sm"
              onClick={() => reset(false)}
            >
              {tr("Reset")}
            </button>
          </div>
          {calc.error && (
            <p role="alert" className="decline mt-3">
              {calc.error.name === "Error"
                ? calc.error.message
                : "Unable to reach Pico. Try again."}
            </p>
          )}
        </form>
        <section className="panel p-5 sm:p-7" aria-live="polite">
          <h2 className="market-heading mb-5">{tr("Scenario summary")}</h2>
          {calc.data ? (
            <Results result={calc.data} />
          ) : (
            <p className="muted">
              {tr(
                "Enter a purchase and select Calculate to see your position size, total cost and average cost per share.",
              )}
            </p>
          )}
        </section>
      </div>
    </article>
  );
}
