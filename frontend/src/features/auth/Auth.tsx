import { LoginWaves } from "./LoginWaves";
import { PicoLoader } from "@/components/common/PicoLoader";
import { Link, Navigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/providers/ThemeProvider";
import { request, type Session } from "@/services/api";
import { ErrorState } from "@/components/layout/Layout";

export function Auth({ signup = false }: { signup?: boolean }) {
  const { session, start, theme, expired } = useTheme();
  const [visible, toggle] = useState(false);
  const schema = z
    .object({
      fullName: signup
        ? z.string().trim().min(1, "Enter your name").max(100)
        : z.string().optional(),
      email: z.string().trim().email("Enter a valid email").max(254),
      password: z
        .string()
        .min(
          signup ? 12 : 1,
          signup ? "Use at least 12 characters." : "Enter your password.",
        )
        .refine((s) => !!s.trim(), "Your password can’t be all spaces.")
        .refine(
          (s) => new TextEncoder().encode(s).length <= 72,
          "That password is too long. Try a shorter one.",
        ),
      confirmation: z.string().optional(),
    })
    .refine((d) => !signup || d.password === d.confirmation, {
      path: ["confirmation"],
      message: "Passwords must match",
    });
  type Fields = z.infer<typeof schema>;
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Fields>({ resolver: zodResolver(schema) });
  const mutation = useMutation({
    mutationFn: ({ fullName, email, password }: Fields) =>
      request<Session>(
        signup ? "/auth/register" : "/auth/login",
        signup ? { fullName, email, password, theme } : { email, password },
      ),
    onSuccess: start,
    gcTime: 0,
  });
  if (session) return <Navigate to="/dashboard" replace />;
  function field(name: keyof Fields, label: string, auto: string) {
    const secret = name === "password" || name === "confirmation";
    return (
      <div>
        <label htmlFor={name}>{label}</label>
        <div className="relative">
          <input
            {...register(name)}
            id={name}
            type={
              secret && !visible
                ? "password"
                : name === "email"
                  ? "email"
                  : "text"
            }
            autoComplete={auto}
            aria-invalid={!!errors[name]}
            className="border w-full py-3 pl-3 pr-12 mt-2 rounded-lg bg-background"
          />
          {name === "password" && (
            <button
              type="button"
              className="absolute right-3 top-5"
              aria-label={visible ? "Hide passwords" : "Show passwords"}
              onClick={() => toggle(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          )}
        </div>
        {errors[name] && <ErrorState message={errors[name].message!} />}
      </div>
    );
  }
  return (
    <main className={signup ? "" : "login-screen"}>
      <div className="max-w-md mx-auto px-5 py-12">
        <h1 className="text-4xl font-semibold tracking-tight">
          {signup ? "Create your account" : "Welcome back"}
        </h1>
        {expired && !signup && (
          <p role="status">Your session expired. Sign in again.</p>
        )}
        <form
          noValidate
          className="grid gap-5 my-8 text-sm"
          onSubmit={handleSubmit((data) => mutation.mutate(data))}
        >
          {signup && field("fullName", "Full name", "name")}
          {field("email", "Email", "email")}
          {field(
            "password",
            "Password",
            signup ? "new-password" : "current-password",
          )}
          {signup && (
            <>
              <p>Use at least 12 characters.</p>
              {field("confirmation", "Confirm password", "new-password")}
            </>
          )}
          {mutation.error && <ErrorState message={mutation.error.message} />}
          <Button disabled={mutation.isPending}>
            {mutation.isPending ? (
              <PicoLoader compact label="Please wait" />
            ) : signup ? (
              "Create account"
            ) : (
              "Log in"
            )}
          </Button>
        </form>
        <Link className="underline" to={signup ? "/login" : "/register"}>
          {signup
            ? "Already registered? Log in"
            : "New to Pico? Create an account"}
        </Link>
      </div>
      {!signup && <LoginWaves />}
    </main>
  );
}
