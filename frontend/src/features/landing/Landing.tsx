import { useState } from "react";
import { Plus, ArrowRight, AudioLines } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/providers/ThemeProvider";

const features = [
  [
    "Learn",
    "What am I buying when I buy a share?",
    "A small piece of a company. If Echo Audio had a million equal shares and you owned one, you’d own one millionth of the business.",
  ],
  [
    "Discover",
    "How does Echo Audio make money?",
    "Imagine Echo sells speakers and charges a monthly fee for music. A company profile can help you see how much of its revenue comes from each.",
  ],
  [
    "Understand",
    "Why is the stock up if it fell today?",
    "It depends on when you start counting. Switch between one day and one month in the chart above. The last price stays the same, but the starting price changes.",
  ],
  [
    "Track",
    "Can I follow a stock without buying it?",
    "Yes. Add a company to your watchlist and set a price alert. Pico checks the latest available daily close and notifies you in the app when it meets your target.",
  ],
];
function exampleDate(daysAgo: number) {
  const day = new Date();
  day.setDate(day.getDate() - daysAgo);
  return day.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const periods = [
  {
    label: "1D",
    name: "today",
    start: "9:30 am",
    end: "4 pm",
    prices: [
      115, 115.4, 114.7, 115.1, 114.9, 114.1, 114.3, 113.8, 114.2, 113.7, 113.3,
      113.6, 113.1, 113.2, 112.6, 112.9, 112.4,
    ],
    note: "Echo opened at $115. Switch to one month and the same closing price tells a different story.",
  },
  {
    label: "1W",
    name: "over the past week",
    start: exampleDate(6),
    end: exampleDate(0),
    prices: [
      110, 109.6, 110.4, 110.2, 112, 111.5, 112.3, 113.2, 112.6, 113, 114.4,
      114, 115.6, 115, 115.4, 114.1, 113.7, 112.4,
    ],
    note: "Friday’s drop erased part of the week’s gain. A share still finished $2.40 above Monday’s opening price.",
  },
  {
    label: "1M",
    name: "over the past 30 days",
    start: exampleDate(29),
    end: exampleDate(0),
    prices: [
      100, 100.5, 99.9, 101, 102, 101.7, 103.6, 102.8, 103.4, 102.1, 101.7,
      100.8, 101.3, 100.6, 102, 102.7, 102.4, 104.8, 104.3, 106, 105.8, 108,
      107, 107.5, 107.2, 105, 105.6, 104.4, 103.9, 104.2, 103.6, 105, 104.6,
      106.8, 107.9, 110, 111.1, 110, 110.6, 109, 110.2, 111, 110.6, 113, 114.4,
      114, 115.6, 115, 115.4, 114.1, 113.7, 112.4,
    ],
    note: "A share started at $100 and finished at $112.40. Try switching to one day. Would you still call that a gain?",
  },
];
function Join() {
  const { session } = useTheme();
  if (session) return null;
  return (
    <Button asChild className="py-4 px-6 text-base">
      <Link to="/register">
        Get started for free
        <ArrowRight size={18} />
      </Link>
    </Button>
  );
}
// Share every original vertex across paths so SVG can interpolate without losing peaks.
const positions = [
  ...new Set(
    periods.flatMap(({ prices }) =>
      prices.map((_, i) => i / (prices.length - 1)),
    ),
  ),
].sort((a, b) => a - b);

function Preview() {
  const [index, select] = useState(2);
  const { prices, start, end, name, note } = periods[index];
  const low = Math.min(...prices);
  const range = Math.max(...prices) - low;
  const points = positions.map((x) => {
    const position = x * (prices.length - 1);
    const i = Math.floor(position);
    const price =
      prices[i] + (prices[Math.ceil(position)] - prices[i]) * (position - i);
    return [400 * x, 149 - (130 * (price - low)) / range];
  });
  const line = "M" + points.map((pair) => pair.join(",")).join(" ");
  const last = prices[prices.length - 1];
  const change = ((last - prices[0]) / prices[0]) * 100;
  return (
    <figure id="approach" className="sample panel">
      <figcaption className="flex items-center gap-3 text-sm">
        <AudioLines className="text-primary" />
        <strong>Echo Audio</strong>
        <span className="muted ml-auto text-xs">Illustrative data</span>
      </figcaption>
      <div className="flex flex-wrap items-center justify-between gap-3 mt-6">
        <div aria-live="polite" className="tabular-nums">
          <div className="text-4xl tracking-tight font-medium">
            ${last.toFixed(2)}
          </div>
          <div className="text-sm mt-1">
            <span className={change > 0 ? "text-primary" : "text-foreground"}>
              {change > 0 ? "+" : ""}
              {change.toFixed(2)}%
            </span>{" "}
            <span className="muted">{name}</span>
          </div>
        </div>
        <div role="group" aria-label="Chart period">
          {periods.map((p, i) => (
            <button
              className="period"
              key={p.label}
              aria-pressed={index === i}
              onClick={() => select(i)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <svg
        className="w-full mt-3 overflow-visible"
        viewBox="0 0 400 172"
        aria-label={name + ": $" + prices[0] + " to $" + last.toFixed(2)}
        role="img"
      >
        <defs>
          <linearGradient id="fill" x2="0" y2="1">
            <stop stopColor="var(--chart-1)" stopOpacity=".24" />
            <stop offset="1" stopColor="var(--chart-1)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[20, 62, 104, 146].map((y) => (
          <path
            key={y}
            d={`M0 ${y}H410`}
            stroke="var(--border)"
            strokeDasharray="4 4"
          />
        ))}
        <path d={line + " V172 H0Z"} fill="url(#fill)" />
        <path
          d={line}
          stroke="var(--chart-1)"
          fill="none"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle
          cx="400"
          cy={points[points.length - 1][1]}
          r="9"
          fill="var(--primary)"
          opacity=".2"
        />
        <circle
          cx="400"
          cy={points[points.length - 1][1]}
          r="4"
          fill="var(--primary)"
        />
      </svg>
      <div className="flex justify-between muted text-xs">
        <span>
          {start} · ${prices[0]}
        </span>
        <span>{end}</span>
      </div>
      <p className="chart-note" aria-live="polite">
        {note}
      </p>
    </figure>
  );
}
export function Landing() {
  return (
    <div className="wrap">
      <main>
        <section className="hero">
          <div>
            <h1 className="headline">
              Read between
              <br />
              <em>the lines.</em>
            </h1>
            <p className="muted my-8 max-w-[37ch] text-lg leading-relaxed">
              A stock can fall today and still be up for the month. Pico helps
              you understand the numbers behind the companies you follow.
            </p>
            <Join />
          </div>
          <Preview />
        </section>
        <section id="features" className="questions">
          <div>
            <h2>
              Questions worth
              <br />
              <em>asking.</em>
            </h2>
            <p className="muted mt-5 max-w-xs">
              Start with the basics, from what a share represents to how to
              read a price chart.
            </p>
          </div>
          <div>
            {features.map(([label, title, answer]) => (
              <details key={label}>
                <summary>
                  <span className="muted text-xs">{label}</span>
                  {title}
                  <Plus size={18} />
                </summary>
                <p className="muted">{answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="flex flex-wrap items-center justify-between gap-6 py-16 border-t">
          <div>
            <h2>Start your watchlist.</h2>
            <p className="muted mt-3">
              Create an account to follow companies and set price alerts.
            </p>
          </div>
          <Join />
        </section>
      </main>
      <footer className="border-t py-8 flex flex-wrap justify-between items-center gap-4">
        <strong>pico.</strong>
        <small className="muted">
          For education only. No financial advice or trading. Investing involves
          risk.
        </small>
      </footer>
    </div>
  );
}
