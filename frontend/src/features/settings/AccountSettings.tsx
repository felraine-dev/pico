import { useText } from "@/services/translate";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { request, type User, type Options } from "@/services/api";
import { useTheme } from "@/providers/ThemeProvider";
import { field } from "../portfolio/data";

type Device = {
  id: string;
  startedAt: string;
  expiresAt: string;
  current: boolean;
};
export function Security() {
  const tr = useText();

  const { session, logout } = useTheme();
  const token = session!.token;
  const [error, setError] = useState("");
  const sessions = useQuery({
    queryKey: ["sessions", session!.user.email],
    queryFn: () => request<Device[]>("/users/sessions", {}, token, "GET"),
    retry: false,
    gcTime: 0,
    refetchInterval: 60000,
  });
  const action = useMutation({
    gcTime: 0,
    mutationFn: async (
      input:
        | { id: string | null }
        | { currentPassword: string; newPassword: string },
    ) => {
      const revoke = "id" in input;
      await request(
        revoke ? "/users/sessions" : "/users/password",
        input,
        token,
      );
      if (revoke && input.id) {
        await sessions.refetch();
      } else logout();
    },
    onError: (e) => {
      if (e.message === "Session expired.") logout(true);
      else setError(e.message);
    },
  });
  return (
    <>
      <h3 className="font-semibold">{tr("Change password")}</h3>
      <p className="muted text-sm mt-2">
        {tr(
          "Use at least 12 characters. Changing your password signs you out on every device.",
        )}
      </p>
      <form
        className="max-w-md my-5 grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const values = new FormData(e.currentTarget);
          const currentPassword = String(values.get("current"));
          const newPassword = String(values.get("new"));
          setError("");
          if (newPassword !== values.get("repeat"))
            return setError(tr("Your new passwords don’t match."));
          if (newPassword === currentPassword)
            return setError(tr("Choose a different password."));
          if (new TextEncoder().encode(newPassword).length > 72)
            return setError(
              tr(
                "Try a shorter password. Some characters take up extra space.",
              ),
            );
          action.mutate({ currentPassword, newPassword });
        }}
      >
        {["Current password", "New password", "Confirm new password"].map(
          (label, i) => (
            <label key={label}>
              {tr(label)}
              <input
                className={field}
                type="password"
                required
                minLength={i ? 12 : 1}
                maxLength={72}
                autoComplete={i ? "new-password" : "current-password"}
                name={["current", "new", "repeat"][i]}
              />
            </label>
          ),
        )}
        <Button className="justify-self-start" disabled={action.isPending}>
          {tr("Change password")}
        </Button>
      </form>
      {error && (
        <p role="alert" className="decline">
          {error}
        </p>
      )}
      <h3 className="font-semibold mt-8 border-t pt-6">
        {tr("Active sessions")}
      </h3>
      {sessions.isPending && <p role="status">{tr("Checking sessions…")}</p>}
      {sessions.isError && (
        <button className="underline" onClick={() => sessions.refetch()}>
          {tr("Retry loading sessions")}
        </button>
      )}
      {sessions.data?.map((d) => (
        <div
          className="flex items-center justify-between flex-wrap gap-2 border-b py-4"
          key={d.id}
        >
          <div>
            <strong>
              {d.current ? tr("This session") : tr("Other session")}
            </strong>
            <p className="muted text-sm">
              {tr("Signed in")}{" "}
              {new Date(d.startedAt).toLocaleString(
                document.documentElement.dataset.locale,
              )}{" "}
              {tr("· Expires")}{" "}
              {new Date(d.expiresAt).toLocaleTimeString(
                document.documentElement.dataset.locale,
              )}
            </p>
          </div>
          {!d.current && (
            <Button
              variant="outline"
              disabled={action.isPending}
              onClick={() => {
                setError("");
                action.mutate({ id: d.id });
              }}
            >
              {tr("Sign out session")}
            </Button>
          )}
        </div>
      ))}
      <Button
        className="mt-5"
        variant="outline"
        disabled={action.isPending}
        onClick={() => {
          if (
            window.confirm(
              tr("Sign out of all Pico sessions, including this one?"),
            )
          )
            action.mutate({ id: null });
        }}
      >
        {tr("Sign out everywhere")}
      </Button>
    </>
  );
}

const formats = {
  "en-US": "English (US)",
  "en-GB": "English (UK)",
  "en-PH": "English (Philippines)",
  "de-DE": "German (Germany)",
  "es-ES": "Spanish (Spain)",
  "fr-FR": "French (France)",
};
export function Preferences({ section }: { section: string }) {
  const tr = useText();

  const { session, refreshProfile, logout, busy } = useTheme();
  const user = session!.user;
  const [name, rename] = useState(user.fullName);
  const [options, update] = useState<Options>({
    language: user.language ?? "en",
    locale: user.locale ?? "en-US",
    chartRange: user.chartRange ?? "1M",
    advanced: user.advanced ?? false,
    rising: user.rising ?? true,
    alerts: user.alerts ?? true,
    moves: user.moves ?? true,
  });
  const profile = section === "Profile";
  const save = useMutation({
    mutationFn: () =>
      request<User>(
        profile ? "/users/profile" : "/users/options",
        profile ? { fullName: name.trim() } : options,
        session!.token,
      ),
    onSuccess: (next) => {
      refreshProfile(session!.token, next);
      rename(next.fullName);
    },
    onError: (e) => {
      if (e.message === "Session expired.") logout(true);
    },
  });
  function toggle(
    key: "alerts" | "moves" | "advanced",
    title: string,
    text: string,
  ) {
    return (
      <label className="flex gap-3 items-start cursor-pointer">
        <input
          type="checkbox"
          className="size-4 shrink-0 mt-1 accent-primary"
          checked={options[key]}
          onChange={(e) => update({ ...options, [key]: e.target.checked })}
        />
        <span>
          {tr(title)}
          <span className="block muted text-sm mt-1">{tr(text)}</span>
        </span>
      </label>
    );
  }
  return (
    <form
      onChange={() => save.reset()}
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <fieldset
        disabled={save.isPending || busy}
        className="min-w-0 grid gap-5"
      >
        {profile && (
          <>
            <label>
              {tr("Full name")}
              <input
                className={field}
                required
                maxLength={100}
                autoComplete="name"
                value={name}
                onChange={(e) => rename(e.target.value)}
              />
            </label>
            <label>
              {tr("Email address")}
              <input className={field + " muted"} value={user.email} readOnly />
            </label>
          </>
        )}
        {section === "Appearance" &&
          toggle(
            "advanced",
            "Advanced mode",
            "Hide inline explanations beside financial terms. Leave this off for beginner guidance.",
          )}
        {section === "Notifications" && (
          <>
            {toggle(
              "alerts",
              "Price alerts",
              "Pause or resume checks for your saved watchlist targets. Paused targets stay saved.",
            )}
            {toggle(
              "moves",
              "Daily moves",
              "Receive in-app notifications when a watched investment moves 3% or more.",
            )}
          </>
        )}
        {section === "Dashboard" && (
          <>
            <label>
              {tr("Show first on the dashboard")}
              <select
                className={field}
                value={options.rising ? "up" : "down"}
                onChange={(e) =>
                  update({ ...options, rising: e.target.value === "up" })
                }
              >
                <option value="up">{tr("Gainers")}</option>
                <option value="down">{tr("Losers")}</option>
              </select>
            </label>
            <label>
              {tr("Default stock chart period")}
              <select
                className={field}
                value={options.chartRange}
                onChange={(e) =>
                  update({ ...options, chartRange: e.target.value })
                }
              >
                {["1D", "1W", "1M", "3M", "6M", "1Y", "5Y", "Lifetime"].map(
                  (v) => (
                    <option key={v} value={v}>
                      {tr(v)}
                    </option>
                  ),
                )}
              </select>
            </label>
          </>
        )}
        {section === "Language & region" && (
          <>
            <label>
              {tr("Interface language")}
              <select
                className={field}
                value={options.language}
                onChange={(e) =>
                  update({ ...options, language: e.target.value })
                }
              >
                <option value="en">English</option>
                <option value="es">Español</option>
                <option value="fil">Filipino</option>
                <option value="fr">Français</option>
              </select>
            </label>
            <label>
              {tr("Date and number format")}
              <select
                className={field}
                value={options.locale}
                onChange={(e) => update({ ...options, locale: e.target.value })}
              >
                {Object.entries(formats).map(([code, label]) => (
                  <option key={code} value={code}>
                    {tr(label)}
                  </option>
                ))}
              </select>
            </label>
            <div className="panel p-4">
              <p className="muted text-sm mb-1">{tr("Format preview")}</p>
              {new Date().toLocaleDateString(options.locale, {
                dateStyle: "medium",
              })}{" "}
              ·{" "}
              {(1234.56).toLocaleString(options.locale, {
                style: "currency",
                currency: "USD",
              })}
            </div>
            <p className="text-sm muted">
              {tr(
                "Prices remain in USD and trading dates stay on the US market calendar.",
              )}
            </p>
          </>
        )}
        <div className="flex items-center gap-4">
          <Button disabled={profile && !name.trim()}>
            {tr("Save changes")}
          </Button>
          {save.isSuccess && (
            <span role="status" className="text-primary">
              {tr("Saved")}
            </span>
          )}
        </div>
        {save.error && (
          <p role="alert" className="decline">
            {tr(save.error.message)}
          </p>
        )}
      </fieldset>
    </form>
  );
}
