import Link from "next/link";
import { ArrowLeft, Check, Type } from "lucide-react";
import { GeminiMark } from "@/components/ui/gemini-mark";
import { DoxMark } from "@/components/ui/logo";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.04fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[#171610] p-10 text-[#f4f0e6] lg:flex lg:flex-col xl:p-14">
        <div className="animate-aurora pointer-events-none absolute -right-32 top-10 size-[28rem] rounded-full bg-[#ef5b2a]/20 blur-[110px]" />
        <div className="animate-aurora-slow pointer-events-none absolute -bottom-32 -left-24 size-[26rem] rounded-full bg-[#8fb8a1]/15 blur-[100px]" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.13]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, #f4f0e6 1px, transparent 0)",
            backgroundSize: "26px 26px",
            maskImage: "radial-gradient(ellipse at 30% 20%, black, transparent 72%)",
          }}
        />

        <div className="relative flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <DoxMark className="bg-[#f4f0e6] text-[#171610]" />
            <span className="font-display text-[26px] leading-none tracking-tight">
              Dox<span className="text-[#ef5b2a]">.</span>
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-[#f4f0e6]/60 transition-colors hover:border-white/25 hover:text-[#f4f0e6]"
          >
            <ArrowLeft className="size-3" /> Back to site
          </Link>
        </div>

        <div className="relative my-auto max-w-lg py-16">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#ff9a70]">
            <GeminiMark className="size-3" /> The calmer word processor
          </p>
          <h2 className="font-display text-[3.4rem] leading-[0.98] tracking-tight xl:text-[4rem]">
            Good writing tools{" "}
            <span className="italic text-[#f4f0e6]/60">disappear.</span>
          </h2>
          <p className="mt-6 max-w-md text-[14.5px] leading-relaxed text-[#f4f0e6]/60">
            What stays is the thought, the sentence, and the quiet confidence that
            someone sharp has your back. Dox is built to feel that way.
          </p>

          <div className="mt-10 space-y-4">
            {[
              { icon: Type, text: "A focused editor with real typography and .docx files." },
              { icon: GeminiMark, text: "An AI co-writer that edits live — and reverts in one click." },
              { icon: Check, text: "Your documents stay private in your own workspace. Yours, quietly." },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#ff9a70]">
                  <item.icon className="size-4" />
                </span>
                <span className="text-[12.5px] text-[#f4f0e6]/70">{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative rounded-2xl border border-white/10 bg-white/[0.035] p-5 backdrop-blur">
          <div className="mb-3 flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#f4f0e6]/35">
            <span>Quarterly research notes</span>
            <span className="flex items-center gap-1.5 text-[#8fd6a6]">
              <span className="size-1.5 rounded-full bg-[#8fd6a6]" /> live
            </span>
          </div>
          <p className="font-serif text-[15px] leading-relaxed text-[#f4f0e6]/75">
            “Good writing is usually a practice of slowing down at the exact moment
            everyone else speeds up.”
          </p>
          <div className="mt-3 flex items-center gap-2 text-[10px] text-[#f4f0e6]/35">
            <span className="flex size-5 items-center justify-center rounded-full bg-[#ef5b2a] text-[8px] font-semibold text-white">
              AM
            </span>
            Dox AI tightened this paragraph · snapshot saved
          </div>
        </div>
      </aside>

      <div className="relative flex min-h-screen flex-col bg-paper">
        <div className="flex items-center justify-between p-5 lg:hidden">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <DoxMark />
            <span className="font-display text-2xl leading-none tracking-tight text-ink">
              Dox<span className="text-accent">.</span>
            </span>
          </Link>
          <Link href="/" className="text-[12px] text-muted hover:text-ink">
            Back to site
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[390px]">{children}</div>
        </div>
        <p className="pb-6 text-center text-[10.5px] text-muted">
          © {new Date().getFullYear()} Dox · Made for focused writing
        </p>
      </div>
    </div>
  );
}
