import { useText } from "@/services/translate";
import { useLayoutEffect, useRef, useState } from "react";
import { PicoLoader } from "@/components/common/PicoLoader";
import {
  createChart,
  AreaSeries,
  ColorType,
  type Logical,
  type UTCTimestamp,
} from "lightweight-charts";
import { useTheme } from "@/providers/ThemeProvider";
import { money, date, percent, type History } from "./data";

type Vertex = { x: number; y: number };

// Match vertices by progress along each period, retaining every peak in both lines.
function sample(line: Vertex[], progress: number) {
  const index = progress * (line.length - 1);
  const a = line[Math.floor(index)],
    b = line[Math.ceil(index)];
  const t = index % 1;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function PriceChart({
  points,
  intraday,
  pending,
}: {
  points: History["points"];
  intraday: boolean;
  pending?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const previous = useRef<{ points: History["points"]; line: Vertex[] } | null>(
    null,
  );
  const tr = useText();
  const { theme } = useTheme();
  const [focus, setFocus] = useState<number | null>(null);
  const point = points[focus ?? points.length - 1] ?? points[points.length - 1];
  const first = points[0];
  const stamp = (time: number) =>
    intraday
      ? new Date(time * 1000).toLocaleTimeString(
          document.documentElement.dataset.locale || "en-US",
          {
            timeZone: "America/New_York",
            hour: "numeric",
            minute: "2-digit",
          },
        ) + " ET"
      : date(time * 1000);
  useLayoutEffect(() => {
    setFocus(null);
    const container = ref.current!;
    const css = getComputedStyle(container);
    const color = (name: string) => css.getPropertyValue("--" + name).trim();
    const accent = color("chart-1");
    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: color("muted-foreground"),
        fontFamily: css.fontFamily,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: color("border") },
      },
      rightPriceScale: { borderVisible: false },
      timeScale: {
        borderVisible: false,
        timeVisible: intraday,
        secondsVisible: false,
        fixLeftEdge: true,
        fixRightEdge: true,
        tickMarkFormatter: (time: UTCTimestamp) =>
          intraday
            ? new Date(time * 1000).toLocaleTimeString("en-GB", {
                timeZone: "America/New_York",
                hour: "2-digit",
                minute: "2-digit",
              })
            : null,
      },
      localization: {
        timeFormatter: (time: UTCTimestamp) =>
          intraday
            ? new Date(time * 1000).toLocaleTimeString(
                document.documentElement.dataset.locale || "en-US",
                {
                  timeZone: "America/New_York",
                  hour: "numeric",
                  minute: "2-digit",
                },
              )
            : date(time * 1000),
      },
      handleScroll: false,
      handleScale: false,
    });
    const series = chart.addSeries(AreaSeries, {
      lineColor: accent,
      topColor: accent + "52",
      bottomColor: accent + "00",
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
    });
    series.setData(
      points.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })),
    );
    chart.timeScale().fitContent();
    chart.subscribeCrosshairMove((e) =>
      setFocus(e.logical != null && points[e.logical] ? e.logical : null),
    );
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    const geometry = () =>
      points.map((p, i) => ({
        x: Number(chart.timeScale().logicalToCoordinate(i as Logical)),
        y: Number(series.priceToCoordinate(p.value)),
      }));
    const from =
      previous.current?.points !== points ? previous.current?.line : null;
    previous.current = null;
    let active: Vertex[] | null = null;
    let frame = 0;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (from && motion.matches && ctx) {
      // Flush the pending fit before reading the final pixel coordinates.
      chart.takeScreenshot();
      const to = geometry();
      const positions = [
        ...new Set(
          [from, to].flatMap((line) =>
            line.map((_, i) => i / (line.length - 1)),
          ),
        ),
      ].sort((a, b) => a - b);
      const pairs = positions.map((t) => [sample(from, t), sample(to, t)]);
      const ratio = window.devicePixelRatio;
      const { clientWidth: width, clientHeight: height } = container;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      canvas.className = "chart-morph";
      canvas.setAttribute("aria-hidden", "true");
      container.append(canvas);
      ctx.scale(ratio, ratio);
      const bottom = chart.panes()[0].getHeight();
      const fill = ctx.createLinearGradient(0, 0, 0, bottom);
      fill.addColorStop(0, accent + "52");
      fill.addColorStop(1, accent + "00");
      ctx.fillStyle = fill;
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.strokeStyle = accent;
      // Only pixels interpolate. Keep tooltips off until the real series returns.
      container.style.pointerEvents = "none";
      series.applyOptions({
        lineColor: "transparent",
        topColor: "transparent",
        bottomColor: "transparent",
      });
      const start = performance.now();
      function draw(now: number) {
        if (!ctx) return;
        const t = Math.min(1, Math.max(0, (now - start) / 560));
        if (
          t === 1 ||
          !motion.matches ||
          width !== container.clientWidth ||
          height !== container.clientHeight
        ) {
          active = null;
          series.applyOptions({
            lineColor: accent,
            topColor: accent + "52",
            bottomColor: accent + "00",
          });
          container.style.pointerEvents = "";
          frame = requestAnimationFrame(() => canvas.remove());
          return;
        }
        const k = t * t * (3 - 2 * t);
        active = pairs.map(([a, b]) => ({
          x: a.x + (b.x - a.x) * k,
          y: a.y + (b.y - a.y) * k,
        }));
        ctx.clearRect(0, 0, width, height);
        ctx.beginPath();
        for (const p of active) ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.lineTo(active[active.length - 1].x, bottom);
        ctx.lineTo(active[0].x, bottom);
        ctx.fill();
        frame = requestAnimationFrame(draw);
      }
      draw(start);
    }
    return () => {
      cancelAnimationFrame(frame);
      canvas.remove();
      container.style.pointerEvents = "";
      if (motion.matches && container.isConnected && container.clientWidth)
        previous.current = { points, line: active ?? geometry() };
      chart.remove();
    };
  }, [theme, points, intraday]);
  return (
    <div>
      <div className="flex gap-3 items-center flex-wrap text-sm my-4 min-h-6">
        {pending ? (
          <>
            <PicoLoader compact label="Updating chart" />
            <span className="muted">{pending}</span>
          </>
        ) : (
          <>
            <span className="muted">{stamp(point.time)}</span>
            <strong>{money(point.value)}</strong>
            <span>{percent(point.value / first.value - 1)} from start</span>
          </>
        )}
      </div>
      <div
        ref={ref}
        className="price-chart relative overflow-hidden"
        aria-label={tr("Closing prices")}
      />
      <div className="flex justify-between text-xs muted mt-3">
        <span>
          {stamp(first.time)} · {money(first.value)}
        </span>
        <span>{stamp(points[points.length - 1].time)}</span>
      </div>
    </div>
  );
}
