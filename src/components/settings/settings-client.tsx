"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Bot,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Feather,
  KeyRound,
  Loader2,
  Settings2,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import {
  AI_PROVIDERS,
  aiProviderMeta,
  type AiProviderId,
} from "@/lib/ai/providers";
import type { PublicUser } from "@/lib/db";
import type { PublicAiSettings } from "@/lib/settings";
import { Avatar } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { GeminiMark } from "@/components/ui/gemini-mark";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";

const PROVIDER_ICONS: Record<AiProviderId, typeof Bot> = {
  openai: Bot,
  gemini: Sparkles,
  groq: Zap,
  claude: Feather,
};

export function SettingsClient({
  user,
  initialSettings,
}: {
  user: PublicUser;
  initialSettings: PublicAiSettings;
}) {
  const [saved, setSaved] = useState<PublicAiSettings>(initialSettings);
  const [provider, setProvider] = useState<AiProviderId>(initialSettings.provider);
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(initialSettings.model);
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);

  const meta = aiProviderMeta(provider);
  const hasSavedKeyForProvider = saved.hasKey && saved.provider === provider;

  function selectProvider(next: AiProviderId) {
    if (next === provider) return;
    setProvider(next);
    setApiKey("");
    setShowKey(false);
    setModel(next === saved.provider ? saved.model : "");
  }

  async function save() {
    setSaving(true);
    try {
      const response = await fetch("/api/settings/ai", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          model,
          ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
        }),
      });
      const data = (await response.json()) as {
        settings?: PublicAiSettings;
        message?: string;
        error?: string;
      };
      if (!response.ok || !data.settings) {
        toast.error(data.error ?? "Could not save your AI settings.");
        return;
      }
      setSaved(data.settings);
      setProvider(data.settings.provider);
      setModel(data.settings.model);
      setApiKey("");
      setShowKey(false);
      toast.success(data.message ?? "AI settings saved.");
    } catch {
      toast.error("Could not save your AI settings. Try again.");
    } finally {
      setSaving(false);
    }
  }

  const connected = saved.hasKey;
  const savedMeta = aiProviderMeta(saved.provider);
  const SavedIcon = PROVIDER_ICONS[saved.provider];

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line/80 glass px-4 sm:px-8">
        <Link
          href="/app"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12px] text-muted transition-colors hover:bg-ink/5 hover:text-ink"
        >
          <ArrowLeft className="size-3.5" /> Documents
        </Link>
        <span className="text-line">/</span>
        <span className="text-[12px] font-medium text-ink">Settings</span>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle className="size-8" />
          <Avatar name={user.name} color={user.avatarColor} size="sm" />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-8 sm:py-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="mb-2 flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">
            <span className="h-px w-5 bg-accent" />
            Settings
          </p>
          <h1 className="font-display text-[2.6rem] leading-[1] tracking-tight text-ink sm:text-5xl">
            Your AI <span className="italic text-ink-soft">co-writer.</span>
          </h1>
          <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-muted">
            Pick the provider that powers Dox AI and bring your own API key from
            OpenAI, Gemini, Groq, or Claude. Your key is encrypted at rest and
            only sent to the provider you choose.
          </p>
        </motion.div>

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-serif text-xl tracking-tight text-ink">
                  <Settings2 className="size-4 text-accent" /> AI provider
                </h2>
                <p className="mt-1 text-[11.5px] text-muted">
                  Switch anytime. Changes apply to your next AI edit.
                </p>
              </div>
            </div>

            {!connected && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-800 dark:text-amber-200">
                <KeyRound className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  Dox AI needs a connected provider. Choose one below and add its
                  API key to get started.
                </span>
              </div>
            )}

            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {AI_PROVIDERS.map((item, index) => {
                const Icon = PROVIDER_ICONS[item.id];
                const selected = provider === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    onClick={() => selectProvider(item.id)}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.35,
                      delay: 0.12 + index * 0.045,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.99 }}
                    aria-pressed={selected}
                    className={cn(
                      "tweak-card relative flex items-start gap-3 overflow-hidden rounded-2xl border p-3.5 text-left transition-[border-color,background-color,box-shadow] duration-300",
                      selected
                        ? "border-ink/25 bg-surface shadow-lift"
                        : "border-line bg-surface-2/50 hover:border-ink/15 hover:bg-surface",
                    )}
                  >
                    {selected && (
                      <motion.span
                        layoutId="provider-glow"
                        className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-accent/35"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    )}
                    <span
                      className="relative flex size-9 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: `${item.accent}18`,
                        color: item.accent,
                      }}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="relative min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-[12.5px] font-medium text-ink">
                        {item.name}
                        <AnimatePresence>
                          {selected && (
                            <motion.span
                              initial={{ scale: 0, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0, opacity: 0 }}
                              className="ml-auto flex size-4 items-center justify-center rounded-full bg-accent text-white"
                            >
                              <Check className="size-2.5" />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </span>
                      <span className="mt-0.5 block text-[10.5px] leading-relaxed text-muted">
                        {item.tagline}
                      </span>
                      {item.id === saved.provider && saved.hasKey ? (
                        <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-sage-soft px-2 py-0.5 text-[9px] font-medium text-sage">
                          <span className="size-1 rounded-full bg-sage" /> connected
                        </span>
                      ) : null}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={provider}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="mt-5"
              >
                <div className="space-y-4 rounded-xl border border-line bg-surface-2/40 p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="ai-api-key">API key</Label>
                      {hasSavedKeyForProvider && (
                        <span className="rounded-full bg-sage-soft px-2 py-0.5 text-[9.5px] font-medium text-sage">
                          Saved {saved.keyPreview}
                        </span>
                      )}
                    </div>
                    <div className="relative mt-1.5">
                      <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
                      <Input
                        id="ai-api-key"
                        type={showKey ? "text" : "password"}
                        value={apiKey}
                        onChange={(event) => setApiKey(event.target.value)}
                        autoComplete="off"
                        spellCheck={false}
                        placeholder={
                          hasSavedKeyForProvider
                            ? "Leave blank to keep the saved key"
                            : meta.keyPlaceholder
                        }
                        className="h-11 pl-10 pr-11 font-mono text-[12px]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((value) => !value)}
                        aria-label={showKey ? "Hide API key" : "Show API key"}
                        className="absolute right-2.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-ink/5 hover:text-ink"
                      >
                        {showKey ? (
                          <EyeOff className="size-3.5" />
                        ) : (
                          <Eye className="size-3.5" />
                        )}
                      </button>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted">
                      <span>{meta.keyHint}.</span>
                      {meta.docsUrl && (
                        <a
                          href={meta.docsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                        >
                          Get a key <ExternalLink className="size-2.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="ai-model">Model</Label>
                    <Input
                      id="ai-model"
                      value={model}
                      onChange={(event) => setModel(event.target.value)}
                      placeholder={meta.defaultModel}
                      spellCheck={false}
                      className="mt-1.5 h-11 font-mono text-[12px]"
                    />
                    <p className="mt-1.5 text-[10.5px] text-muted">
                      Leave blank to use the default,{" "}
                      <span className="font-mono text-ink-soft">
                        {meta.defaultModel}
                      </span>
                      .
                    </p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line/70 pt-5">
              <Button
                variant="accent"
                size="md"
                onClick={() => void save()}
                disabled={saving}
                className="min-w-[134px]"
              >
                {saving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Check className="size-4" />
                )}
                {saving ? "Saving…" : "Save settings"}
              </Button>
              <Button asChild variant="outline" size="md">
                <Link href="/app">Back to documents</Link>
              </Button>
              <span className="ml-auto text-[10.5px] text-muted">
                Applies to new edits immediately.
              </span>
            </div>
          </motion.section>

          <motion.aside
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-4"
          >
            <div className="sticky top-24 space-y-4">
              <div className="overflow-hidden rounded-2xl border border-line bg-surface p-5">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                    Current connection
                  </p>
                  <span
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[9.5px] font-medium",
                      connected
                        ? "bg-sage-soft text-sage"
                        : "bg-ink/[0.06] text-ink-soft",
                    )}
                  >
                    <span className={cn("relative flex size-1.5")}>
                      <span
                        className={cn(
                          "absolute inline-flex size-full rounded-full opacity-60",
                          connected ? "animate-ping bg-sage" : "bg-muted",
                        )}
                      />
                      <span
                        className={cn(
                          "relative inline-flex size-1.5 rounded-full",
                          connected ? "bg-sage" : "bg-muted",
                        )}
                      />
                    </span>
                    {connected ? "Connected" : "Not connected"}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <span
                    className="flex size-10 items-center justify-center rounded-xl"
                    style={
                      connected
                        ? {
                            backgroundColor: `${savedMeta.accent}18`,
                            color: savedMeta.accent,
                          }
                        : undefined
                    }
                  >
                    {connected ? (
                      saved.provider === "gemini" ? (
                        <GeminiMark className="size-4" />
                      ) : (
                        <SavedIcon className="size-4" />
                      )
                    ) : (
                      <KeyRound className="size-4 text-muted" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium text-ink">
                      {connected ? savedMeta.name : "No provider connected"}
                    </p>
                    <p
                      className={cn(
                        "truncate text-[10px] text-muted",
                        connected && "font-mono",
                      )}
                    >
                      {connected
                        ? saved.model || savedMeta.defaultModel
                        : "Add an API key to enable Dox AI"}
                    </p>
                  </div>
                </div>

                {connected && (
                  <div className="mt-4 flex items-center justify-between rounded-lg border border-line bg-surface-2/70 px-3 py-2 text-[10.5px]">
                    <span className="text-muted">API key</span>
                    <span className="font-mono text-ink-soft">{saved.keyPreview}</span>
                  </div>
                )}

                <p className="mt-4 text-[10.5px] leading-relaxed text-muted">
                  If the selected provider is unreachable or rejects the key, Dox
                  AI will ask you to check your settings before trying again.
                </p>
              </div>

              <div className="rounded-2xl border border-line bg-surface-2/50 p-4">
                <p className="flex items-center gap-2 text-[11px] font-medium text-ink">
                  <ShieldCheck className="size-3.5 text-sage" /> Private by
                  default
                </p>
                <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
                  Keys are encrypted at rest and never returned to the browser in
                  full. Only the provider you select receives your document text
                  for an AI edit.
                </p>
              </div>
            </div>
          </motion.aside>
        </div>
      </main>
    </div>
  );
}
