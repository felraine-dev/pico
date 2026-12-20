import { useEffect, useRef } from "react";

export function LoginWaves() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const phase = useRef(0);
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      last = 0;
    function draw(now: number) {
      if (!ctx) return;
      if (!reduced.matches) frame = requestAnimationFrame(draw);
      if (last && now - last < 33) return;
      if (last) phase.current += Math.min(now - last, 60) * 0.00042;
      last = now;
      const t = phase.current,
        w = el.clientWidth,
        h = el.clientHeight;
      const scale = Math.min(2, window.devicePixelRatio);
      if (
        el.width !== Math.round(w * scale) ||
        el.height !== Math.round(h * scale)
      ) {
        el.width = Math.round(w * scale);
        el.height = Math.round(h * scale);
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = getComputedStyle(el).color;
      ctx.lineWidth = 0.85;
      const mobile = w < 640;
      const rows = mobile ? 18 : 26;
      const point = (u: number, z: number) => {
        const x = mobile ? 0.18 + u * 0.51 : u;
        return (
          (mobile ? 0.76 : 1) *
          h *
          (0.71 +
            0.2 * z +
            0.15 * Math.sin(x * 9 + t + z * 3) +
            0.16 * Math.cos(14 * x - t * 0.73 - z * 2) +
            0.08 * Math.sin(x * 5 - t * 1.3))
        );
      };
      for (let i = 0; i <= rows; i++) {
        ctx.globalAlpha = 0.35 - (i / rows) * 0.234;
        ctx.beginPath();
        for (let px = 0; px < w + 5; px += mobile ? 2 : 5)
          ctx.lineTo(px, point(px / w, i / rows));
        ctx.stroke();
      }
      ctx.globalAlpha = mobile ? 0.075 : 0.105;
      for (let px = -140; px < w + 140; px += 18) {
        ctx.beginPath();
        for (let i = 0; i <= rows; i++) {
          const x = px + (px - w / 2) * i * 0.012;
          ctx.lineTo(x, point(x / w, i / rows));
        }
        ctx.stroke();
      }
    }
    function restart() {
      cancelAnimationFrame(frame);
      last = 0;
      draw(performance.now());
    }
    const observer = new ResizeObserver(restart);
    observer.observe(el);
    reduced.addEventListener("change", restart);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", restart);
    };
  }, []);
  return (
    <div className="login-art">
      <canvas
        ref={canvas}
        className="size-full text-primary"
        aria-hidden="true"
      />
    </div>
  );
}
