import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
export function SettingsPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
      <section className="border-t mt-8 pt-8" aria-labelledby="appearance">
        <h2 id="appearance" className="text-xl tracking-tight">
          Appearance
        </h2>
        <p className="muted mt-2 mb-6">
          Choose a theme. Pico saves it to your account automatically.
        </p>
        <ThemeSwitcher />
      </section>
    </div>
  );
}
