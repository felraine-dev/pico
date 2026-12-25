import { useQuery } from "@tanstack/react-query";
import { useTheme } from "@/providers/ThemeProvider";

export type Company = {
  aliases?: string[];
  symbol: string;
  name: string;
  sector: string;
  about: string;
};
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export function searchMatch(company: Company, term: string) {
  const key = normalize(term);
  if (!term.trim()) return { rank: 0 };
  if (!key) return { rank: 5 };
  const ticker = normalize(company.symbol);
  const name = normalize(company.name);
  if (ticker === key) return { rank: 0 };
  if (name === key) return { rank: 1 };
  const aliases = company.aliases ?? [];
  const exact = aliases.find((alias) => normalize(alias) === key);
  if (exact) return { rank: 2, alias: exact };
  if (ticker.includes(key) || name.includes(key)) return { rank: 3 };
  const alias = aliases.find((value) => normalize(value).includes(key));
  return { rank: alias ? 4 : 5, alias };
}

export function searchStocks(stocks: Quote[], term: string) {
  return stocks
    .map((quote) => ({ quote, rank: searchMatch(quote.company, term).rank }))
    .filter((item) => item.rank < 5)
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        a.quote.company.symbol.localeCompare(b.quote.company.symbol),
    )
    .map((item) => item.quote);
}
export type Bar = {
  time: string;
  close: number;
  open: number;
  low: number;
  high: number;
  volume: number;
};
export type Quote = {
  company: Company;
  latest: Bar | null;
  previous: number | null;
  trend: number[];
};
export type Overview = { source: string; stocks: Quote[] };
export type History = {
  source: string;
  points: { time: number; value: number }[];
};
export type Metrics = {
  fundamentals: {
    pe: number | null;
    eps: number | null;
    netMargin: number | null;
    fetchedAt: string;
  } | null;
  high: number;
  low: number;
  averageVolume: number;
  through: string;
};
export const money = (amount: number) =>
  amount.toLocaleString(document.documentElement.dataset.locale || "en-US", {
    style: "currency",
    currency: "USD",
  });
export const percent = (value: number) =>
  value.toLocaleString(document.documentElement.dataset.locale || "en-US", {
    style: "percent",
    signDisplay: "exceptZero",
    minimumFractionDigits: 2,
  });
export const movement = (q: Quote) =>
  q.latest && q.previous ? q.latest.close / q.previous - 1 : 0;
export const date = (time: string | number) =>
  new Date(time).toLocaleDateString(
    document.documentElement.dataset.locale || "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "America/New_York",
    },
  );

export function useMarket<T>(
  path: string,
  refresh: number | false = false,
  enabled = true,
) {
  const { session, logout } = useTheme();
  return useQuery<T>({
    queryKey: ["markets", session?.user.email, path],
    enabled,
    refetchInterval: refresh,
    refetchIntervalInBackground: path === "/intelligence" && !!refresh,
    staleTime: 120000,
    gcTime: path.includes("/history?") ? 120000 : 0,
    retry: false,
    refetchOnWindowFocus:
      path === "/intelligence" && refresh ? "always" : false,
    queryFn: async ({ signal }) => {
      const response = await fetch(
        (import.meta.env.VITE_API_URL || "http://localhost:8080/api") + path,
        { signal, headers: { Authorization: "Bearer " + session?.token } },
      );
      if (response.status === 401) logout(true);
      if (!response.ok)
        throw Error(
          response.status === 429
            ? "Please wait " +
                (response.headers.get("Retry-After") || 60) +
                " seconds before trying again."
            : response.status === 403
              ? "This account does not have access to the personal data feed."
              : response.status === 404
                ? "This symbol is outside Pico’s collection."
                : "Market data is unavailable right now.",
        );
      return response.json();
    },
  });
}
