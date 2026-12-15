"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { EditorContent, useEditor } from "@tiptap/react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  FilePlus2,
  History,
  Loader2,
  LogOut,
  Moon,
  MoreHorizontal,
  Printer,
  Save,
  SeparatorHorizontal,
  Settings,
  Star,
  Sun,
  Table2,

  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Document as DoxDocument, PublicUser } from "@/lib/db";
import { createEditorExtensions } from "@/lib/editor/extensions";
import {
  DEFAULT_PAGE_SETUP,
  PAGE_GAP,
  PAGE_HEIGHT,
  loadPageSetup,
  marginInInches,
  pageSetupToSearchParams,
  savePageSetup,
  type PageSetup,
} from "@/lib/editor/page-setup";
import { applyDocumentOps } from "@/lib/editor/apply-ai";
import { readingTime } from "@/lib/utils";
import { Avatar } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GeminiMark } from "@/components/ui/gemini-mark";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EditorToolbar } from "./toolbar";
import { PageSetupMenu } from "./page-setup-menu";
import { LinkHoverCard } from "./link-hover-card";
import { AiPanel } from "./ai-panel";
import { HistoryDialog } from "./history-dialog";
import { CommandPalette, type PaletteAction } from "./command-palette";
import { cn } from "@/lib/utils";

function safeParseContent(content: string) {
  try {
    const parsed = JSON.parse(content);
    if (parsed && parsed.type === "doc") return parsed;
  } catch {
    // fall through
  }
  return { type: "doc", content: [{ type: "paragraph" }] };
}

export function EditorWorkspace({
  doc,
  user,
}: {
  doc: DoxDocument;
  user: PublicUser;
}) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const initialContent = useMemo(() => safeParseContent(doc.content), [doc.content]);

  const [title, setTitle] = useState(doc.title);
  const [starred, setStarred] = useState(doc.starred);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">("saved");
  const [words, setWords] = useState(doc.wordCount);
  const [chars, setChars] = useState(doc.plainText.length);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiRunning, setAiRunning] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pageSetup, setPageSetup] = useState<PageSetup>(DEFAULT_PAGE_SETUP);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageStride, setPageStride] = useState(PAGE_HEIGHT + PAGE_GAP);
  const overlayOpenRef = useRef(false);
  overlayOpenRef.current = historyOpen || paletteOpen;

  const editorRef = useRef<ReturnType<typeof useEditor> | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pageStackRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef(doc.title);
  const lastTitleRef = useRef(doc.title);
  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastContentRef = useRef(JSON.stringify(initialContent));

  // Open the AI panel by default on roomy screens.
  useEffect(() => {
    if (window.matchMedia("(min-width: 1280px)").matches) setAiOpen(true);
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Let an open dialog, palette, popover, or menu handle Escape first.
      if (overlayOpenRef.current) return;
      if (document.querySelector('[role="dialog"], [data-radix-popper-content-wrapper]')) {
        return;
      }
      setAiOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function saveNow(notify = false) {
    const editor = editorRef.current;
    if (!editor) return false;
    const content = JSON.stringify(editor.getJSON());
    const nextTitle = titleRef.current.trim() || "Untitled document";
    if (content === lastContentRef.current && nextTitle === lastTitleRef.current) {
      setSaveStatus("saved");
      if (notify) toast.success("Everything is saved.");
      return true;
    }

    setSaveStatus("saving");
    try {
      const response = await fetch(`/api/docs/${doc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: nextTitle, content }),
      });
      if (!response.ok) throw new Error("save failed");
      lastContentRef.current = content;
      lastTitleRef.current = nextTitle;
      dirtyRef.current = false;
      setSaveStatus("saved");
      if (notify) toast.success("Saved.");
      return true;
    } catch {
      dirtyRef.current = true;
      setSaveStatus("error");
      if (notify) toast.error("Could not save. Check your connection.");
      return false;
    }
  }

  function scheduleSave() {
    dirtyRef.current = true;
    setSaveStatus("saving");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void saveNow();
    }, 800);
  }

  function updateCounts(editor: NonNullable<ReturnType<typeof useEditor>>) {
    setWords(editor.storage.characterCount.words());
    setChars(editor.storage.characterCount.characters());
  }

  const editor = useEditor({
    extensions: createEditorExtensions(
      "Start writing. Or select a line and ask Dox AI to shape it…",
    ),
    content: initialContent,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        spellcheck: "true",
        class: "focus:outline-none",
      },
    },
    onUpdate: ({ editor: instance }) => {
      updateCounts(instance);
      scheduleSave();
    },
  });

  useEffect(() => {
    editorRef.current = editor;
    if (editor) updateCounts(editor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  useEffect(() => {
    setPageSetup(loadPageSetup(doc.id));
  }, [doc.id]);

  function updatePageSetup(next: PageSetup) {
    setPageSetup(next);
    savePageSetup(doc.id, next);
  }

  function exportHref(format: "docx" | "pdf" | "json" | "html" | "txt") {
    const params = pageSetupToSearchParams(pageSetup);
    return `/api/docs/${doc.id}/export?format=${format}&${params.toString()}`;
  }

  // Keep the automatic pagination in sync with the current page setup.
  useEffect(() => {
    if (!editor) return;
    editor.commands.setPagination({ pageHeight: PAGE_HEIGHT, gap: PAGE_GAP });
    const settle = window.setTimeout(() => {
      editor.commands.refreshPagination();
    }, 60);
    return () => window.clearTimeout(settle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, pageSetup]);

  // The pagination plugin reports how many sheets the document needs.
  useEffect(() => {
    if (!editor) return;
    const root = editor.view.dom as HTMLElement;
    const read = () => {
      const total = Number(root.dataset.pageCount ?? "");
      const stride = Number(root.dataset.pageStride ?? "");
      if (Number.isFinite(total) && total > 0) setTotalPages(total);
      if (Number.isFinite(stride) && stride > 0) setPageStride(stride);
    };
    const onPages = () => read();
    root.addEventListener("dox-pages", onPages);
    read();
    return () => root.removeEventListener("dox-pages", onPages);
  }, [editor]);

  // Track which sheet is currently under the viewport.
  useEffect(() => {
    const scroll = scrollRef.current;
    const stack = pageStackRef.current;
    if (!scroll || !stack) return;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const stackRect = stack.getBoundingClientRect();
      const scrollRect = scroll.getBoundingClientRect();
      const scrolled = scrollRect.top - stackRect.top;
      const next = Math.floor(scrolled / pageStride) + 1;
      setCurrentPage(Math.min(totalPages, Math.max(1, next)));
    };

    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    };

    scroll.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      scroll.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pageStride, totalPages]);

  // Save when leaving the editor.
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (!dirtyRef.current) return;
      const instance = editorRef.current;
      if (!instance) return;
      const body = JSON.stringify({
        title: titleRef.current.trim() || "Untitled document",
        content: JSON.stringify(instance.getJSON()),
      });
      fetch(`/api/docs/${doc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => undefined);
    };
  }, [doc.id]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const meta = event.metaKey || event.ctrlKey;
      if (!meta) return;
      const key = event.key.toLowerCase();
      if (key === "k") {
        event.preventDefault();
        setPaletteOpen((value) => !value);
      } else if (key === "s") {
        event.preventDefault();
        void saveNow(true);
      } else if (key === "j") {
        event.preventDefault();
        setAiOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onTitleChange(value: string) {
    setTitle(value);
    titleRef.current = value;
    scheduleSave();
  }

  function handleAiApplied() {
    const instance = editorRef.current;
    if (instance) updateCounts(instance);
    scheduleSave();
  }

  async function toggleStar() {
    const next = !starred;
    setStarred(next);
    const response = await fetch(`/api/docs/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ starred: next }),
    });
    if (!response.ok) {
      setStarred(!next);
      toast.error("Could not update that document.");
    }
  }

  async function newDocument() {
    await saveNow();
    const response = await fetch("/api/docs", { method: "POST" });
    if (!response.ok) {
      toast.error("Could not create a document.");
      return;
    }
    const data = (await response.json()) as { document: DoxDocument };
    router.push(`/app/doc/${data.document.id}`);
  }

  async function duplicateDocument() {
    await saveNow();
    const response = await fetch("/api/docs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceId: doc.id }),
    });
    if (!response.ok) {
      toast.error("Could not duplicate this document.");
      return;
    }
    const data = (await response.json()) as { document: DoxDocument };
    savePageSetup(data.document.id, loadPageSetup(doc.id));
    toast.success("A copy is ready.");
    router.push(`/app/doc/${data.document.id}`);
  }

  async function logout() {
    await saveNow();
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const actions: PaletteAction[] = [
    {
      id: "save",
      label: "Save now",
      hint: "⌘S",
      icon: Save,
      run: () => void saveNow(true),
    },
    {
      id: "new",
      label: "New document",
      icon: FilePlus2,
      run: () => void newDocument(),
    },
    {
      id: "duplicate",
      label: "Duplicate this document",
      icon: Copy,
      keywords: "copy",
      run: () => void duplicateDocument(),
    },
    {
      id: "page-break",
      label: "Insert a new page",
      hint: "⌘↵",
      icon: SeparatorHorizontal,
      keywords: "page break",
      run: () => editor?.chain().focus().setPageBreak().run(),
    },
    {
      id: "ai",
      label: aiOpen ? "Hide Dox AI panel" : "Open Dox AI panel",
      hint: "⌘J",
      icon: GeminiMark,
      keywords: "assistant edit",
      run: () => setAiOpen((value) => !value),
    },
    {
      id: "history",
      label: "Open version history",
      icon: History,
      keywords: "restore snapshot",
      run: () => setHistoryOpen(true),
    },
    {
      id: "export",
      label: "Export as .docx",
      icon: Download,
      keywords: "word download",
      run: () => {
        window.location.href = `/api/docs/${doc.id}/export`;
      },
    },
    {
      id: "print",
      label: "Print or save as PDF",
      icon: Printer,
      keywords: "pdf",
      run: () => window.print(),
    },
    {
      id: "star",
      label: starred ? "Remove star" : "Star this document",
      icon: Star,
      run: () => void toggleStar(),
    },
    {
      id: "table",
      label: "Insert a 3 × 3 table",
      icon: Table2,
      run: () =>
        editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
    },
    {
      id: "docs",
      label: "Back to all documents",
      icon: ArrowLeft,
      run: () => router.push("/app"),
    },
    {
      id: "theme",
      label: "Toggle dark mode",
      icon: theme === "dark" ? Sun : Moon,
      run: () => setTheme(theme === "dark" ? "light" : "dark"),
    },
    {
      id: "settings",
      label: "AI settings",
      icon: Settings,
      run: () => router.push("/app/settings"),
    },
    {
      id: "logout",
      label: "Sign out",
      icon: LogOut,
      run: () => void logout(),
    },
  ];

  return (
    <div className="app-shell flex h-screen flex-col overflow-hidden bg-paper">
      <header className="no-print flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface/90 px-2.5 backdrop-blur sm:px-3">
        <Link
          href="/app"
          aria-label="Back to documents"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-ink/5 hover:text-ink"
        >
          <ArrowLeft className="size-4" />
        </Link>

        <div className="min-w-0 flex-1">
          <input
            value={title}
            onChange={(event) => onTitleChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            aria-label="Document title"
            placeholder="Untitled document"
            className="w-full max-w-[420px] truncate bg-transparent font-serif text-[17px] font-medium tracking-tight text-ink outline-none placeholder:text-muted"
          />
          <div className="mt-0.5 flex items-center gap-2 text-[9px] text-muted">
            <span className="flex items-center gap-1">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  saveStatus === "saving"
                    ? "animate-pulse bg-gold"
                    : saveStatus === "error"
                      ? "bg-red-500"
                      : "bg-sage",
                )}
              />
              {saveStatus === "saving"
                ? "Saving…"
                : saveStatus === "error"
                  ? "Save failed"
                  : "All changes saved"}
            </span>
            <span className="text-line">·</span>
            <span>{words.toLocaleString()} words</span>
            {aiRunning && (
              <>
                <span className="text-line">·</span>
                <span className="flex items-center gap-1 text-accent">
                  <GeminiMark className="size-2.5" /> AI editing
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={toggleStar}
            aria-label={starred ? "Remove star" : "Star document"}
            className={cn(
              "hidden size-8 items-center justify-center rounded-lg transition-colors sm:flex",
              starred
                ? "text-gold hover:bg-gold/10"
                : "text-muted hover:bg-ink/5 hover:text-ink",
            )}
          >
            <Star className={cn("size-4", starred && "fill-current")} />
          </button>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            aria-label="Version history"
            className="hidden size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-ink/5 hover:text-ink sm:flex"
          >
            <History className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => void newDocument()}
            aria-label="New document"
            title="New document"
            className="hidden size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-ink/5 hover:text-ink sm:flex"
          >
            <FilePlus2 className="size-4" />
          </button>
          <PageSetupMenu setup={pageSetup} onChange={updatePageSetup} />
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Command palette"
            className="hidden h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2 text-[10px] text-muted transition-colors hover:border-ink/20 hover:text-ink md:flex"
          >
            <span className="font-medium">⌘K</span>
          </button>
          <Button
            variant={aiOpen ? "accent" : "outline"}
            size="sm"
            aria-label={aiOpen ? "Close Dox AI" : "Open Dox AI"}
            className={cn("ml-1", !aiOpen && "bg-surface")}
            onClick={() => setAiOpen((value) => !value)}
          >
            <GeminiMark className="size-3.5" />
            <span className="hidden md:inline">Dox AI</span>
            {aiRunning && (
              <span className="size-1.5 animate-pulse rounded-full bg-white" />
            )}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Export and more"
                className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-ink/5 hover:text-ink"
              >
                <MoreHorizontal className="size-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => void newDocument()}>
                <FilePlus2 /> New document
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void duplicateDocument()}>
                <Copy /> Duplicate document
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => editor?.chain().focus().setPageBreak().run()}
              >
                <SeparatorHorizontal /> New page
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Download /> Export as
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem asChild>
                    <a href={exportHref("docx")}>
                      <span className="w-9 text-muted">.docx</span> Word document
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a
                      href={exportHref("pdf")}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="w-9 text-muted">.pdf</span> PDF
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href={exportHref("json")}>
                      <span className="w-9 text-muted">.json</span> JSON
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href={exportHref("html")}>
                      <span className="w-9 text-muted">.html</span> Web page
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href={exportHref("txt")}>
                      <span className="w-9 text-muted">.txt</span> Plain text
                    </a>
                  </DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuItem onSelect={() => window.print()}>
                <Printer /> Print / save as PDF
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setHistoryOpen(true)}>
                <History /> Version history
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={toggleStar}>
                <Star /> {starred ? "Remove star" : "Add star"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setPaletteOpen(true)}>
                <GeminiMark /> Command palette
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Account menu"
                className="ml-0.5 rounded-full transition-transform duration-200 hover:scale-105 active:scale-95"
              >
                <Avatar name={user.name} color={user.avatarColor} size="sm" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>
                <span className="block truncate normal-case tracking-normal text-[11px] text-ink">
                  {user.name}
                </span>
                <span className="block truncate text-[9.5px] tracking-normal normal-case first-letter:uppercase text-muted">
                  {user.email}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => router.push("/app")}>
                <ArrowLeft /> All documents
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => router.push("/app/settings")}>
                <Settings /> AI settings
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => setTheme(theme === "dark" ? "light" : "dark")}
              >
                {theme === "dark" ? <Sun /> : <Moon />} Toggle theme
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={logout} danger>
                <LogOut /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="no-print shrink-0">
        <EditorToolbar editor={editor} />
      </div>

      <div className="flex min-h-0 flex-1">
        <div ref={scrollRef} className="editor-scroll min-h-0 min-w-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-[900px] px-3 py-5 sm:px-8 sm:py-9">
              <div
                ref={pageStackRef}
                className="dox-page-stack relative"
                style={{
                  paddingTop: `min(${pageSetup.marginTop}px, 8vw)`,
                  paddingBottom: `min(${pageSetup.marginBottom}px, 8vw)`,
                  minHeight: `${Math.max(1, totalPages) * pageStride - PAGE_GAP}px`,
                }}
              >
                <div className="dox-page-sheets" aria-hidden="true">
                  {Array.from({ length: Math.max(1, totalPages) }).map((_, index) => (
                    <div
                      key={index}
                      className="dox-page-sheet"
                      style={{ top: index * pageStride, height: PAGE_HEIGHT }}
                    />
                  ))}
                </div>

                {pageSetup.showHeader && (
                  <div
                    className="dox-page-header absolute flex items-end"
                    style={{
                      top: 14,
                      left: `min(${pageSetup.marginLeft}px, 8vw)`,
                      right: `min(${pageSetup.marginRight}px, 8vw)`,
                    }}
                  >
                    <input
                      value={pageSetup.header}
                      onChange={(event) =>
                        updatePageSetup({ ...pageSetup, header: event.target.value })
                      }
                      placeholder="Document header"
                      aria-label="Document header"
                      className="w-full border-b border-line/60 bg-transparent pb-2 font-sans text-[9px] uppercase tracking-[0.18em] text-muted outline-none placeholder:text-muted/50"
                    />
                  </div>
                )}

                {!pageSetup.showHeader && (
                  <div
                    className="no-print pointer-events-none absolute top-2 flex items-center gap-1 font-sans text-[8px] uppercase tracking-[0.16em] text-muted/60"
                    style={{ right: `min(${pageSetup.marginRight}px, 8vw)` }}
                  >
                    <span className="size-1 rounded-full bg-sage" /> Live
                  </div>
                )}

                <div
                  style={{
                    paddingLeft: `min(${pageSetup.marginLeft}px, 8vw)`,
                    paddingRight: `min(${pageSetup.marginRight}px, 8vw)`,
                  }}
                >
                  <EditorContent editor={editor} className="dox-editor" />
                </div>

                {pageSetup.pageNumbers &&
                  Array.from({ length: Math.max(1, totalPages) }).map((_, index) => (
                    <span
                      key={`page-number-${index}`}
                      className="dox-page-number no-print pointer-events-none absolute font-sans text-[9px] tabular-nums text-muted"
                      style={{
                        top: index * pageStride + PAGE_HEIGHT - 26,
                        right: `min(${pageSetup.marginRight}px, 8vw)`,
                      }}
                    >
                      Page {index + 1} of {Math.max(1, totalPages)}
                    </span>
                  ))}

                {pageSetup.showFooter && (
                  <div
                    className="dox-page-footer absolute flex items-end gap-4"
                    style={{
                      bottom: 12,
                      left: `min(${pageSetup.marginLeft}px, 8vw)`,
                      right: `min(${pageSetup.marginRight}px, 8vw)`,
                    }}
                  >
                    <input
                      value={pageSetup.footer}
                      onChange={(event) =>
                        updatePageSetup({ ...pageSetup, footer: event.target.value })
                      }
                      placeholder="Document footer"
                      aria-label="Document footer"
                      className="w-full border-t border-line/60 bg-transparent pt-2 font-sans text-[9px] text-muted outline-none placeholder:text-muted/50"
                    />
                  </div>
                )}

                <LinkHoverCard rootRef={pageStackRef} />
              </div>

              <div className="no-print mx-auto mt-4 flex max-w-[840px] flex-wrap items-center justify-between gap-2 px-1 font-sans text-[9.5px] text-muted">
                <span className="flex items-center gap-1.5">
                  <GeminiMark className="size-3 text-accent" />
                  Select text, then ask Dox AI to edit just that.
                </span>
                <span className="flex items-center gap-3">
                  <span className="tabular-nums">
                    {words.toLocaleString()} words · {readingTime(words)}
                  </span>
                  <span className="hidden sm:inline">⌘K for commands</span>
                </span>
              </div>
            </div>
          </div>
          <aside
            aria-label={`Page ${currentPage} of ${totalPages}`}
            title={`Page ${currentPage} of ${totalPages}`}
            className="no-print hidden w-11 shrink-0 items-center justify-center sm:flex"
          >
            <span
              className="select-none whitespace-nowrap font-sans text-[9px] uppercase tracking-[0.18em] text-muted/90"
              style={{ writingMode: "vertical-rl" }}
            >
              Page {currentPage} of {totalPages}
            </span>
          </aside>

        <AnimatePresence>
          {aiOpen && (
            <>
              <motion.div
                key="ai-panel-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setAiOpen(false)}
                className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-sm lg:hidden"
              />
              <motion.div
                key="ai-panel"
                initial={{ x: 60, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 60, opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="fixed inset-y-0 right-0 z-50 h-full w-full max-w-[400px] shadow-2xl lg:static lg:z-20 lg:w-[384px] lg:max-w-none lg:shadow-none"
              >
                <AiPanel
                  editor={editor}
                  docId={doc.id}
                  title={title}
                  onClose={() => setAiOpen(false)}
                  onApplied={handleAiApplied}
                  onRunningChange={setAiRunning}
                  onOpenHistory={() => setHistoryOpen(true)}
                />
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      <footer className="no-print flex h-8 shrink-0 items-center gap-4 border-t border-line bg-surface/85 px-4 text-[10px] text-muted">
        <span className="tabular-nums">{words.toLocaleString()} words</span>
        <span className="hidden tabular-nums sm:inline">
          {chars.toLocaleString()} characters
        </span>
        <span className="hidden md:inline">{readingTime(words)}</span>
        <span className="ml-auto hidden items-center gap-1.5 sm:flex">
          {saveStatus === "saving" ? (
            <>
              <Loader2 className="size-3 animate-spin" /> Saving…
            </>
          ) : (
            <>
              <Check className="size-3 text-sage" /> Saved to workspace
            </>
          )}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className={cn(
              "size-1.5 rounded-full",
              aiRunning ? "animate-pulse bg-accent" : "bg-sage",
            )}
          />
          {aiRunning ? "Dox AI is editing" : "Dox AI ready"}
        </span>
      </footer>

      <style>{`@media print { @page { margin: ${marginInInches(pageSetup.marginTop)}in ${marginInInches(pageSetup.marginRight)}in ${marginInInches(pageSetup.marginBottom)}in ${marginInInches(pageSetup.marginLeft)}in; } }`}</style>

      <HistoryDialog
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        docId={doc.id}
        editor={editor}
        onRestored={handleAiApplied}
      />

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        actions={actions}
        placeholder="Ask Dox to save, export, open AI…"
      />
    </div>
  );
}
