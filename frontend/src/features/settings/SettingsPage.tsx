import { useText } from "@/services/translate";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { Preferences, Security } from "./AccountSettings";
import { useSearchParams } from "react-router-dom";
import {
  Palette,
  UserRound,
  ShieldCheck,
  Bell,
  Globe,
  LayoutDashboard,
  Info,
} from "lucide-react";
const sections = [
  ["Appearance", Palette],
  ["Profile", UserRound],
  ["Security", ShieldCheck],
  ["Notifications", Bell],
  ["Dashboard", LayoutDashboard],
  ["Language & region", Globe],
  ["About Pico", Info],
] as const;
export function SettingsPage() {
  const tr = useText();

  const [params, set] = useSearchParams();
  const section =
    sections.find(([label]) => label === params.get("section"))?.[0] ??
    "Appearance";
  return (
    <article className="market">
      <h1 className="market-title">{tr("Settings")}</h1>
      <div className="mt-8 grid lg:grid-cols-[13rem_1fr] gap-7 lg:gap-12">
        <nav
          aria-label={tr("Settings sections")}
          className="hidden lg:flex flex-col gap-1"
        >
          {sections.map(([label, Icon]) => (
            <button
              key={label}
              aria-current={label === section ? "page" : undefined}
              className="flex items-center gap-3 rounded-lg text-left text-sm font-medium p-3 hover:bg-accent aria-[current=page]:bg-accent"
              onClick={() => set({ section: label })}
            >
              <Icon
                className={label === section ? "text-primary" : "muted"}
                size={18}
              />
              {tr(label)}
            </button>
          ))}
        </nav>
        <select
          aria-label={tr("Settings section")}
          className="lg:hidden border rounded-lg p-3 bg-background w-full min-w-0"
          value={section}
          onChange={(e) => set({ section: e.target.value })}
        >
          {sections.map(([label]) => (
            <option value={label} key={label}>
              {tr(label)}
            </option>
          ))}
        </select>
        <section
          aria-labelledby="setting-title"
          className="min-w-0 max-w-2xl"
          key={section}
        >
          <h2 className="market-heading mb-5" id="setting-title">
            {tr(section)}
          </h2>
          {section === "Appearance" && (
            <div className="border-b mb-6 pb-3">
              <p className="muted mb-5">
                {tr("Choose a theme. Pico saves it automatically.")}
              </p>
              <ThemeSwitcher />
            </div>
          )}
          {section === "Security" ? (
            <Security />
          ) : section === "About Pico" ? (
            <div className="space-y-4">
              <p>
                {tr(
                  "Pico helps you explore US markets and track investments. Portfolio entries and planner scenarios never place orders.",
                )}
              </p>
              <p className="muted">
                {tr(
                  "Market data may be delayed or illustrative. Check the source and date shown with each price.",
                )}
              </p>
              <a
                className="inline-block underline"
                href="https://github.com/felraine-dev/pico"
                target="_blank"
                rel="noopener noreferrer"
              >
                {tr("Project and license ↗")}
              </a>
            </div>
          ) : (
            <Preferences section={section} />
          )}
        </section>
      </div>
    </article>
  );
}
