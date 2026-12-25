import { useText } from "@/services/translate";
import { useEffect, useId, useState } from "react";
import { Search } from "lucide-react";
import { useMarket, searchMatch, type Company } from "../markets/data";
import { field, shares, type Holding } from "./data";

export function SymbolSearch({
  initial,
  holdings,
}: {
  initial: string;
  holdings: Holding[];
}) {
  const tr = useText();

  const id = useId();
  const [text, setText] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [query, setQuery] = useState("");
  const term = text.trim();
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setQuery(term), 250);
    return () => clearTimeout(timer);
  }, [term, open]);
  const valid = /[a-z0-9]/i.test(term);
  const result = useMarket<{ items: Company[] }>(
    "/markets/search?" + new URLSearchParams({ q: query, page: "1" }),
    false,
    open && valid && query === term,
  );
  const loading = valid && (query !== term || result.isPending);
  const choices = term
    ? !valid || loading
      ? []
      : (result.data?.items ?? []).slice(0, 8).map((company) => ({
          symbol: company.symbol,
          name: company.name,
          alias: searchMatch(company, term).alias,
        }))
    : holdings.map((h) => ({
        symbol: h.symbol,
        name: shares(h.shares) + " shares held",
        alias: undefined,
      }));
  function close() {
    setOpen(false);
    setActive(-1);
  }
  function select(symbol: string) {
    setText(symbol);
    close();
  }
  useEffect(() => {
    if (open && active >= 0)
      document
        .getElementById(id + "-" + active)
        ?.scrollIntoView({ block: "nearest" });
  }, [active, open, id]);
  return (
    <div className="relative min-w-0">
      <label htmlFor={id}>{tr("Symbol")}</label>
      <div className="relative">
        <Search
          size={16}
          className="absolute top-1/2 -translate-y-1/2 left-3 muted pointer-events-none"
        />
        <input
          id={id}
          required
          name="symbol"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={open ? id + "-list" : undefined}
          aria-activedescendant={
            open && choices[active] ? id + "-" + active : undefined
          }
          className={field + " pl-10"}
          autoComplete="off"
          maxLength={50}
          placeholder={tr("Company, brand or ticker")}
          value={text}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={close}
          onChange={(e) => {
            setText(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Escape" && open) {
              e.preventDefault();
              close();
            }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setOpen(true);
              if (choices.length)
                setActive(
                  e.key === "ArrowDown"
                    ? (active + 1) % choices.length
                    : active <= 0
                      ? choices.length - 1
                      : active - 1,
                );
            }
            if (e.key === "Enter" && open) {
              e.preventDefault();
              const candidate = choices[active] ?? choices[0];
              if (candidate && (active >= 0 || term)) select(candidate.symbol);
            }
          }}
        />
      </div>
      {open && (
        <div className="panel absolute z-30 mt-1 w-full shadow-lg max-h-[min(16rem,40dvh)] overflow-y-auto overscroll-contain">
          {!choices.length && (
            <p className="muted p-3" role="status">
              {!term
                ? "Try a name like Facebook or a ticker like META."
                : !valid
                  ? tr("Enter a company name or ticker.")
                  : loading
                    ? "Searching the directory…"
                    : result.error
                      ? "Directory unavailable. You can still type a ticker."
                      : "No matches. Check the spelling or try a ticker."}
            </p>
          )}
          <ul
            role="listbox"
            aria-label={tr("Matching investments")}
            id={id + "-list"}
          >
            {choices.map((item, index) => (
              <li
                key={item.symbol}
                id={id + "-" + index}
                role="option"
                aria-selected={active === index}
                className="px-3 py-2 cursor-pointer hover:bg-accent aria-selected:bg-accent"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => select(item.symbol)}
              >
                <strong>{item.symbol}</strong>{" "}
                <span className="muted">{item.name}</span>
                {item.alias && (
                  <p className="text-primary text-xs">
                    {tr("Matched on")} {item.alias}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
