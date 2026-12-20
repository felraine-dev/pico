import { PicoLoader } from "@/components/common/PicoLoader";
import { Check } from "lucide-react";

import { useTheme } from "@/providers/ThemeProvider";
import type { Theme } from "@/services/api";
export function ThemePreview({ value }: { value: Theme }) {
  return (
    <span
      aria-hidden="true"
      data-theme={value}
      className="bg-background border p-4 rounded-lg block w-full"
    >
      <span className="flex items-center gap-2 mb-3">
        <span className="bg-primary size-3 rounded-full" />
        <span className="bg-foreground h-1.5 w-1/3 rounded-full" />
      </span>
      <span className="block border bg-card rounded-lg px-3 py-2">
        <svg viewBox="0 0 120 36" className="w-full h-10 text-primary">
          <path
            d="M1 31 L17 19 26 23 42 10 56 21 68 14 80 19 93 7 105 12 119 2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      </span>
    </span>
  );
}
export function ThemePicker() {
  const { theme, change, busy } = useTheme();
  return (["midnight", "sage", "editorial"] as const).map((t) => (
    <button
      key={t}
      disabled={busy}
      aria-pressed={theme === t}
      onClick={() => change(t)}
      className="border aria-pressed:border-primary flex flex-col gap-3 p-3 hover:bg-accent rounded-lg"
    >
      <ThemePreview value={t} />
      <span className="flex items-center justify-between w-full capitalize text-sm font-medium">
        {t}
        {theme === t && <Check size={16} />}
      </span>
    </button>
  ));
}
export function ThemeSwitcher() {
  const { busy } = useTheme();
  return (
    <>
      <div
        role="group"
        aria-label="Theme"
        className="grid sm:grid-cols-3 gap-3"
      >
        <ThemePicker />
      </div>
      <p role="status" className="muted mt-3 text-sm">
        {busy ? <PicoLoader compact label="Saving theme" /> : ""}
      </p>
    </>
  );
}
