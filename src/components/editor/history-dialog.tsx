"use client";

import { useEffect, useState } from "react";
import type { Editor } from "@tiptap/react";
import { motion } from "framer-motion";
import { Camera, Clock, History, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { textFromContent } from "@/lib/content";
import { relativeTime } from "@/lib/utils";

type Version = {
  id: string;
  title: string;
  content: string;
  label: string;
  createdAt: number;
};

export function HistoryDialog({
  open,
  onOpenChange,
  docId,
  editor,
  onRestored,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  docId: string;
  editor: Editor | null;
  onRestored: () => void;
}) {
  const [versions, setVersions] = useState<Version[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [snapshotting, setSnapshotting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const response = await fetch(`/api/docs/${docId}/versions`);
      const data = (await response.json()) as { versions?: Version[] };
      setVersions(data.versions ?? []);
    } catch {
      toast.error("Could not load version history.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open) void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, docId]);

  async function createSnapshot() {
    if (!editor) return;
    setSnapshotting(true);
    try {
      const response = await fetch(`/api/docs/${docId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: JSON.stringify(editor.getJSON()) }),
      });
      if (!response.ok) throw new Error("save failed");
      const snapshot = await fetch(`/api/docs/${docId}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: "Manual snapshot" }),
      });
      if (!snapshot.ok) throw new Error("snapshot failed");
      toast.success("Snapshot saved.");
      await load();
    } catch {
      toast.error("Could not save a snapshot.");
    } finally {
      setSnapshotting(false);
    }
  }

  async function restore(version: Version) {
    if (!editor) return;
    setBusy(true);
    try {
      await fetch(`/api/docs/${docId}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: "Before restore" }),
      });
      editor.commands.setContent(JSON.parse(version.content), false);
      onRestored();
      toast.success("Version restored.");
      onOpenChange(false);
    } catch {
      toast.error("Could not restore that version.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="size-5 text-accent" /> Version history
          </DialogTitle>
          <DialogDescription>
            Dox keeps the last 30 moments — every AI pass, plus any snapshot you make
            yourself.
          </DialogDescription>
        </DialogHeader>

        <div className="mb-3 flex items-center justify-between rounded-lg border border-line bg-surface-2 px-3 py-2">
          <span className="flex items-center gap-1.5 text-[11px] text-muted">
            <Clock className="size-3.5" />
            {versions.length} saved {versions.length === 1 ? "version" : "versions"}
          </span>
          <Button
            variant="outline"
            size="xs"
            onClick={createSnapshot}
            disabled={snapshotting || busy}
            className="bg-surface"
          >
            {snapshotting ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Camera className="size-3" />
            )}
            Save snapshot
          </Button>
        </div>

        <div className="max-h-[46vh] space-y-1.5 overflow-y-auto pr-1">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-[12px] text-muted">
              <Loader2 className="size-4 animate-spin" /> Loading versions…
            </div>
          ) : versions.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line py-10 text-center">
              <History className="mb-2 size-5 text-muted" />
              <p className="text-[12.5px] font-medium text-ink">No versions yet.</p>
              <p className="mt-1 max-w-[260px] text-[11px] text-muted">
                Ask Dox AI to edit the page, or save a snapshot manually.
              </p>
            </div>
          ) : (
            versions.map((version, index) => {
              const preview = textFromContent(version.content).slice(0, 110);
              return (
                <motion.div
                  key={version.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.03, 0.24) }}
                  className="group flex items-center gap-3 rounded-xl border border-line bg-surface p-3 transition-colors hover:border-ink/15"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-muted">
                    <History className="size-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[12px] font-medium text-ink">
                        {version.label}
                      </p>
                      {index === 0 && (
                        <span className="rounded-full bg-sage-soft px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-sage">
                          latest
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-[10px] text-muted">
                      {relativeTime(version.createdAt)} · {preview || "Empty document"}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => restore(version)}
                    disabled={busy}
                    className="shrink-0 bg-surface opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <RotateCcw className="size-3" /> Restore
                  </Button>
                </motion.div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
