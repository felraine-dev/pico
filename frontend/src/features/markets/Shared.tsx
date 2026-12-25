import { useText } from "@/services/translate";
import { useTheme } from "@/providers/ThemeProvider";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CircleHelp } from "lucide-react";
import { Popover } from "radix-ui";
import {
  date,
  movement,
  money,
  percent,
  searchMatch,
  type Quote,
} from "./data";

export function Failure({ error, retry }: { error: Error; retry: () => void }) {
  const tr = useText();

  return (
    <div role="alert" className="my-6">
      {error.message}{" "}
      <button className="underline" onClick={retry}>
        {tr("Try again")}
      </button>
    </div>
  );
}
export function Info({ label, copy }: { label: string; copy: string }) {
  const tr = useText();

  const { session } = useTheme();
  const [mode, setMode] = useState<"closed" | "preview" | "pinned">("closed");
  const timeout = useRef<number | undefined>(undefined);
  function cancel() {
    window.clearTimeout(timeout.current);
  }
  useEffect(() => () => window.clearTimeout(timeout.current), []);
  function leave() {
    cancel();
    timeout.current = window.setTimeout(
      () => setMode((old) => (old === "preview" ? "closed" : old)),
      150,
    );
  }
  if (session?.user.advanced)
    return <span className="muted text-sm">{tr(label)}</span>;
  return (
    <Popover.Root
      open={mode !== "closed"}
      onOpenChange={(open) => {
        cancel();
        setMode(open ? "pinned" : "closed");
      }}
    >
      <Popover.Trigger
        type="button"
        onClick={(e) => {
          if (mode === "preview") {
            e.preventDefault();
            cancel();
            setMode("pinned");
          }
        }}
        onPointerEnter={(e) => {
          cancel();
          if (e.pointerType === "mouse" && mode === "closed")
            timeout.current = window.setTimeout(() => setMode("preview"), 250);
        }}
        onPointerLeave={leave}
        className="inline-flex items-center gap-1.5 muted text-sm hover:underline"
      >
        {tr(label)}
        <CircleHelp size={15} className="shrink-0 text-primary" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label={tr(label)}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onPointerEnter={cancel}
          onPointerLeave={leave}
          sideOffset={8}
          collisionPadding={16}
          className="panel p-5 z-50 text-sm max-w-[min(20rem,88vw)] shadow-lg"
        >
          <strong>{tr(label)}</strong>
          <p className="mt-2 muted">{tr(copy)}</p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
export function Change({ amount }: { amount: number }) {
  return (
    <span className={amount >= 0 ? "text-primary" : "decline"}>
      {percent(amount)}
    </span>
  );
}
export function Trend({ quote }: { quote: Quote }) {
  const { trend } = quote;
  const low = Math.min(...trend),
    scale = Math.max(...trend) - low || 1;
  return (
    <svg
      aria-hidden
      className={movement(quote) >= 0 ? "text-primary" : "decline"}
      viewBox="0 0 104 34"
      width="104"
      height="34"
    >
      <polyline
        points={trend
          .map((v, i) =>
            [
              2 + (100 * i) / (trend.length - 1),
              31 - (28 * (v - low)) / scale,
            ].join(","),
          )
          .join(" ")}
        stroke="currentColor"
        fill="none"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function Rows({ items, term = "" }: { items: Quote[]; term?: string }) {
  const tr = useText();

  return (
    <div className="divide-y">
      {items.map((q) => {
        const { alias } = searchMatch(q.company, term);
        return (
          <Link
            key={q.company.symbol}
            to={"/markets/" + q.company.symbol}
            className="quote-row"
          >
            <div className="min-w-0">
              <strong>{q.company.symbol}</strong>
              <div className="muted text-sm break-words">{q.company.name}</div>
              {alias && (
                <div className="text-xs text-primary mt-1">
                  {tr("Matched on")} {alias}
                </div>
              )}
            </div>
            <div className="hidden lg:block muted text-sm">
              {q.company.sector}
            </div>
            <div className="hidden sm:block">
              <Trend quote={q} />
            </div>
            {q.latest ? (
              <>
                <div className="text-right">
                  {money(q.latest.close)}
                  <div className="muted text-xs">{date(q.latest.time)}</div>
                </div>
                <div className="text-right">
                  <Change amount={movement(q)} />
                </div>
              </>
            ) : (
              <span className="col-span-2 text-right muted">
                {tr("Unavailable")}
              </span>
            )}
            <ArrowUpRight size={16} className="hidden sm:block muted" />
          </Link>
        );
      })}
    </div>
  );
}
