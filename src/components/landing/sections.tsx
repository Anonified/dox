"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Command,
  FileDown,
  Heart,
  History,
  Layers,
  LayoutTemplate,
  ListChecks,
  MessageCircle,
  Repeat2,
  Table2,
  TextCursorInput,
  Type,
  Undo2,

  Zap,
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { GeminiMark } from "@/components/ui/gemini-mark";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

/* ------------------------------------------------------------------ */
/*  Features                                                           */
/* ------------------------------------------------------------------ */

const FEATURES = [
  {
    icon: TextCursorInput,
    title: "Edits you can watch",
    body: "Dox AI rewrites directly on the page, block by block, with a visible cursor. One click reverts the whole edit.",
    tone: "accent",
  },
  {
    icon: Type,
    title: "Fonts with a point of view",
    body: "Seven curated families plus the classics. Sizes, colors, highlights, alignment — all the typography tools you actually use.",
    tone: "sage",
  },
  {
    icon: Table2,
    title: "Real structure, not fake text",
    body: "Headings, tables, checklists, quotes, code blocks, images, and links. Documents that hold up after the export.",
    tone: "gold",
  },
  {
    icon: FileDown,
    title: "Word files welcome",
    body: "Import an existing .docx, edit it in Dox, and export a clean .docx again. Your files stay yours.",
    tone: "accent",
  },
  {
    icon: History,
    title: "History you can trust",
    body: "Quiet autosave, plus a snapshot before every AI edit. Restore any moment from the last 30 versions.",
    tone: "sage",
  },
  {
    icon: Command,
    title: "A command line for writing",
    body: "Press ⌘K to create, search, export, or summon the AI without moving your hands away from the keys.",
    tone: "gold",
  },
];

const TONES: Record<string, string> = {
  accent: "bg-accent-soft text-accent",
  sage: "bg-sage-soft text-sage",
  gold: "bg-gold/10 text-gold",
};

export function Features() {
  return (
    <section id="features" className="relative border-t border-line/70 py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="mb-12 max-w-2xl">
          <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
            <span className="h-px w-6 bg-accent" /> Why Dox
          </p>
          <h2 className="text-balance font-display text-4xl leading-[1.02] tracking-tight text-ink sm:text-5xl">
            Less interface. <span className="italic text-ink-soft">More thinking.</span>
          </h2>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">
            A word processor should feel like paper with superpowers — not a cockpit.
            Dox keeps the tools close and the noise far away.
          </p>
        </Reveal>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          <Reveal className="md:col-span-2 lg:col-span-2" delay={0.03}>
            <div className="group relative h-full overflow-hidden rounded-2xl border border-line bg-surface p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-ink/20 hover:shadow-lift sm:p-7">
              <div className="relative z-10 flex h-full flex-col gap-5 sm:flex-row sm:items-center">
                <div className="flex-1">
                  <span className="mb-4 inline-flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <GeminiMark className="size-5" />
                  </span>
                  <h3 className="font-serif text-2xl tracking-tight text-ink">
                    A co-writer in the margin
                  </h3>
                  <p className="mt-2 max-w-sm text-[13.5px] leading-relaxed text-muted">
                    Ask for a tighter paragraph, a friendlier tone, or a summary. Dox
                    plans the edit, applies it live, and leaves a snapshot behind.
                  </p>
                  <Link
                    href="#ai"
                    className="group/meet mt-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-accent transition-colors duration-300 hover:text-ink"
                  >
                    <span className="relative">
                      Meet Dox AI
                      <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-ink transition-[width] duration-300 ease-out group-hover/meet:w-full" />
                    </span>
                    <ArrowUpRight className="size-3.5 transition-transform duration-300 ease-out group-hover/meet:-translate-y-0.5 group-hover/meet:translate-x-0.5" />
                  </Link>
                </div>
                <div className="w-full shrink-0 rounded-xl border border-line bg-surface-2 p-3 sm:w-64">
                  <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold text-ink">
                    <GeminiMark className="size-3 text-accent" /> Dox AI
                    <span className="ml-auto rounded-full bg-sage-soft px-1.5 py-0.5 text-[8px] uppercase tracking-wider text-sage">
                      live
                    </span>
                  </div>
                  <div className="mb-2 ml-auto w-fit rounded-lg rounded-br-sm bg-ink px-2.5 py-1.5 text-[9.5px] text-paper">
                    Tighten this paragraph.
                  </div>
                  <div className="space-y-1.5 text-[9.5px] text-ink-soft">
                    <div className="flex items-center gap-1.5">
                      <Check className="size-3 text-sage" /> Read the document
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check className="size-3 text-sage" /> Tightened 3 sentences
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="size-1.5 animate-pulse rounded-full bg-accent" />
                      Polishing the tone
                    </div>
                  </div>
                  <div className="mt-2.5 rounded-md border border-sage/25 bg-sage-soft/60 px-2 py-1.5 text-[8.5px] text-sage">
                    Saved as version 12 · revert anytime
                  </div>
                </div>
              </div>
              <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-accent/[0.06] blur-2xl transition-opacity group-hover:opacity-100" />
            </div>
          </Reveal>

          {FEATURES.map((feature, index) => (
            <Reveal key={feature.title} delay={0.04 + index * 0.03}>
              <div className="group h-full rounded-2xl border border-line bg-surface p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-ink/20 hover:shadow-lift">
                <span
                  className={cn(
                    "mb-4 inline-flex size-9 items-center justify-center rounded-lg",
                    TONES[feature.tone],
                  )}
                >
                  <feature.icon className="size-[18px]" />
                </span>
                <h3 className="font-serif text-[19px] tracking-tight text-ink">
                  {feature.title}
                </h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                  {feature.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  AI band                                                            */
/* ------------------------------------------------------------------ */

const AI_STEPS = [
  "Reading the document structure",
  "Tightening four paragraphs",
  "Protecting your voice",
];

export function AiBand() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActive((value) => (value + 1) % 5);
    }, 1700);
    return () => clearInterval(timer);
  }, []);

  const done = active >= AI_STEPS.length;

  return (
    <section
      id="ai"
      className="relative overflow-hidden border-y border-[#2a2821] bg-[#171610] py-24 text-[#f4f0e6] sm:py-28"
    >
      <div className="pointer-events-none absolute -left-24 top-0 size-[30rem] rounded-full bg-[#ef5b2a]/15 blur-[110px]" />
      <div className="pointer-events-none absolute -right-24 bottom-0 size-[26rem] rounded-full bg-[#8fb8a1]/10 blur-[100px]" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, #f4f0e6 1px, transparent 0)",
          backgroundSize: "26px 26px",
          maskImage: "radial-gradient(ellipse at 50% 50%, black, transparent 75%)",
        }}
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[0.95fr_1.05fr]">
        <Reveal>
          <p className="mb-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#ff8f63]">
            <span className="h-px w-6 bg-[#ff8f63]" /> Dox AI
          </p>
          <h2 className="text-balance font-display text-4xl leading-[1.03] tracking-tight sm:text-6xl">
            It edits in the open.
            <br />
            <span className="italic text-[#f4f0e6]/65">
              Never behind your back.
            </span>
          </h2>
          <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-[#f4f0e6]/65">
            Most AI writing tools replace your page with a new one. Dox changes the
            sentence in front of you, shows its work, and waits for your approval.
          </p>

          <ul className="mt-8 space-y-4">
            {[
              {
                icon: Zap,
                title: "Live, visible edits",
                body: "Watch each block change with a highlighted cursor and a progress trail.",
              },
              {
                icon: Undo2,
                title: "One-click revert",
                body: "Every AI pass snapshots the document first, so a wrong turn costs nothing.",
              },
              {
                icon: Layers,
                title: "Selection-aware",
                body: "Select a sentence to rewrite just that. Select nothing to edit the whole document.",
              },
            ].map((item) => (
              <li key={item.title} className="flex gap-3.5">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#ff8f63]">
                  <item.icon className="size-4" />
                </span>
                <div>
                  <p className="text-[13.5px] font-medium text-[#f4f0e6]">{item.title}</p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#f4f0e6]/55">
                    {item.body}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <Button
            asChild
            variant="accent"
            size="lg"
            className="mt-9 bg-[var(--accent-cta)] text-white hover:bg-[var(--accent-cta-hover)]"
          >
            <Link href="/signup">
              Try Dox AI <ArrowRight className="size-4" />
            </Link>
          </Button>
          <p className="mt-3 text-[11px] text-[#f4f0e6]/40">
            Bring your own key from OpenAI, Gemini, Groq, or Claude in Settings.
          </p>
        </Reveal>

        <Reveal delay={0.12} className="relative">
          <div className="pointer-events-none absolute -inset-6 rounded-[2rem] bg-gradient-to-tr from-[#ef5b2a]/20 to-transparent blur-2xl" />
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035] p-1 shadow-[0_40px_100px_-40px_rgba(0,0,0,0.8)] backdrop-blur">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="flex items-center gap-2 text-[11px] font-medium text-[#f4f0e6]/80">
                <span className="flex size-6 items-center justify-center rounded-md bg-[#f4f0e6] text-[#171610]">
                  <GeminiMark className="size-3" />
                </span>
                Dox AI
              </span>
              <span className="flex items-center gap-1.5 rounded-full border border-white/10 px-2 py-1 text-[9px] uppercase tracking-[0.12em] text-[#f4f0e6]/50">
                <span className="size-1.5 animate-pulse rounded-full bg-[#8fd6a6]" />
                editing live
              </span>
            </div>

            <div className="space-y-4 p-4 sm:p-5">
              <div className="ml-auto w-fit max-w-[85%] rounded-xl rounded-br-sm bg-[#f4f0e6] px-3 py-2 text-[11.5px] text-[#171610]">
                Make the conclusion professional and shorter.
              </div>

              <div className="space-y-2">
                {AI_STEPS.map((step, index) => {
                  const complete = done || index < active;
                  const current = !done && index === active;
                  return (
                    <div
                      key={step}
                      className={cn(
                        "flex items-center gap-2 text-[11px] transition-opacity",
                        complete || current ? "text-[#f4f0e6]/80" : "text-[#f4f0e6]/30",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-4 items-center justify-center rounded-full border",
                          complete
                            ? "border-[#8fd6a6] bg-[#8fd6a6] text-[#171610]"
                            : current
                              ? "border-[#ff8f63] text-[#ff8f63]"
                              : "border-white/15 text-white/25",
                        )}
                      >
                        {complete ? (
                          <Check className="size-2.5" />
                        ) : current ? (
                          <span className="size-1.5 animate-pulse rounded-full bg-[#ff8f63]" />
                        ) : (
                          <span className="size-1 rounded-full bg-white/25" />
                        )}
                      </span>
                      {step}
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-white/10 bg-[#0f0e0b] p-3.5">
                <div className="mb-2 flex items-center gap-1.5 text-[9px] uppercase tracking-[0.14em] text-[#ff8f63]">
                  <GeminiMark className="size-3" /> Result
                </div>
                <p className="font-serif text-[12.5px] leading-relaxed text-[#f4f0e6]/55 line-through decoration-[#ef5b2a]/50">
                  In conclusion, it is important to note that the work ahead is to turn
                  these points into a short list of decisions.
                </p>
                <motion.p
                  key={active}
                  initial={{ opacity: 0.3 }}
                  animate={{ opacity: done ? 1 : 0.6 }}
                  className="mt-2 font-serif text-[13px] leading-relaxed text-[#f4f0e6]"
                >
                  The next step is simple:{" "}
                  <span className="rounded bg-[#ef5b2a]/20 px-1 text-[#ffb38f]">
                    decide, assign an owner, set a date.
                  </span>
                </motion.p>
              </div>

              <div className="flex items-center justify-between text-[9.5px] text-[#f4f0e6]/40">
                <span className="flex items-center gap-1.5">
                  <Check className="size-3 text-[#8fd6a6]" /> 4 edits · 1.2s · snapshot saved
                </span>
                <span className="flex items-center gap-1">
                  <Undo2 className="size-3" /> Revert
                </span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Fonts                                                              */
/* ------------------------------------------------------------------ */

const FONT_ROW = [
  { name: "Source Serif", css: "var(--font-source-serif)" },
  { name: "Lora", css: "var(--font-lora)" },
  { name: "Playfair Display", css: "var(--font-playfair)" },
  { name: "Georgia", css: "Georgia, serif" },
  { name: "Merriweather", css: "var(--font-merriweather)" },
  { name: "Instrument Serif", css: "var(--font-instrument)" },
  { name: "Times New Roman", css: "'Times New Roman', serif" },
  { name: "Inter", css: "var(--font-inter)" },
  { name: "JetBrains Mono", css: "var(--font-jetbrains)" },
];

function FontRow({ reverse = false }: { reverse?: boolean }) {
  const doubled = [...FONT_ROW, ...FONT_ROW];
  return (
    <div className="pause-on-hover flex overflow-hidden">
      <div
        className={cn(
          "flex min-w-max shrink-0 items-center gap-6 pr-6",
          reverse ? "animate-marquee-slow [animation-direction:reverse]" : "animate-marquee",
        )}
      >
        {doubled.map((font, index) => (
          <span
            key={`${font.name}-${index}`}
            className="whitespace-nowrap text-3xl tracking-tight text-ink/35 transition-colors hover:text-ink sm:text-4xl"
            style={{ fontFamily: font.css }}
          >
            {font.name}
          </span>
        ))}
      </div>
    </div>
  );
}

export function FontsSection() {
  return (
    <section id="fonts" className="overflow-hidden border-b border-line pb-10 pt-24 sm:pb-12 sm:pt-28">
      <div className="mx-auto mb-12 max-w-7xl px-5 sm:px-8">
        <Reveal>
          <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-sage">
            <span className="h-px w-6 bg-sage" /> Typography
          </p>
          <h2 className="max-w-2xl text-balance font-display text-4xl leading-[1.03] tracking-tight text-ink sm:text-5xl">
            The right font changes how an idea lands.
          </h2>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">
            Nine families out of the box, from editorial serifs to a clean mono for
            code. Mix them, size them, make the page sound like you.
          </p>
        </Reveal>
      </div>
      <div className="space-y-7 border-y border-line/70 py-10">
        <FontRow />
        <FontRow reverse />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Quotes                                                             */
/* ------------------------------------------------------------------ */

const QUOTES = [
  {
    quote:
      "I stopped fighting the toolbar. It feels closer to a page and a pen than anything I have used.",
    name: "Jacob Coxon",
    handle: "@hilbertspaess",
    avatar: "/avatars/jacob-coxon.jpg",
    profileUrl: "https://x.com/hilbertspaess",
  },
  {
    quote:
      "The AI shows me the sentence it wants to change and waits. That single decision made me trust it.",
    name: "Elliot Arledge",
    handle: "@elliotarledge",
    avatar: "/avatars/elliot-arledge.jpg",
    profileUrl: "https://x.com/elliotarledge",
  },
  {
    quote:
      "We imported three years of Word docs on day one. Everything held its shape. Nobody looked back.",
    name: "Aidan McLaughlin",
    handle: "@aidan_mclau",
    avatar: "/avatars/aidan-mclaughlin.jpg",
    profileUrl: "https://x.com/aidan_mclau",
  },
];

function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.657l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  );
}

export function Quotes() {
  return (
    <section className="pb-24 pt-10 sm:pb-28 sm:pt-12">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
              <span className="h-px w-6 bg-gold" /> From X
            </p>
            <h2 className="font-display text-4xl tracking-tight text-ink sm:text-5xl">
              Quietly loved.
            </h2>
          </div>
          <p className="max-w-xs text-[13px] leading-relaxed text-muted">
            What early users are saying about Dox on X.
          </p>
        </Reveal>

        <div className="grid gap-3 md:grid-cols-3">
          {QUOTES.map((item, index) => (
            <Reveal key={item.name} delay={index * 0.06}>
              <figure className="group flex h-full flex-col rounded-2xl border border-white/10 bg-[#0a0a0a] p-5 text-white shadow-[0_18px_45px_-25px_rgba(0,0,0,0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:shadow-[0_24px_55px_-24px_rgba(0,0,0,0.8)]">
                <figcaption className="flex items-start gap-3">
                  <Image
                    src={item.avatar}
                    alt={item.name}
                    width={80}
                    height={80}
                    className="size-10 shrink-0 rounded-full object-cover ring-1 ring-white/15"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-[13px] font-semibold leading-none text-white">
                        {item.name}
                      </span>
                    </span>
                    <span className="mt-1.5 block truncate text-[11px] leading-none text-white/45">
                      {item.handle}
                    </span>
                  </span>
                  <a
                    href={item.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${item.name} on X`}
                    className="flex size-7 shrink-0 items-center justify-center rounded-full text-white/45 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <XLogo className="size-3.5" />
                  </a>
                </figcaption>
                <blockquote className="mt-4 flex-1 text-[14.5px] leading-relaxed text-white/90">
                  {item.quote}
                </blockquote>
                <div className="mt-5 flex items-center gap-5 border-t border-white/10 pt-3 text-white/35">
                  <span className="inline-flex items-center gap-1.5 transition-colors group-hover:text-white/55">
                    <MessageCircle className="size-3.5" />
                    <span className="sr-only">Reply</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 transition-colors group-hover:text-white/55">
                    <Repeat2 className="size-3.5" />
                    <span className="sr-only">Repost</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 transition-colors group-hover:text-white/55">
                    <Heart className="size-3.5" />
                    <span className="sr-only">Like</span>
                  </span>
                  <a
                    href={item.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-auto inline-flex items-center gap-1 text-[10px] font-medium text-white/45 transition-colors hover:text-white"
                  >
                    View on X <ArrowUpRight className="size-3" />
                  </a>
                </div>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  CTA                                                                */
/* ------------------------------------------------------------------ */

export function CallToAction() {
  return (
    <section className="pb-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-[1.8rem] border border-line bg-surface px-6 py-14 text-center shadow-paper sm:px-12 sm:py-20">
            <div className="pointer-events-none absolute -left-20 -top-20 size-64 rounded-full bg-accent/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-16 size-72 rounded-full bg-sage/10 blur-3xl" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent" />

            <span className="relative mx-auto mb-6 flex size-12 items-center justify-center rounded-2xl bg-ink text-paper">
              <LayoutTemplate className="size-5" />
            </span>
            <h2 className="relative mx-auto max-w-2xl text-balance font-display text-4xl leading-[1.02] tracking-tight text-ink sm:text-6xl">
              Your next draft deserves a{" "}
              <span className="italic text-accent">better second reader.</span>
            </h2>
            <p className="relative mx-auto mt-5 max-w-lg text-[14.5px] leading-relaxed text-muted">
              Open a blank page, import a Word file, or start from a template. The AI
              is ready when you are — and quiet when you are not.
            </p>

            <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg" variant="accent">
                <Link href="/signup">
                  Create your workspace <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/login">Sign in</Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Footer                                                             */
/* ------------------------------------------------------------------ */

const FOOTER_LINKS = [
  {
    title: "Product",
    links: [
      { label: "Editor", href: "#editor" },
      { label: "Dox AI", href: "#ai" },
      { label: "Fonts", href: "#fonts" },
      { label: "Features", href: "#features" },
    ],
  },
  {
    title: "Workspace",
    links: [
      { label: "Sign in", href: "/login" },
      { label: "Create account", href: "/signup" },
      { label: "All documents", href: "/app" },
    ],
  },
  {
    title: "Details",
    links: [
      { label: "Private workspace", href: "#features" },
      { label: ".docx import", href: "#features" },
      { label: "Version history", href: "#features" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface/50">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div className="max-w-xs">
            <Logo href="/" />
            <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
              A calm word editor with an AI co-writer. Built with Next.js, TipTap,
              PostgreSQL, and Redis.
            </p>
            <div className="mt-4 flex items-center gap-2 text-[11px] text-muted">
              <span className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-sage" /> All systems calm
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {FOOTER_LINKS.map((group) => (
              <div key={group.title}>
                <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                  {group.title}
                </p>
                <ul className="space-y-2">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-[12.5px] text-ink-soft transition-colors hover:text-ink"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-line pt-6 sm:flex-row sm:items-center">
          <p className="text-[11px] text-muted">
            © {new Date().getFullYear()} Dox. Made for people who care about sentences.
          </p>
          <div className="flex items-center gap-3 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <ListChecks className="size-3.5" /> PostgreSQL + Redis
            </span>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </footer>
  );
}
