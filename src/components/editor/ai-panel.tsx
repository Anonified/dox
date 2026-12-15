"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp,
  Check,
  Flag,
  History,
  Loader2,
  Scissors,
  Settings,
  SpellCheck2,
  Undo2,
  PenLine,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { AiOp } from "@/lib/ai/types";
import { GeminiMark } from "@/components/ui/gemini-mark";
import { applyDocumentOps, sleep, streamSelectionReplacement } from "@/lib/editor/apply-ai";
import { cn } from "@/lib/utils";

type EngineInfo = {
  engine: "openai" | "gemini" | "groq" | "claude" | null;
  label: string;
  model?: string;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "error";
  text: string;
  steps?: string[];
};

type AiResponse =
  | {
      mode: "document";
      ops: AiOp[];
      summary: string;
      steps: string[];
      message?: string;
      engine: "openai" | "gemini" | "groq" | "claude" | null;
      label: string;
      savedVersionId?: string | null;
    }
  | {
      mode: "selection";
      replacement: string;
      summary: string;
      steps: string[];
      message?: string;
      engine: "openai" | "gemini" | "groq" | "claude" | null;
      label: string;
      savedVersionId?: string | null;
    };

type Applied = {
  snapshot: string;
  versionId: string | null;
  summary: string;
};

const SUGGESTIONS = [
  {
    label: "Improve writing",
    instruction: "Improve the writing while keeping my voice and meaning.",
    icon: PenLine,
  },
  {
    label: "Professional",
    instruction: "Make this sound professional, polished, and concise.",
    icon: GeminiMark,
  },
  {
    label: "Shorten",
    instruction: "Make this shorter and tighter without losing key points.",
    icon: Scissors,
  },
  {
    label: "Summarize",
    instruction: "Add a concise summary of the key points.",
    icon: Flag,
  },
  {
    label: "Fix grammar",
    instruction: "Fix any grammar, spelling, and punctuation issues.",
    icon: SpellCheck2,
  },
  {
    label: "Conclusion",
    instruction: "Add a short, strong conclusion to the document.",
    icon: Flag,
  },
];

let idCounter = 0;
const nextId = () => `msg_${Date.now()}_${idCounter++}`;

export function AiPanel({
  editor,
  docId,
  title,
  onClose,
  onApplied,
  onRunningChange,
  onOpenHistory,
}: {
  editor: Editor | null;
  docId: string;
  title: string;
  onClose: () => void;
  onApplied: () => void;
  onRunningChange: (running: boolean) => void;
  onOpenHistory: () => void;
}) {
  const [engine, setEngine] = useState<EngineInfo | null>(null);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "intro",
      role: "assistant",
      text: "Select a sentence and tell me what to change, or ask me to edit the whole page. I show every change in place — and you can undo the whole pass with one click.",
    },
  ]);
  const [running, setRunning] = useState(false);
  const [liveSteps, setLiveSteps] = useState<string[]>([]);
  const [completedSteps, setCompletedSteps] = useState(0);
  const [phase, setPhase] = useState<"idle" | "thinking" | "editing" | "done">("idle");
  const [selectionText, setSelectionText] = useState("");
  const [applied, setApplied] = useState<Applied | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fetch("/api/ai/status")
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (data?.label) setEngine(data as EngineInfo);
      })
      .catch(() => {
        setEngine({ engine: null, label: "Could not check AI provider" });
      });
  }, []);

  useEffect(() => {
    if (!editor) return;
    const update = () => {
      const { from, to } = editor.state.selection;
      setSelectionText(
        from === to
          ? ""
          : editor.state.doc.textBetween(from, to, " ").trim().slice(0, 240),
      );
    };
    update();
    editor.on("selectionUpdate", update);
    return () => {
      editor.off("selectionUpdate", update);
    };
  }, [editor]);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) {
      node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
    }
  }, [messages, liveSteps, completedSteps, running]);

  const runInstruction = useCallback(
    async (instruction: string) => {
      if (!editor || running) return;
      const trimmed = instruction.trim();
      if (!trimmed) return;

      const selection = editor.state.selection;
      const hasSelection = !selection.empty;
      const selected = hasSelection
        ? editor.state.doc.textBetween(selection.from, selection.to, " ")
        : "";
      const selectionRange = hasSelection
        ? { from: selection.from, to: selection.to }
        : null;

      setInput("");
      setRunning(true);
      onRunningChange(true);
      setMessages((current) => [
        ...current,
        { id: nextId(), role: "user", text: trimmed },
      ]);
      setPhase("thinking");
      setLiveSteps([]);
      setCompletedSteps(0);

      const snapshot = JSON.stringify(editor.getJSON());
      let stepList: string[] = [];
      let stepTimer: ReturnType<typeof setInterval> | null = null;

      try {
        const response = await fetch(`/api/docs/${docId}/ai`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            instruction: trimmed,
            title,
            content: JSON.stringify(editor.getJSON()),
            selection: hasSelection
              ? { from: selection.from, to: selection.to, text: selected }
              : null,
          }),
        });

        const data = (await response.json()) as AiResponse & { error?: string };
        if (!response.ok) {
          throw new Error(data.error ?? "Dox AI could not complete that edit.");
        }

        stepList = data.steps ?? [];
        setLiveSteps(stepList);
        setPhase("editing");
        setCompletedSteps(0);

        let currentStep = 0;
        if (stepList.length > 0) {
          stepTimer = setInterval(() => {
            currentStep = Math.min(currentStep + 1, stepList.length - 1);
            setCompletedSteps(currentStep);
          }, 360);
        }

        await sleep(60);

        if (data.mode === "selection") {
          if (data.replacement.trim() !== selected.trim()) {
            await streamSelectionReplacement(
              editor,
              data.replacement,
              selectionRange ?? undefined,
            );
          }
        } else {
          await applyDocumentOps(editor, data.ops ?? [], (done, total) => {
            const step = Math.min(
              Math.max(0, stepList.length - 1),
              Math.floor((done / Math.max(total, 1)) * stepList.length),
            );
            currentStep = step;
            setCompletedSteps(step);
          });
        }

        if (stepTimer) clearInterval(stepTimer);
        setCompletedSteps(stepList.length);

        const hasChanges =
          (data.mode === "document" && (data.ops?.length ?? 0) > 0) ||
          (data.mode === "selection" &&
            data.replacement.trim() !== selected.trim());

        setApplied(
          hasChanges
            ? {
                snapshot,
                versionId: data.savedVersionId ?? null,
                summary: data.summary,
              }
            : null,
        );

        setMessages((current) => [
          ...current,
          {
            id: nextId(),
            role: "assistant",
            text: data.message ?? data.summary,
            steps: data.steps,
          },
        ]);
        setPhase("done");
        if (hasChanges) {
          toast.success(
            data.mode === "selection"
              ? "Selection rewritten live."
              : "Dox AI finished editing.",
          );
        }
        onApplied();
      } catch (error) {
        if (stepTimer) clearInterval(stepTimer);
        const message =
          error instanceof Error
            ? error.message
            : "Dox AI hit a snag. Please try again.";
        setMessages((current) => [
          ...current,
          { id: nextId(), role: "error", text: message },
        ]);
        toast.error(message);
        setPhase("idle");
      } finally {
        setRunning(false);
        onRunningChange(false);
        setTimeout(() => {
          setPhase("idle");
          setLiveSteps([]);
        }, 1400);
        textareaRef.current?.focus();
      }
    },
    [docId, editor, onApplied, onRunningChange, running, title],
  );

  function handleRevert() {
    if (!editor || !applied) return;
    try {
      editor.commands.setContent(JSON.parse(applied.snapshot), false);
      setApplied(null);
      setMessages((current) => [
        ...current,
        {
          id: nextId(),
          role: "assistant",
          text: "Reverted to the version before my last edit. Nothing was lost.",
        },
      ]);
      onApplied();
      toast.success("AI edit reverted.");
    } catch {
      toast.error("Could not revert that edit.");
    }
  }

  const suggestionSet = selectionText
    ? SUGGESTIONS
    : [
        ...SUGGESTIONS,
        {
          label: "Turn into bullets",
          instruction: "Turn the main paragraphs into a clean bullet list.",
          icon: Scissors,
        },
        {
          label: "Add intro",
          instruction: "Add a short, useful introduction at the top.",
          icon: GeminiMark,
        },
      ];

  return (
    <aside className="flex h-full w-full flex-col border-l border-line bg-surface">
      <header className="flex h-14 shrink-0 items-center gap-2.5 border-b border-line px-4">
        <span className="flex size-8 items-center justify-center rounded-xl bg-ink text-paper">
          <GeminiMark className="size-4" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-[12.5px] font-semibold text-ink">Dox AI</p>
            <span className="rounded-full bg-sage-soft px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-sage">
              co-writer
            </span>
          </div>
          <p className="truncate text-[9.5px] text-muted">
            {engine?.label ?? "Checking engine…"}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-0.5">
          <Link
            href="/app/settings"
            aria-label="AI settings"
            title="AI settings"
            className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-ink/5 hover:text-ink"
          >
            <Settings className="size-4" />
          </Link>
          <button
            type="button"
            onClick={onOpenHistory}
            aria-label="Version history"
            title="Version history"
            className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-ink/5 hover:text-ink"
          >
            <History className="size-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI panel"
            title="Close AI panel"
            className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-ink/5 hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>
      </header>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-3.5 py-4">
        <div className="space-y-3">
          {engine && engine.engine === null && (
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.07] px-3 py-2.5 text-[11px] leading-relaxed text-amber-800 dark:text-amber-200">
              Dox AI needs a connected provider.{" "}
              <Link
                href="/app/settings"
                className="font-medium underline underline-offset-2 hover:text-amber-950 dark:hover:text-amber-100"
              >
                Add an API key in Settings
              </Link>
              .
            </div>
          )}
          {messages.map((message) => (
            <div key={message.id}>
              {message.role === "user" ? (
                <div className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-md bg-ink px-3.5 py-2.5 text-[12px] leading-relaxed text-paper">
                  {message.text}
                </div>
              ) : message.role === "error" ? (
                <div className="rounded-xl border border-red-500/25 bg-red-500/[0.06] px-3 py-2.5 text-[11.5px] leading-relaxed text-red-700 dark:text-red-300">
                  {message.text}
                </div>
              ) : (
                <div className="flex gap-2.5">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                    <GeminiMark className="size-3" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] leading-relaxed text-ink-soft">
                      {message.text}
                    </p>
                    {message.steps && message.steps.length > 0 && (
                      <div className="mt-2 space-y-1 rounded-lg border border-line bg-surface-2/70 px-2.5 py-2">
                        {message.steps.map((step) => (
                          <div
                            key={step}
                            className="flex items-center gap-1.5 text-[10px] text-muted"
                          >
                            <Check className="size-3 text-sage" /> {step}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}

          <AnimatePresence>
            {(running || phase === "done") && liveSteps.length > 0 && (
              <motion.div
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-xl border border-accent/20 bg-accent/[0.035] p-3"
              >
                <div className="mb-2 flex items-center gap-2">
                  <span
                    className={cn(
                      "flex size-5 items-center justify-center rounded-full",
                      phase === "done"
                        ? "bg-sage text-white"
                        : "bg-accent text-white",
                    )}
                  >
                    {phase === "done" ? (
                      <Check className="size-3" />
                    ) : (
                      <Loader2 className="size-3 animate-spin" />
                    )}
                  </span>
                  <span className="text-[11px] font-medium text-ink">
                    {phase === "done" ? "Edit complete" : "Dox is editing this page"}
                  </span>
                  {phase !== "done" && (
                    <span className="ml-auto flex gap-0.5">
                      <span className="size-1 animate-bounce rounded-full bg-accent [animation-delay:-0.2s]" />
                      <span className="size-1 animate-bounce rounded-full bg-accent [animation-delay:-0.1s]" />
                      <span className="size-1 animate-bounce rounded-full bg-accent" />
                    </span>
                  )}
                </div>
                <div className="space-y-1.5">
                  {liveSteps.map((step, index) => {
                    const complete = phase === "done" || index < completedSteps;
                    const active = !complete && index === completedSteps;
                    return (
                      <div
                        key={step}
                        className={cn(
                          "flex items-center gap-1.5 text-[10.5px] transition-colors",
                          complete
                            ? "text-ink-soft"
                            : active
                              ? "text-ink"
                              : "text-muted/70",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-3.5 items-center justify-center rounded-full border",
                            complete
                              ? "border-sage bg-sage text-white"
                              : active
                                ? "border-accent text-accent"
                                : "border-line",
                          )}
                        >
                          {complete ? (
                            <Check className="size-2" />
                          ) : active ? (
                            <span className="size-1 animate-pulse rounded-full bg-accent" />
                          ) : (
                            <span className="size-1 rounded-full bg-muted" />
                          )}
                        </span>
                        {step}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-ink/[0.07]">
                  <motion.div
                    className="h-full rounded-full bg-accent"
                    initial={{ width: "4%" }}
                    animate={{
                      width:
                        phase === "done"
                          ? "100%"
                          : `${Math.max(8, (completedSteps / Math.max(liveSteps.length, 1)) * 100)}%`,
                    }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {applied && !running && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface-2 px-2.5 py-2">
              <span className="flex min-w-0 items-center gap-1.5 text-[10px] text-muted">
                <Check className="size-3 shrink-0 text-sage" />
                <span className="truncate">Snapshot saved · reversible</span>
              </span>
              <button
                type="button"
                onClick={handleRevert}
                className="flex shrink-0 items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 text-[10px] font-medium text-ink-soft transition-colors hover:border-ink/20 hover:text-ink"
              >
                <Undo2 className="size-3" /> Revert
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-line p-3">
        <div className="mb-2 flex items-center justify-between gap-2 text-[9.5px]">
          <span className="truncate rounded-full border border-line bg-surface-2 px-2 py-1 text-muted">
            {selectionText ? (
              <span className="flex items-center gap-1">
                <span className="size-1.5 shrink-0 rounded-full bg-accent" />
                Selection: “{selectionText.slice(0, 42)}
                {selectionText.length > 42 ? "…" : ""}”
              </span>
            ) : (
              "Whole document"
            )}
          </span>
          {selectionText && editor && (
            <button
              type="button"
              onClick={() => {
                const to = editor.state.selection.to;
                editor.commands.setTextSelection(to);
                setSelectionText("");
              }}
              className="shrink-0 text-[9px] text-accent hover:underline"
            >
              Use whole doc
            </button>
          )}
        </div>

        <div className="mb-2 grid grid-cols-2 gap-1">
          {suggestionSet.slice(0, 6).map((suggestion) => (
            <button
              key={suggestion.label}
              type="button"
              disabled={running || !editor}
              onClick={() => runInstruction(suggestion.instruction)}
              className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2 py-1.5 text-left text-[10px] text-ink-soft transition-colors hover:border-accent/30 hover:bg-accent/[0.04] hover:text-ink disabled:opacity-50"
            >
              <suggestion.icon className="size-3 shrink-0 text-accent" />
              <span className="truncate">{suggestion.label}</span>
            </button>
          ))}
        </div>

        <div className="relative">
          <textarea
            ref={textareaRef}
            value={input}
            disabled={running}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void runInstruction(input);
              }
            }}
            rows={2}
            placeholder={
              running
                ? "Dox is editing…"
                : selectionText
                  ? "Tell Dox how to rewrite the selection…"
                  : "Ask Dox to edit this page…"
            }
            className="w-full resize-none rounded-xl border border-line bg-surface-2 px-3 py-2.5 pr-10 text-[12px] leading-relaxed text-ink placeholder:text-muted focus-visible:border-ink/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/15 disabled:opacity-70"
          />
          <button
            type="button"
            disabled={running || !input.trim() || !editor}
            onClick={() => runInstruction(input)}
            aria-label="Send instruction"
            className="absolute bottom-2 right-2 flex size-7 items-center justify-center rounded-lg bg-ink text-paper transition-opacity hover:opacity-90 disabled:opacity-30"
          >
            {running ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <ArrowUp className="size-3.5" />
            )}
          </button>
        </div>
        <p className="mt-1.5 flex items-center gap-1 text-[9px] text-muted">
          <GeminiMark className="size-2.5" /> Enter to send · AI edits save
          automatically
        </p>
      </div>
    </aside>
  );
}
