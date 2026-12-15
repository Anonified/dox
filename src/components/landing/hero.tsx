"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { GeminiMark } from "@/components/ui/gemini-mark";
import { Button } from "@/components/ui/button";
import { EditorMock } from "./editor-mock";

const proof = ["No credit card", "Private workspace", "Download in various formats"];

export function Hero() {
  return (
    <section id="editor" className="relative overflow-hidden pb-20 pt-28 sm:pb-28 sm:pt-36">
      <div className="animate-aurora-slow pointer-events-none absolute -left-40 top-10 size-[34rem] rounded-full bg-accent/[0.10] blur-[100px]" />
      <div className="animate-aurora pointer-events-none absolute -right-32 top-32 size-[30rem] rounded-full bg-sage/[0.13] blur-[110px]" />
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(to right, color-mix(in srgb, var(--ink) 6%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--ink) 6%, transparent) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage: "radial-gradient(ellipse at 50% 0%, black, transparent 72%)",
        }}
      />

      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10">
        <div className="max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 py-1 pl-1.5 pr-3 text-[11px] font-medium text-ink-soft shadow-[0_1px_2px_rgba(0,0,0,0.03)] backdrop-blur"
          >
            <span className="flex items-center gap-1.5 rounded-full bg-accent-soft px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
              <GeminiMark className="size-3" /> New
            </span>
            Dox AI now edits your document live
            <ArrowRight className="size-3 text-muted" />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="text-balance font-display text-[3.35rem] leading-[0.98] tracking-[-0.02em] text-ink sm:text-7xl lg:text-[5.2rem]"
          >
            A calmer place
            <br className="hidden sm:block" /> to write.{" "}
            <span className="relative mr-2 inline-block italic">
              <span className="absolute -inset-x-5 bottom-0 -z-10 h-[0.9em] rounded-full bg-[radial-gradient(ellipse_at_50%_100%,rgba(233,211,169,0.65),transparent_72%)] blur-[6px] dark:bg-[radial-gradient(ellipse_at_50%_100%,rgba(214,181,124,0.18),transparent_72%)]" />
              <span className="relative z-10">A sharper</span>
              <span className="absolute inset-x-0 bottom-1 -z-0 h-[0.32em] -rotate-[0.8deg] rounded-full bg-accent/25 dark:bg-[linear-gradient(90deg,rgba(211,175,113,0.38),rgba(211,175,113,0.2)_55%,transparent)]" />
            </span>{" "}
            way to edit.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 max-w-xl text-[16.5px] leading-relaxed text-ink-soft sm:text-lg"
          >
            Dox is a fast, beautiful word editor with an AI co-writer that edits in
            real time — visibly, reversibly, and only when you ask. Everything you
            expect from Word, minus the noise.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Button asChild size="lg" variant="accent" className="group">
              <Link href="/signup">
                Start writing free
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="bg-surface/60">
              <Link href="/login">Sign in</Link>
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.34 }}
            className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted"
          >
            {proof.map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-sage" /> {item}
              </span>
            ))}
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto w-full max-w-xl lg:max-w-none"
        >
          <EditorMock />
        </motion.div>
      </div>
    </section>
  );
}
