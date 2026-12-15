"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock,
  Copy,
  Download,
  FilePlus2,
  FileText,
  FolderOpen,
  LayoutTemplate,
  LogOut,
  Menu,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Document as DoxDocument, PublicUser } from "@/lib/db";
import type { DocView } from "@/lib/docs";
import { TEMPLATES } from "@/lib/templates";
import { Avatar, Badge, Kbd } from "@/components/ui/badge";
import { GeminiMark } from "@/components/ui/gemini-mark";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Input } from "@/components/ui/input";
import { DoxMark, Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn, formatDate, relativeTime } from "@/lib/utils";

type Stats = {
  documents: number;
  words: number;
  aiEdits: number;
  starred: number;
  trash: number;
};

type SortMode = "updated" | "title" | "words";

const VIEW_TITLES: Record<DocView, { title: string; subtitle: string }> = {
  all: {
    title: "Your documents",
    subtitle: "Fresh pages, long drafts, and everything in between.",
  },
  starred: {
    title: "Starred pages",
    subtitle: "The documents you keep coming back to.",
  },
  trash: {
    title: "Trash",
    subtitle: "Deleted pages stay here until you remove them for good.",
  },
};

function viewHref(view: DocView) {
  return view === "all" ? "/app" : `/app?view=${view}`;
}

/* ------------------------------------------------------------------ */
/*  Sidebar                                                            */
/* ------------------------------------------------------------------ */

function SidebarContent({
  view,
  stats,
  user,
  onCreate,
  onTemplates,
  onNavigate,
  onLogout,
}: {
  view: DocView;
  stats: Stats;
  user: PublicUser;
  onCreate: () => void;
  onTemplates: () => void;
  onNavigate?: () => void;
  onLogout: () => void;
}) {
  const navItems: Array<{
    key: DocView;
    label: string;
    icon: typeof FileText;
    count: number;
  }> = [
    { key: "all", label: "All documents", icon: FileText, count: stats.documents },
    { key: "starred", label: "Starred", icon: Star, count: stats.starred },
    { key: "trash", label: "Trash", icon: Trash2, count: stats.trash },
  ];

  return (
    <>
      <div className="flex h-16 items-center justify-between px-5">
        <Logo href="/app" />
        {/* The mobile drawer places its close button here. */}
        <span className="hidden rounded-full border border-line bg-surface px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted lg:inline">
          beta
        </span>
      </div>

      <div className="px-3 pt-2">
        <Button
          variant="accent"
          size="md"
          className="w-full justify-between"
          onClick={onCreate}
        >
          <span className="flex items-center gap-2">
            <Plus className="size-4" /> New document
          </span>
          <span className="inline-flex items-center gap-1 rounded-[6px] bg-white/20 px-2 py-1 text-[10px] font-medium leading-none text-white/95">
            <span>⌘</span>
            <span>N</span>
          </span>
        </Button>
      </div>

      <nav className="mt-5 space-y-0.5 px-3">
        <p className="px-2 pb-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted">
          Workspace
        </p>
        {navItems.map((item) => {
          const active = view === item.key;
          return (
            <Link
              key={item.key}
              href={viewHref(item.key)}
              onClick={onNavigate}
              className={cn(
                "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] transition-colors",
                active
                  ? "bg-ink/[0.06] font-medium text-ink"
                  : "text-ink-soft hover:bg-ink/[0.035] hover:text-ink",
              )}
            >
              <item.icon
                className={cn(
                  "size-4",
                  active ? "text-accent" : "text-muted group-hover:text-ink-soft",
                )}
              />
              {item.label}
              <span
                className={cn(
                  "ml-auto rounded-full px-1.5 py-0.5 text-[9.5px] tabular-nums",
                  active ? "bg-surface text-ink-soft" : "text-muted",
                )}
              >
                {item.count}
              </span>
            </Link>
          );
        })}
        <Link
          href="/app/settings"
          onClick={onNavigate}
          className="group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] text-ink-soft transition-colors hover:bg-ink/[0.035] hover:text-ink"
        >
          <Settings className="size-4 text-muted group-hover:text-ink-soft" />
          Settings
        </Link>

        <p className="px-2 pb-2 pt-5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted">
          Create
        </p>
        <button
          type="button"
          onClick={onTemplates}
          className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] text-ink-soft transition-colors hover:bg-ink/[0.035] hover:text-ink"
        >
          <LayoutTemplate className="size-4 text-muted group-hover:text-ink-soft" />
          From a template
          <ArrowUpRight className="ml-auto size-3 text-muted" />
        </button>
      </nav>

      <div className="mt-auto space-y-3 p-3">
        <div className="rounded-xl border border-line bg-surface-2/70 p-3">
          <div className="flex items-center gap-2 text-[10.5px] font-medium text-ink-soft">
            <span className="size-1.5 rounded-full bg-sage" />
            Your workspace
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-ink/[0.07]">
            <div className="h-full w-[18%] rounded-full bg-sage" />
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-muted">
            {stats.documents} documents · saved to your workspace
          </p>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-line bg-surface p-2 pl-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <Avatar name={user.name} color={user.avatarColor} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-[11.5px] font-medium text-ink">{user.name}</p>
              <p className="truncate text-[9.5px] text-muted">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-0.5">
            <ThemeToggle className="size-7 border-0 bg-transparent" />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="flex size-7 items-center justify-center rounded-md text-muted hover:bg-ink/5 hover:text-ink"
                >
                  <MoreHorizontal className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="top">
                <DropdownMenuLabel className="normal-case first-letter:uppercase tracking-normal">
                  {user.role} account
                </DropdownMenuLabel>
                <DropdownMenuItem asChild>
                  <Link href="/app/settings" onClick={onNavigate}>
                    <Settings /> Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={onLogout} danger>
                  <LogOut /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Document card                                                      */
/* ------------------------------------------------------------------ */

function DocCard({
  doc,
  view,
  index = 0,
  onStar,
  onRename,
  onDuplicate,
  onTrash,
  onRestore,
  onDelete,
}: {
  doc: DoxDocument;
  view: DocView;
  index?: number;
  onStar: (doc: DoxDocument) => void;
  onRename: (doc: DoxDocument) => void;
  onDuplicate: (doc: DoxDocument) => void;
  onTrash: (doc: DoxDocument) => void;
  onRestore: (doc: DoxDocument) => void;
  onDelete: (doc: DoxDocument) => void;
}) {
  const preview = doc.plainText.trim();
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{
        duration: 0.35,
        delay: Math.min(index * 0.04, 0.24),
        ease: [0.22, 1, 0.36, 1],
      }}
      className="tweak-card group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-ink/20 hover:shadow-lift"
    >
      <Link
        href={`/app/doc/${doc.id}`}
        className="relative block h-[8.5rem] overflow-hidden border-b border-line bg-surface-2/70 px-4 py-3.5"
        aria-label={`Open ${doc.title}`}
      >
        <div className="mb-2 flex items-center gap-1.5 text-[8.5px] uppercase tracking-[0.14em] text-muted">
          <FileText className="size-2.5" /> Dox document
          {doc.aiEdits > 0 && (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-accent-soft px-1.5 py-0.5 text-[8px] font-semibold tracking-normal text-accent">
              <GeminiMark className="size-2" /> {doc.aiEdits}
            </span>
          )}
        </div>
        <p className="line-clamp-5 font-serif text-[11.5px] leading-[1.65] text-ink-soft/90">
          {preview || "A blank page, waiting for the first sentence."}
        </p>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-surface-2 to-transparent" />
      </Link>

      <div className="flex flex-1 items-center gap-2 p-3.5">
        <div className="min-w-0 flex-1">
          <Link href={`/app/doc/${doc.id}`} className="block">
            <h3 className="truncate font-serif text-[16px] leading-tight tracking-tight text-ink transition-colors group-hover:text-accent">
              {doc.title}
            </h3>
          </Link>
          <p className="mt-1 flex items-center gap-1.5 truncate text-[10px] text-muted">
            <Clock className="size-2.5" />
            {relativeTime(doc.updatedAt)}
            <span className="text-line">·</span>
            {doc.wordCount.toLocaleString()} words
          </p>
        </div>

        {view !== "trash" && (
          <button
            type="button"
            onClick={() => onStar(doc)}
            aria-label={doc.starred ? "Remove star" : "Star document"}
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
              doc.starred
                ? "text-gold hover:bg-gold/10"
                : "text-muted opacity-0 hover:bg-ink/5 hover:text-ink group-hover:opacity-100",
            )}
          >
            <Star className={cn("size-4", doc.starred && "fill-current")} />
          </button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Document actions"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-ink/5 hover:text-ink data-[state=open]:bg-ink/5"
            >
              <MoreHorizontal className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={`/app/doc/${doc.id}`}>
                <FolderOpen /> Open
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onRename(doc)}>
              <Pencil /> Rename
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onDuplicate(doc)}>
              <Copy /> Duplicate
            </DropdownMenuItem>
            {view !== "trash" && (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Download /> Export as
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem asChild>
                    <a href={`/api/docs/${doc.id}/export?format=docx`}>
                      <span className="w-9 text-muted">.docx</span> Word document
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a
                      href={`/api/docs/${doc.id}/export?format=pdf`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="w-9 text-muted">.pdf</span> PDF
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href={`/api/docs/${doc.id}/export?format=json`}>
                      <span className="w-9 text-muted">.json</span> JSON
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href={`/api/docs/${doc.id}/export?format=html`}>
                      <span className="w-9 text-muted">.html</span> Web page
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href={`/api/docs/${doc.id}/export?format=txt`}>
                      <span className="w-9 text-muted">.txt</span> Plain text
                    </a>
                  </DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            )}
            <DropdownMenuSeparator />
            {view === "trash" ? (
              <>
                <DropdownMenuItem onSelect={() => onRestore(doc)}>
                  <RotateCcw /> Restore
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onDelete(doc)} danger>
                  <Trash2 /> Delete forever
                </DropdownMenuItem>
              </>
            ) : (
              <>
                <DropdownMenuItem onSelect={() => onStar(doc)}>
                  <Star /> {doc.starred ? "Remove star" : "Add star"}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onTrash(doc)} danger>
                  <Trash2 /> Move to trash
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </motion.article>
  );
}

/* ------------------------------------------------------------------ */
/*  Dashboard                                                          */
/* ------------------------------------------------------------------ */

export function DashboardClient({
  user,
  docs: initialDocs,
  view,
  stats,
}: {
  user: PublicUser;
  docs: DoxDocument[];
  view: DocView;
  stats: Stats;
}) {
  const router = useRouter();
  const [docs, setDocs] = useState(initialDocs);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("updated");
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [creating, setCreating] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [renameTarget, setRenameTarget] = useState<DoxDocument | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<DoxDocument | null>(null);
  const [greeting, setGreeting] = useState("Welcome back");
  const searchRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDocs(initialDocs);
  }, [initialDocs]);

  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [sidebarOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "n") {
        event.preventDefault();
        void createDocument("blank");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const list = normalized
      ? docs.filter(
          (doc) =>
            doc.title.toLowerCase().includes(normalized) ||
            doc.plainText.toLowerCase().includes(normalized),
        )
      : [...docs];
    switch (sort) {
      case "title":
        return list.sort((a, b) => a.title.localeCompare(b.title));
      case "words":
        return list.sort((a, b) => b.wordCount - a.wordCount);
      default:
        return list.sort((a, b) => b.updatedAt - a.updatedAt);
    }
  }, [docs, query, sort]);

  async function createDocument(templateId?: string) {
    setCreating(templateId ?? "blank");
    try {
      const response = await fetch("/api/docs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(templateId ? { templateId } : {}),
      });
      const data = (await response.json()) as {
        document?: DoxDocument;
        error?: string;
      };
      if (!response.ok || !data.document) {
        toast.error(data.error ?? "Could not create that document.");
        return;
      }
      setTemplatesOpen(false);
      router.push(`/app/doc/${data.document.id}`);
    } catch {
      toast.error("Could not create a document. Try again.");
    } finally {
      setCreating(null);
    }
  }

  async function toggleStar(doc: DoxDocument) {
    const next = !doc.starred;
    setDocs((current) =>
      current.map((item) => (item.id === doc.id ? { ...item, starred: next } : item)),
    );
    try {
      const response = await fetch(`/api/docs/${doc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ starred: next }),
      });
      if (!response.ok) throw new Error("failed");
      router.refresh();
    } catch {
      setDocs((current) =>
        current.map((item) =>
          item.id === doc.id ? { ...item, starred: doc.starred } : item,
        ),
      );
      toast.error("Could not update that document.");
    }
  }

  async function duplicateDoc(doc: DoxDocument) {
    const response = await fetch("/api/docs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceId: doc.id }),
    });
    if (!response.ok) {
      toast.error("Could not duplicate that document.");
      return;
    }
    const data = (await response.json()) as { document: DoxDocument };
    toast.success("A copy is ready.");
    router.push(`/app/doc/${data.document.id}`);
  }

  async function trashDoc(doc: DoxDocument) {
    setDocs((current) => current.filter((item) => item.id !== doc.id));
    const response = await fetch(`/api/docs/${doc.id}`, { method: "DELETE" });
    if (!response.ok) {
      setDocs(initialDocs);
      toast.error("Could not move that document to trash.");
      return;
    }
    toast.success("Moved to trash.", {
      action: {
        label: "Undo",
        onClick: async () => {
          await fetch(`/api/docs/${doc.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ trashed: false }),
          });
          router.refresh();
        },
      },
    });
    router.refresh();
  }

  async function restoreDoc(doc: DoxDocument) {
    setDocs((current) => current.filter((item) => item.id !== doc.id));
    const response = await fetch(`/api/docs/${doc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trashed: false }),
    });
    if (!response.ok) {
      toast.error("Could not restore that document.");
      return;
    }
    toast.success("Restored to your documents.");
    router.refresh();
  }

  async function deleteForever() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    setDocs((current) => current.filter((item) => item.id !== target.id));
    const response = await fetch(`/api/docs/${target.id}?permanent=true`, {
      method: "DELETE",
    });
    if (!response.ok) {
      toast.error("Could not delete that document.");
      return;
    }
    toast.success("Deleted forever.");
    router.refresh();
  }

  async function submitRename() {
    if (!renameTarget) return;
    const target = renameTarget;
    const title = renameValue.trim() || "Untitled document";
    setRenameTarget(null);
    setDocs((current) =>
      current.map((item) => (item.id === target.id ? { ...item, title } : item)),
    );
    const response = await fetch(`/api/docs/${target.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    if (!response.ok) {
      toast.error("Could not rename that document.");
      return;
    }
    toast.success("Renamed.");
    router.refresh();
  }

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImporting(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/docs/import", {
        method: "POST",
        body: form,
      });
      const data = (await response.json()) as {
        document?: DoxDocument;
        error?: string;
      };
      if (!response.ok || !data.document) {
        toast.error(data.error ?? "Could not import that file.");
        return;
      }
      toast.success("Imported from Word.");
      router.push(`/app/doc/${data.document.id}`);
    } catch {
      toast.error("Could not import that file.");
    } finally {
      setImporting(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const meta = VIEW_TITLES[view];
  const firstName = user.name.split(" ")[0];
  const hasDocs = docs.length > 0;

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col overflow-y-auto overflow-x-hidden border-r border-line bg-surface/55 overscroll-contain lg:flex">
        <SidebarContent
          view={view}
          stats={stats}
          user={user}
          onCreate={() => createDocument("blank")}
          onTemplates={() => setTemplatesOpen(true)}
          onLogout={logout}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line/80 glass px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setSidebarOpen(true)}
            className="flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-ink-soft lg:hidden"
          >
            <Menu className="size-4" />
          </button>

          <div className="hidden items-center gap-2 text-[11.5px] text-muted sm:flex">
            <span className="text-ink-soft">Workspace</span>
            <span className="text-line">/</span>
            <span className="font-medium text-ink">
              {view === "all" ? "All documents" : view === "starred" ? "Starred" : "Trash"}
            </span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".docx"
              className="hidden"
              onChange={handleImport}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileRef.current?.click()}
              disabled={importing}
              className="hidden bg-surface sm:inline-flex"
            >
              <Upload className="size-3.5" />
              {importing ? "Importing…" : "Import .docx"}
            </Button>
            <Button
              size="sm"
              variant="accent"
              onClick={() => createDocument("blank")}
              disabled={creating !== null}
            >
              <Plus className="size-3.5" />
              <span className="hidden xs:inline sm:inline">New</span>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="ml-1 rounded-full transition-transform duration-200 hover:scale-105 active:scale-95"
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
                <DropdownMenuItem asChild>
                  <Link href="/app">
                    <FileText /> All documents
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/app?view=starred">
                    <Star /> Starred
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/app/settings">
                    <Settings /> Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={logout} danger>
                  <LogOut /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8 sm:py-9">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="mb-2 flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">
                <span className="h-px w-5 bg-accent" />
                {greeting}, {firstName}
              </p>
              <h1 className="font-display text-[2.6rem] leading-[1] tracking-tight text-ink sm:text-5xl">
                {meta.title}
              </h1>
              <p className="mt-2 text-[13px] text-muted">{meta.subtitle}</p>
            </motion.div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="md"
                className="bg-surface sm:hidden"
                onClick={() => fileRef.current?.click()}
              >
                <Upload className="size-3.5" /> Import
              </Button>
              <Button
                variant="outline"
                size="md"
                className="bg-surface"
                onClick={() => setTemplatesOpen(true)}
              >
                <LayoutTemplate className="size-3.5" />
                Templates
              </Button>
            </div>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            {[
              {
                label: "Documents",
                value: stats.documents,
                icon: FileText,
                note: "in your workspace",
                tone: "bg-accent-soft text-accent",
              },
              {
                label: "Words written",
                value: stats.words.toLocaleString(),
                icon: BookOpen,
                note: "across all pages",
                tone: "bg-sage-soft text-sage",
              },
              {
                label: "AI edits",
                value: stats.aiEdits,
                icon: GeminiMark,
                note: "applied in the open",
                tone: "bg-gold/10 text-gold",
              },
            ].map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05, duration: 0.4 }}
                className="relative overflow-hidden rounded-xl border border-line bg-surface p-4 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-ink/15 hover:shadow-lift"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                      {stat.label}
                    </p>
                    <p className="mt-1.5 font-serif text-[26px] leading-none tracking-tight text-ink">
                      {stat.value}
                    </p>
                    <p className="mt-1.5 text-[10px] text-muted">{stat.note}</p>
                  </div>
                  <span className={cn("flex size-8 items-center justify-center rounded-lg", stat.tone)}>
                    <stat.icon className="size-4" />
                  </span>
                </div>
                <div className="pointer-events-none absolute -bottom-4 -right-2 flex items-end gap-1 opacity-[0.35]">
                  {[9, 14, 7, 18, 11, 16].map((height, barIndex) => (
                    <span
                      key={barIndex}
                      className="w-1 rounded-full bg-current text-line"
                      style={{ height }}
                    />
                  ))}
                </div>
              </motion.div>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-3 border-t border-line/70 pt-5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
              <Input
                ref={searchRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search your documents…"
                className="h-9 bg-surface pl-9 pr-16 text-[12.5px]"
              />
              <span className="pointer-events-none absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-0.5 text-[9px] text-muted">
                <Kbd>⌘</Kbd>
                <Kbd>K</Kbd>
              </span>
            </div>

            <div className="flex items-center gap-2 sm:ml-auto">
              <span className="text-[11px] text-muted">
                {filtered.length} {filtered.length === 1 ? "document" : "documents"}
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="bg-surface">
                    <Clock className="size-3.5" />
                    {sort === "updated" ? "Last edited" : sort === "title" ? "Title" : "Word count"}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Sort by</DropdownMenuLabel>
                  <DropdownMenuItem onSelect={() => setSort("updated")}>
                    <Clock /> Last edited
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setSort("title")}>
                    <FileText /> Title
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setSort("words")}>
                    <BookOpen /> Word count
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface/40 px-6 py-20 text-center">
              <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                {query ? <Search className="size-5" /> : <FilePlus2 className="size-5" />}
              </span>
              <h2 className="font-serif text-2xl tracking-tight text-ink">
                {query
                  ? "No pages match that search."
                  : view === "trash"
                    ? "Trash is empty."
                    : view === "starred"
                      ? "Nothing starred yet."
                      : "Your first page is waiting."}
              </h2>
              <p className="mt-2 max-w-sm text-[12.5px] leading-relaxed text-muted">
                {query
                  ? "Try a different word, or clear the search to see everything."
                  : view === "trash"
                    ? "Documents you delete will rest here until you clear them out."
                    : "Start from a blank page, a template, or import a Word document."}
              </p>
              {view !== "trash" && (
                <div className="mt-5 flex gap-2">
                  <Button variant="accent" size="md" onClick={() => createDocument("blank")}>
                    <Plus className="size-4" /> New blank page
                  </Button>
                  <Button variant="outline" size="md" onClick={() => setTemplatesOpen(true)}>
                    <LayoutTemplate className="size-4" /> Templates
                  </Button>
                </div>
              )}
              {query && (
                <Button variant="ghost" size="sm" className="mt-3" onClick={() => setQuery("")}>
                  Clear search <X className="size-3.5" />
                </Button>
              )}
            </div>
          ) : (
            <motion.div layout className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {filtered.map((doc, index) => (
                  <DocCard
                    key={doc.id}
                    doc={doc}
                    view={view}
                    index={index}
                    onStar={toggleStar}
                    onRename={(target) => {
                      setRenameTarget(target);
                      setRenameValue(target.title);
                    }}
                    onDuplicate={duplicateDoc}
                    onTrash={trashDoc}
                    onRestore={restoreDoc}
                    onDelete={setDeleteTarget}
                  />
                ))}

                {view !== "trash" && !query && (
                  <motion.button
                    key="new-tile"
                    layout
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    type="button"
                    onClick={() => setTemplatesOpen(true)}
                    className="group flex min-h-[13rem] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-transparent p-6 text-center transition-colors hover:border-accent/40 hover:bg-accent/[0.03]"
                  >
                    <span className="flex size-10 items-center justify-center rounded-xl border border-line bg-surface text-muted transition-colors group-hover:border-accent/30 group-hover:text-accent">
                      <Plus className="size-4" />
                    </span>
                    <span className="text-[12.5px] font-medium text-ink-soft group-hover:text-ink">
                      Start something new
                    </span>
                    <span className="text-[10.5px] text-muted">
                      Blank page or a template
                    </span>
                  </motion.button>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {hasDocs && view === "all" && (
            <div className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface/60 px-4 py-3">
              <p className="flex items-center gap-2 text-[11px] text-muted">
                <span className="flex size-5 items-center justify-center rounded-full bg-ink text-paper">
                  <GeminiMark className="size-2.5" />
                </span>
                Select any page, then ask Dox AI to rewrite, shorten, or summarize it live.
              </p>
              <Link
                href="/app/doc/doc_launch_brief"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
              >
                Try the launch brief <ArrowRight className="size-3" />
              </Link>
            </div>
          )}
        </main>
      </div>

      {/* mobile sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 left-0 z-50 flex w-[272px] max-w-[86vw] flex-col overflow-hidden border-r border-line bg-surface shadow-2xl lg:hidden"
            >
              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
                <SidebarContent
                  view={view}
                  stats={stats}
                  user={user}
                  onCreate={() => {
                    setSidebarOpen(false);
                    void createDocument("blank");
                  }}
                  onTemplates={() => {
                    setSidebarOpen(false);
                    setTemplatesOpen(true);
                  }}
                  onNavigate={() => setSidebarOpen(false)}
                  onLogout={logout}
                />
              </div>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setSidebarOpen(false)}
                className="absolute right-3 top-4 flex size-8 items-center justify-center rounded-lg border border-line text-muted"
              >
                <X className="size-4" />
              </button>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* templates */}
      <Dialog open={templatesOpen} onOpenChange={setTemplatesOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Start from a template</DialogTitle>
            <DialogDescription>
              Every template is a normal document. Change anything, or delete it all and
              start fresh.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2 sm:grid-cols-2">
            {TEMPLATES.map((template) => (
              <button
                key={template.id}
                type="button"
                disabled={creating !== null}
                onClick={() => createDocument(template.id)}
                className="group flex items-start gap-3 rounded-xl border border-line bg-surface p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-ink/20 hover:shadow-lift disabled:opacity-60"
              >
                <span
                  className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: template.accent }}
                >
                  <FileText className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink">
                    {template.name}
                    {creating === template.id && (
                      <span className="text-[10px] text-muted">creating…</span>
                    )}
                    <ArrowUpRight className="size-3 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                  </span>
                  <span className="mt-0.5 block text-[10.5px] leading-relaxed text-muted">
                    {template.description}
                  </span>
                </span>
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2.5">
            <span className="flex items-center gap-2 text-[10.5px] text-muted">
              <Upload className="size-3.5" /> Already have a Word file?
            </span>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => {
                setTemplatesOpen(false);
                setTimeout(() => fileRef.current?.click(), 120);
              }}
            >
              Import .docx
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* rename */}
      <Dialog open={Boolean(renameTarget)} onOpenChange={(open) => !open && setRenameTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Rename document</DialogTitle>
            <DialogDescription>Give this page a name you will recognise later.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submitRename();
            }}
          >
            <Input
              value={renameValue}
              onChange={(event) => setRenameValue(event.target.value)}
              autoFocus
              maxLength={140}
              placeholder="Untitled document"
            />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setRenameTarget(null)}>
                Cancel
              </Button>
              <Button type="submit">Save name</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* delete forever */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete forever?</DialogTitle>
            <DialogDescription>
              “{deleteTarget?.title}” will be removed permanently. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Keep it
            </Button>
            <Button variant="danger" onClick={deleteForever}>
              <Trash2 className="size-4" /> Delete forever
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
