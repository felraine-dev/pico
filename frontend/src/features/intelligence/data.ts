import { apiBase } from "@/services/apiBase";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "@/providers/ThemeProvider";
import {
  useMarket,
  money,
  movement,
  percent,
  date,
  type Quote,
} from "../markets/data";

type Direction = "ABOVE" | "BELOW";
export type Watch = {
  symbol: string;
  direction: Direction | null;
  target: number | null;
};
export type Notice = {
  id: string;
  symbol: string;
  kind: Direction | "GAIN" | "LOSS";
  target: number | null;
  day: string;
  seen: boolean;
};
export type State = { source: string; watches: Watch[]; notices: Notice[] };
type Edit =
  | { action: "WATCH" | "REMOVE" | "CANCEL"; symbol: string }
  | { action: "ALERT"; symbol: string; direction: Direction; target: number }
  | { id: string };

export const useInbox = (refresh: number | false = false) =>
  useMarket<State>("/intelligence", refresh);

export function useEdit() {
  const { session, logout } = useTheme();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (edit: Edit) => {
      const res = await fetch(
        apiBase + "/intelligence/" + ("id" in edit ? "read" : "watch"),
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + session?.token,
          },
          body: JSON.stringify(edit),
          signal: AbortSignal.timeout(10000),
        },
      );
      if (res.status === 401) logout(true);
      if (!res.ok)
        throw Error(
          res.status === 409
            ? "Your watchlist holds up to 20 symbols. Remove one first."
            : res.status === 429
              ? "Too many changes. Try again in a minute."
              : "Couldn’t save this change. Refresh and try again.",
        );
    },
    onSuccess: () =>
      client.invalidateQueries({
        queryKey: ["markets", session?.user.email, "/intelligence"],
      }),
  });
}

export function alertText(w: Watch, tr: (text: string) => string) {
  return w.target
    ? tr(w.direction === "ABOVE" ? "At or above" : "At or below") +
        " " +
        money(w.target)
    : tr("No price alert");
}
export function noticeText(n: Notice, tr: (text: string) => string) {
  if (n.kind === "GAIN")
    return tr("Gained at least 3% from the previous close");
  if (n.kind === "LOSS") return tr("Lost at least 3% from the previous close");
  return (
    tr(n.kind === "ABOVE" ? "Reached or exceeded" : "Reached or fell below") +
    " " +
    money(n.target!)
  );
}

export function insight(q: Quote, tr: (text: string) => string) {
  const prefix = q.company.symbol + " · ";
  if (!q.latest || !q.previous) return prefix + tr("Price unavailable");
  return (
    prefix +
    tr(
      "{price} ({change}) on {date}, compared with {previous} at the previous close.",
    )
      .replace("{price}", money(q.latest.close))
      .replace("{change}", percent(movement(q)))
      .replace("{date}", date(q.latest.time))
      .replace("{previous}", money(q.previous))
  );
}

export const suggestions = [
  "What moved most?",
  "Show my alerts",
  "How do alerts work?",
];
export function answer(
  question: string,
  watches: Watch[],
  quotes: Quote[],
  tr: (text: string) => string,
) {
  const prompt = suggestions.find(
    (q) => tr(q).toLowerCase() === question.toLowerCase(),
  );
  const text = (prompt ?? question).toLowerCase();
  if (
    /\bhow (do|does|can|to).*alert|what (is a|are) price alerts?\b/.test(text)
  )
    return tr(
      "Pico checks the latest available daily bar every minute while the server runs. A price alert fires once when the condition is met, even if it’s already met at the first check. Delays and caching apply.",
    );
  if (/advice|predict|buy|sell|forecast|tomorrow/.test(text))
    return tr(
      "I can explain recorded changes and alert settings. I can’t predict prices or recommend trades.",
    );
  if (!watches.length)
    return tr("Add a stock or ETF to your watchlist to get started.");
  if (/alert|target/.test(text)) {
    const active = watches.filter((w) => w.target);
    return (
      active.map((w) => w.symbol + " · " + alertText(w, tr)).join("\n") ||
      tr("You have no active price alerts.")
    );
  }
  const tokens = text
    .toUpperCase()
    .split(/[^A-Z0-9.-]+/)
    .map((t) => t.replace(/\.$/, ""));
  const match = quotes.find((q) => tokens.includes(q.company.symbol));
  if (match) return insight(match, tr);
  if (
    /\b(mov\w*|chang\w*|watchlist|gain\w*|loss\w*|fell|rose|down|up)\b/.test(
      text,
    )
  ) {
    const rising = /\b(gain\w*|rose|up)\b/.test(text);
    const falling = /\b(loss\w*|fell|down)\b/.test(text);
    const ranked = quotes
      .filter((q) => q.latest && q.previous)
      .filter(
        (q) =>
          rising === falling || (rising ? movement(q) > 0 : movement(q) < 0),
      )
      .sort((a, b) => Math.abs(movement(b)) - Math.abs(movement(a)));
    return (
      ranked
        .slice(0, 3)
        .map((q) => insight(q, tr))
        .join("\n") || tr("No comparable prices match that request.")
    );
  }
  return tr("Try a watched ticker, “What moved most?” or “Show my alerts”.");
}
