"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const DEMO_EMAIL = "admin@dox.app";
const DEMO_PASSWORD = "DoxAdmin123!";

type Mode = "login" | "signup";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const isLogin = mode === "login";

  async function authenticate(
    credentials: { email: string; password: string; name?: string },
    demo = false,
  ) {
    setError(null);
    if (demo) setDemoLoading(true);
    else setLoading(true);

    try {
      const response = await fetch(
        isLogin ? "/api/auth/login" : "/api/auth/signup",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isLogin
              ? {
                  email: credentials.email,
                  password: credentials.password,
                }
              : {
                  name: credentials.name ?? name,
                  email: credentials.email,
                  password: credentials.password,
                },
          ),
        },
      );

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        user?: { name: string };
      };

      if (!response.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        if (demo) toast.error("Demo sign-in failed.");
        return;
      }

      toast.success(
        isLogin
          ? `Welcome back${data.user?.name ? `, ${data.user.name.split(" ")[0]}` : ""}.`
          : "Your workspace is ready.",
      );
      router.push("/app");
      router.refresh();
    } catch {
      setError("Could not reach Dox. Check your connection and try again.");
    } finally {
      setLoading(false);
      setDemoLoading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await authenticate({ email, password, name });
  }

  async function handleDemo() {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    await authenticate(
      { email: DEMO_EMAIL, password: DEMO_PASSWORD },
      true,
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <p className="mb-2 flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-accent">
        <span className="h-px w-5 bg-accent" />
        {isLogin ? "Welcome back" : "Create your workspace"}
      </p>
      <h1 className="font-display text-[2.55rem] leading-[1.02] tracking-tight text-ink">
        {isLogin ? (
          <>
            Pick up where you{" "}
            <span className="italic text-ink-soft">left off.</span>
          </>
        ) : (
          <>
            Start with a{" "}
            <span className="italic text-ink-soft">calmer page.</span>
          </>
        )}
      </h1>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        {isLogin
          ? "Sign in to your documents, fonts, and your AI co-writer."
          : "Free, fast, and ready in about ten seconds."}
      </p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4">
        {!isLogin && (
          <div className="space-y-1.5">
            <Label htmlFor="name">Full name</Label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <Input
                id="name"
                name="name"
                autoComplete="name"
                placeholder="Ada Lovelace"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                className="h-11 pl-10"
              />
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="h-11 pl-10"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            {isLogin && (
              <span className="text-[10.5px] text-muted">
                8+ characters
              </span>
            )}
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isLogin ? "current-password" : "new-password"}
              placeholder="••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={isLogin ? undefined : 8}
              className="h-11 pl-10 pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-ink/5 hover:text-ink"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/25 bg-red-500/[0.06] px-3 py-2.5 text-[12px] text-red-700 dark:text-red-300"
          >
            {error}
          </div>
        )}

        <Button
          type="submit"
          variant="accent"
          size="lg"
          className="w-full"
          disabled={loading || demoLoading}
        >
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              {isLogin ? "Signing in…" : "Creating workspace…"}
            </>
          ) : (
            <>
              {isLogin ? "Sign in" : "Create account"}
              <ArrowRight className="size-4" />
            </>
          )}
        </Button>
      </form>

      {isLogin && (
        <div className="mt-5 rounded-xl border border-dashed border-line bg-surface/60 p-3.5">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <ShieldCheck className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11.5px] font-medium text-ink">Test admin account</p>
              <p className="mt-0.5 break-all font-mono text-[10.5px] text-muted">
                {DEMO_EMAIL} · {DEMO_PASSWORD}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="subtle"
            size="sm"
            className="mt-3 w-full"
            onClick={handleDemo}
            disabled={loading || demoLoading}
          >
            {demoLoading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <KeyRound className="size-3.5" />
            )}
            {demoLoading ? "Opening workspace…" : "Sign in as demo admin"}
          </Button>
        </div>
      )}

      <p className="mt-6 text-center text-[12px] text-muted">
        {isLogin ? "New to Dox?" : "Already have an account?"}{" "}
        <Link
          href={isLogin ? "/signup" : "/login"}
          className={cn(
            "font-medium text-ink underline decoration-accent/40 decoration-2 underline-offset-4 transition-colors hover:decoration-accent",
          )}
        >
          {isLogin ? "Create an account" : "Sign in"}
        </Link>
      </p>

      {!isLogin && (
        <p className="mt-4 text-center text-[10.5px] leading-relaxed text-muted">
          By creating an account you agree to keep your test documents kind. No
          tracking, no third-party analytics.
        </p>
      )}
    </motion.div>
  );
}
