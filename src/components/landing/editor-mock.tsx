"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlignLeft,
  Bold,
  Check,
  Cloud,
  Italic,
  List,
  Undo2,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { GeminiMark } from "@/components/ui/gemini-mark";
import { cn } from "@/lib/utils";

const SENTENCE =
  "Clarity is a courtesy. Every unnecessary clause asks the reader to do work the writer could have done first.";

function useTypewriter(text: string, startDelay = 1400, speed = 34) {
  const [value, setValue] = useState("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setValue(text);
      return;
    }

    let index = 0;
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      index += 1;
      setValue(text.slice(0, index));
      if (index < text.length) {
        timers.current.push(setTimeout(tick, speed));
      } else {
        timers.current.push(
          setTimeout(() => {
            index = 0;
            setValue("");
            tick();
          }, 5200),
        );
      }
    };

    timers.current.push(setTimeout(tick, startDelay));
    return () => {
      cancelled = true;
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [text, startDelay, speed]);

  return value;
}

const STEPS = [
  "Reading the document",
  "Tightening the second paragraph",
  "Keeping your voice intact",
];

export function EditorMock({ className }: { className?: string }) {
  const typed = useTypewriter(SENTENCE);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStep((current) => (current + 1) % (STEPS.length + 1));
    }, 1900);
    return () => clearInterval(interval);
  }, []);

  const editing = step < STEPS.length;

  return (
    <div className={cn("relative", className)}>
      <div className="pointer-events-none absolute -inset-8 -z-10 rounded-[3rem] bg-gradient-to-br from-accent/20 via-gold/10 to-sage/20 blur-2xl" />

      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_50px_120px_-50px_rgba(30,25,15,0.55)]">
        {/* window chrome */}
        <div className="flex items-center gap-2 border-b border-line bg-surface-2/80 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-[#F26B5E]" />
          <span className="size-2.5 rounded-full bg-[#F2C14E]" />
          <span className="size-2.5 rounded-full bg-[#67C28B]" />
          <div className="mx-auto flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-1 text-[10px] text-muted">
            <span className="size-1.5 rounded-full bg-sage" />
            Quarterly research notes
          </div>
          <div className="flex -space-x-1.5">
            <span className="size-5 rounded-full bg-accent ring-2 ring-surface" />
            <span className="size-5 rounded-full bg-sage ring-2 ring-surface" />
            <span className="flex size-5 items-center justify-center rounded-full bg-ink text-[8px] text-paper ring-2 ring-surface">
              AI
            </span>
          </div>
        </div>

        <div className="flex">
          {/* page */}
          <div className="min-w-0 flex-1 px-5 py-5 sm:px-7 sm:py-7">
            <div className="mb-5 flex items-center gap-1.5 text-muted">
              {[Bold, Italic, AlignLeft, List].map((Icon, index) => (
                <span
                  key={index}
                  className="flex size-6 items-center justify-center rounded-md border border-line/70 bg-surface-2"
                >
                  <Icon className="size-3" />
                </span>
              ))}
              <span className="ml-1 h-6 w-px bg-line" />
              <span className="rounded-md border border-line/70 bg-surface-2 px-2 py-1 text-[9px] font-medium text-ink-soft">
                Lora
              </span>
              <span className="rounded-md border border-line/70 bg-surface-2 px-2 py-1 text-[9px] font-medium text-ink-soft">
                17
              </span>
              <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-1 text-[9px] font-semibold text-accent">
                <GeminiMark className="size-2.5" /> AI
              </span>
            </div>

            <p className="mb-2 font-sans text-[9px] uppercase tracking-[0.18em] text-muted">
              Research · Q3 synthesis
            </p>
            <h3 className="mb-4 font-serif text-[22px] leading-tight tracking-tight text-ink">
              The quiet power of clear writing
            </h3>

            <p className="font-serif text-[12.5px] leading-[1.75] text-ink-soft">
              {typed}
              <span className="ml-0.5 inline-block h-3.5 w-[1.5px] translate-y-0.5 animate-caret bg-accent" />
            </p>

            <div className="mt-4 rounded-lg border border-line/80 bg-surface-2/70 p-3">
              <p className="font-serif text-[11.5px] leading-relaxed text-ink-soft">
                Good writing is usually a practice of slowing down at the exact moment
                everyone else speeds up.{" "}
                <span className="rounded bg-[#FDE9A9] px-0.5 text-[#2a2415]">
                  A useful tool protects that pause.
                </span>
              </p>
            </div>

            <div className="mt-4 space-y-2">
              <div className="h-2 w-[88%] rounded-full bg-ink/[0.075]" />
              <div className="h-2 w-[72%] rounded-full bg-ink/[0.075]" />
              <div className="h-2 w-[80%] rounded-full bg-ink/[0.05]" />
            </div>
          </div>

          {/* AI panel */}
          <div className="hidden w-[42%] shrink-0 border-l border-line bg-surface-2/60 p-3.5 sm:block">
            <div className="mb-3 flex items-center gap-1.5">
              <span className="flex size-5 items-center justify-center rounded-md bg-ink text-paper">
                <GeminiMark className="size-2.5" />
              </span>
              <span className="font-sans text-[10px] font-semibold text-ink">Dox AI</span>
              <span className="ml-auto flex items-center gap-1 rounded-full bg-sage-soft px-1.5 py-0.5 text-[8px] font-semibold text-sage">
                <span className="size-1 rounded-full bg-sage" /> live
              </span>
            </div>

            <div className="mb-2.5 ml-auto w-fit max-w-[92%] rounded-xl rounded-br-sm bg-ink px-2.5 py-1.5 text-[9.5px] leading-relaxed text-paper">
              Make the second paragraph professional and shorter.
            </div>

            <div className="space-y-1.5">
              {STEPS.map((label, index) => {
                const done = index < step || step === STEPS.length;
                const active = index === step && editing;
                return (
                  <div
                    key={label}
                    className="flex items-center gap-1.5 text-[9px] text-ink-soft"
                  >
                    <span
                      className={cn(
                        "flex size-3.5 items-center justify-center rounded-full border",
                        done
                          ? "border-sage bg-sage text-white"
                          : active
                            ? "border-accent text-accent"
                            : "border-line text-muted",
                      )}
                    >
                      {done ? (
                        <Check className="size-2" />
                      ) : active ? (
                        <span className="size-1.5 animate-pulse rounded-full bg-accent" />
                      ) : (
                        <span className="size-1 rounded-full bg-muted" />
                      )}
                    </span>
                    {label}
                  </div>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {!editing && step === STEPS.length ? (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-3 rounded-lg border border-sage/30 bg-sage-soft/70 p-2.5"
                >
                  <div className="mb-1 flex items-center gap-1 text-[8px] font-semibold uppercase tracking-wider text-sage">
                    <GeminiMark className="size-2.5" /> 4 edits applied
                  </div>
                  <p className="font-serif text-[9.5px] leading-relaxed text-ink-soft">
                    Clear writing is a courtesy. Every extra clause asks the reader to
                    work harder than the writer did.
                  </p>
                  <div className="mt-1.5 flex items-center gap-1 text-[8px] text-muted">
                    <Undo2 className="size-2.5" /> Revert this edit
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2 py-1.5 text-[9px] text-muted">
              <GeminiMark className="size-3 text-accent" />
              Ask Dox to edit…
              <span className="ml-auto flex size-4 items-center justify-center rounded bg-ink text-paper">
                ↑
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-line px-4 py-1.5 font-sans text-[8.5px] text-muted">
          <span className="flex items-center gap-1">
            <Cloud className="size-2.5" /> Saved just now
          </span>
          <span>642 words · 3 min read</span>
          <span>100%</span>
        </div>
      </div>

      {/* floating chips */}
      <div className="absolute -left-4 -top-5 hidden animate-float items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[10px] font-medium text-ink-soft shadow-lift md:flex">
        <span className="size-1.5 animate-pulse rounded-full bg-sage" />
        AI editing · live
      </div>
      <div className="absolute -bottom-5 -right-3 hidden animate-float-slow items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[10px] font-medium text-ink-soft shadow-lift md:flex">
        <Check className="size-3 text-sage" /> One click to revert
      </div>
      <div className="absolute -left-7 bottom-16 hidden rotate-[-4deg] animate-float-slow rounded-xl border border-line bg-surface px-3 py-2 shadow-lift lg:block">
        <p className="font-display text-[15px] leading-none text-ink">Lora</p>
        <p className="mt-0.5 text-[8px] uppercase tracking-wider text-muted">Editorial serif</p>
      </div>
    </div>
  );
}
