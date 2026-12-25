import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useTheme } from "@/providers/ThemeProvider";

export type Book = { id: string; name: string; revision: number };
export const kinds = {
  DEPOSIT: "Deposit",
  WITHDRAW: "Withdrawal",
  BUY: "Buy",
  SELL: "Sell",
  DIVIDEND: "Dividend",
};
export type Kind = keyof typeof kinds;
export type Entry = {
  id: number;
  day: string;
  kind: Kind;
  symbol: string | null;
  quantity: number | null;
  amount: number;
  fee: number;
};
export type Holding = {
  symbol: string;
  shares: number;
  basis: number;
  average: number;
  quote: { day: string; price: number } | null;
  value: number | null;
  unrealized: number | null;
  gainPct: number | null;
  weight: number | null;
};
export type Detail = {
  book: Book;
  source: string;
  entries: Entry[];
  analytics: {
    comparisons: Record<
      string,
      { day: string; portfolio: number; benchmark: number }[]
    >;
    sectors: Record<string, number>;
    income: Record<string, number>;
  };
  history: { day: string; value: number | null }[];
  summary: {
    gainPct: number | null;
    realizedPct: number | null;
    openPct: number | null;
    cash: number;
    contributions: number;
    realized: number;
    dividends: number;
    unrealized: number | null;
    value: number | null;
    gain: number | null;
    cashWeight: number | null;
    holdings: Holding[];
  };
};

const base =
  (import.meta.env.VITE_API_URL || "http://localhost:8080/api") + "/portfolios";

function useTransport() {
  const { session, logout } = useTheme();
  const key = ["portfolio", session?.user.email];
  async function send(
    path: string,
    signal?: AbortSignal,
    body?: object,
  ): Promise<Response> {
    const response = await fetch(base + path, {
      method: body ? (path.includes("/entries/") ? "PATCH" : "POST") : "GET",
      signal: signal ?? AbortSignal.timeout(15000),
      cache: "no-store",
      headers: {
        Authorization: "Bearer " + session?.token,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (response.status === 401) logout(true);
    if (response.status === 422) throw Error((await response.json()).message);
    if (!response.ok)
      throw Error(
        response.status === 409
          ? "The portfolio changed. Review the updated entries before trying again."
          : response.status === 404
            ? "Portfolio unavailable."
            : response.status === 400
              ? "Check the date, symbol and amounts."
              : response.status === 429
                ? "Too many requests. Please wait a minute."
                : "Unable to load the portfolio. Please try again.",
      );
    return response;
  }
  return { send, key };
}

export function useBooks() {
  const { key, send } = useTransport();
  return useQuery({
    queryKey: [...key, "books"],
    queryFn: async ({ signal }): Promise<Book[]> =>
      (await send("", signal)).json(),
    retry: false,
    gcTime: 0,
  });
}
export function usePortfolio(id: string, retainAnalytics = false) {
  const { key, send } = useTransport();
  return useQuery<Detail>({
    queryKey: [...key, id],
    placeholderData: (previous, query) =>
      retainAnalytics && query?.queryKey[1] === key[1] ? previous : undefined,
    queryFn: async ({ signal }): Promise<Detail> =>
      (await send("/" + encodeURIComponent(id), signal)).json(),
    retry: false,
    gcTime: 0,
    staleTime: 60000,
    refetchInterval: 180000,
  });
}
export function useSave() {
  const client = useQueryClient();
  const { key, send } = useTransport();
  return useMutation({
    mutationFn: ({ path, body }: { path: string; body: object }) =>
      send(path, undefined, body),
    onSettled: (_data, _error, { path }) =>
      client.invalidateQueries({
        queryKey: [...key, path.split("/")[1] || "books"],
      }),
  });
}
export const shares = (n: number) =>
  n.toLocaleString(document.documentElement.dataset.locale || "en-US", {
    maximumFractionDigits: 6,
  });
export const unitPrice = (n: number) =>
  n.toLocaleString(document.documentElement.dataset.locale || "en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  });
export const field =
  "block w-full min-w-0 rounded-lg border p-3 mt-2 bg-background text-foreground";

export const displayDate = (day: string) =>
  new Date(day + "T00:00:00Z").toLocaleDateString(
    document.documentElement.dataset.locale || "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    },
  );
