"use client";

import * as React from "react";
import { useEffect, useReducer, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  BetweenHorizontalEnd,
  BetweenHorizontalStart,
  BetweenVerticalEnd,
  BetweenVerticalStart,
  Bold,
  BringToFront,
  Check,
  ChevronDown,
  Code2,
  Columns3,
  Copy,
  ExternalLink,
  Highlighter,
  Image as ImageIcon,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Merge,
  Minus,
  Palette,
  PaintBucket,
  PanelTop,
  Pilcrow,
  Plus,
  Quote,
  Redo2,
  RemoveFormatting,
  RotateCcw,
  RotateCw,
  Rows3,
  SendToBack,
  SeparatorHorizontal,
  Shapes,
  Split,
  Square,
  Strikethrough,
  Table2,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  Upload,
  WrapText,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Node as PMNode, Schema } from "@tiptap/pm/model";
import {
  EDITOR_FONTS,
  FONT_SIZES,
  HIGHLIGHT_COLORS,
  TEXT_COLORS,
} from "@/lib/editor/fonts";
import { LINE_HEIGHTS } from "@/lib/editor/node-format";
import { SHAPE_KINDS, shapeDataUri } from "@/lib/editor/shapes";
import { cn } from "@/lib/utils";

const LIST_TYPES = new Set(["bulletList", "orderedList", "taskList"]);

function isListNode(name: string) {
  return LIST_TYPES.has(name);
}

function convertListNode(
  node: PMNode,
  target: "bulletList" | "orderedList" | "taskList",
  schema: Schema,
) {
  const listType = schema.nodes[target];
  const itemType = schema.nodes[target === "taskList" ? "taskItem" : "listItem"];
  if (!listType || !itemType) return null;

  const items: PMNode[] = [];
  node.forEach((child) => {
    if (child.type.name === "listItem" || child.type.name === "taskItem") {
      items.push(
        itemType.create(
          target === "taskList" ? { checked: Boolean(child.attrs.checked) } : null,
          child.content,
        ),
      );
    } else {
      items.push(child);
    }
  });

  return listType.create(target === "orderedList" ? { start: 1 } : null, items);
}

const HEADING_LEVELS = [1, 2, 3, 4] as const;

const ALIGNMENTS = [
  { value: "left", label: "Align left", icon: AlignLeft },
  { value: "center", label: "Align center", icon: AlignCenter },
  { value: "right", label: "Align right", icon: AlignRight },
  { value: "justify", label: "Justify", icon: AlignJustify },
] as const;

const CODE_LANGUAGES = [
  { value: null, label: "Auto detect" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "python", label: "Python" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "json", label: "JSON" },
  { value: "bash", label: "Bash / shell" },
  { value: "sql", label: "SQL" },
  { value: "c", label: "C" },
  { value: "cpp", label: "C++" },
  { value: "csharp", label: "C#" },
  { value: "java", label: "Java" },
  { value: "go", label: "Go" },
  { value: "rust", label: "Rust" },
  { value: "ruby", label: "Ruby" },
  { value: "php", label: "PHP" },
  { value: "yaml", label: "YAML" },
  { value: "markdown", label: "Markdown" },
  { value: "plaintext", label: "Plain text" },
] as const;

const IMAGE_BORDERS = [
  { value: "none", label: "No border" },
  { value: "thin", label: "Thin border" },
  { value: "medium", label: "Medium border" },
  { value: "thick", label: "Thick border" },
  { value: "shadow", label: "Soft shadow" },
] as const;

const IMAGE_WRAPS = [
  { value: "inline", label: "In line with text", icon: Pilcrow },
  { value: "left", label: "Wrap text to the left", icon: WrapText },
  { value: "right", label: "Wrap text to the right", icon: WrapText },
  { value: "behind", label: "Behind text", icon: SendToBack },
  { value: "front", label: "In front of text", icon: BringToFront },
] as const;

function ToolbarButton({
  label,
  active,
  disabled,
  onClick,
  children,
  className,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          aria-pressed={active}
          disabled={disabled}
          onClick={onClick}
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink disabled:pointer-events-none disabled:opacity-30",
            active && "bg-ink/[0.08] text-ink",
            className,
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function Divider() {
  return <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden />;
}

const TriggerButton = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(function TriggerButton({ children, className, title, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      title={title}
      className={cn(
        "flex h-7 shrink-0 items-center gap-1 rounded-md px-1.5 text-[11px] text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});

export function EditorToolbar({ editor }: { editor: Editor | null }) {
  const [, rerender] = useReducer((value: number) => value + 1, 0);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [imageOpen, setImageOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [tableOpen, setTableOpen] = useState(false);
  const [tableSize, setTableSize] = useState({ rows: 3, cols: 3 });
  const [colorOpen, setColorOpen] = useState(false);
  const [customColor, setCustomColor] = useState("#ef5b2a");
  const imageFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editor) return;
    const update = () => rerender();
    editor.on("selectionUpdate", update);
    editor.on("transaction", update);
    return () => {
      editor.off("selectionUpdate", update);
      editor.off("transaction", update);
    };
  }, [editor]);

  useEffect(() => {
    if (!editor || !linkOpen) return;
    setLinkUrl((editor.getAttributes("link").href as string | undefined) ?? "");
  }, [editor, linkOpen]);

  if (!editor) {
    return <div className="h-11 border-b border-line bg-surface/70" />;
  }

  const activeHeading = HEADING_LEVELS.find((level) =>
    editor.isActive("heading", { level }),
  );
  const styleLabel = activeHeading ? `Heading ${activeHeading}` : "Normal text";
  const currentFont =
    editor.getAttributes("textStyle").fontFamily ?? "";
  const fontLabel =
    EDITOR_FONTS.find((font) => font.value === currentFont)?.label ??
    (currentFont ? "Custom" : "Source Serif");
  const currentSize =
    editor.getAttributes("textStyle").fontSize ?? "17.5px";
  const currentColor =
    editor.getAttributes("textStyle").color ?? "#191813";
  const align =
    ALIGNMENTS.find((item) => editor.isActive({ textAlign: item.value })) ??
    ALIGNMENTS[0];
  const AlignIcon = align.icon;
  const imageSelected = editor.isActive("image");
  const imageAttrs = editor.getAttributes("image") as {
    width?: string | null;
    align?: string;
    rotation?: number;
    border?: string;
    wrap?: string;
  };
  const imageRotation = Number(imageAttrs.rotation ?? 0);
  const imageBorder = imageAttrs.border ?? "none";
  const imageWrap = imageAttrs.wrap ?? "inline";
  const shapeSelected = editor.isActive("shape");
  const shapeAttrs = editor.getAttributes("shape") as {
    kind?: string;
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    rotation?: number;
    align?: string;
    width?: number;
    height?: number;
  };
  const activeHref = editor.getAttributes("link").href as string | undefined;
  const blockAttrs = {
    ...editor.getAttributes("heading"),
    ...editor.getAttributes("paragraph"),
  } as { indent?: number; lineHeight?: string | null };
  const indentLevel = Number(blockAttrs.indent ?? 0);
  const activeLineHeight = blockAttrs.lineHeight ?? "";
  const codeLanguage =
    (editor.getAttributes("codeBlock").language as string | null | undefined) ?? null;
  const codeLanguageLabel =
    CODE_LANGUAGES.find((language) => language.value === codeLanguage)?.label ??
    "Auto detect";

  function applyTextStyle(patch: Record<string, string | null>) {
    if (!editor) return;
    const current = editor.getAttributes("textStyle") as Record<string, unknown>;
    editor
      .chain()
      .focus()
      .setMark("textStyle", { ...current, ...patch })
      .removeEmptyTextStyle()
      .run();
  }

  function stepFontSize(delta: number) {
    if (!editor) return;
    const numeric = parseFloat(currentSize) || 17.5;
    const next = Math.min(96, Math.max(8, Math.round((numeric + delta) * 2) / 2));
    applyTextStyle({ fontSize: `${next}px` });
  }

  function normalizeHex(value: string) {
    const raw = value.trim().replace(/^#/, "");
    const expanded =
      raw.length === 3
        ? raw
            .split("")
            .map((part) => `${part}${part}`)
            .join("")
        : raw;
    return /^[0-9a-f]{6}$/i.test(expanded) ? `#${expanded.toLowerCase()}` : null;
  }

  function applyLink() {
    if (!editor) return;
    const raw = linkUrl.trim();
    if (!raw) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      setLinkOpen(false);
      return;
    }
    const url = /^(https?:\/\/|mailto:|tel:)/i.test(raw) ? raw : `https://${raw}`;
    const { empty } = editor.state.selection;
    if (empty && !editor.isActive("link")) {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "text",
          text: raw,
          marks: [{ type: "link", attrs: { href: url } }],
        })
        .run();
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: url })
        .run();
    }
    setLinkOpen(false);
    setLinkUrl("");
  }

  function insertImage(url: string) {
    if (!editor || !url) return;
    editor.chain().focus().setImage({ src: url }).run();
    setImageOpen(false);
    setImageUrl("");
  }

  function applyList(target: "bulletList" | "orderedList" | "taskList") {
    if (!editor) return;
    const { state } = editor;
    const { from, to, $from, $to } = state.selection;
    const lists: Array<{ pos: number; node: PMNode }> = [];

    // Expand the ranged selection to whole list nodes. Otherwise toggling a
    // list type while inside a list wraps the old list inside a new list item
    // (e.g. turning bullets into a checklist used to nest the bullets).
    let rangeFrom = from;
    let rangeTo = to;
    for (let depth = $from.depth; depth > 0; depth -= 1) {
      if (isListNode($from.node(depth).type.name)) {
        rangeFrom = Math.min(rangeFrom, $from.before(depth));
        break;
      }
    }
    for (let depth = $to.depth; depth > 0; depth -= 1) {
      if (isListNode($to.node(depth).type.name)) {
        rangeTo = Math.max(rangeTo, $to.after(depth));
        break;
      }
    }

    state.doc.nodesBetween(rangeFrom, rangeTo, (node, pos) => {
      if (isListNode(node.type.name)) {
        if (node.type.name !== target) lists.push({ pos, node });
        return false;
      }
      return true;
    });

    if (lists.length === 0) {
      if (target === "bulletList") {
        editor.chain().focus().toggleBulletList().run();
      } else if (target === "orderedList") {
        editor.chain().focus().toggleOrderedList().run();
      } else {
        editor.chain().focus().toggleTaskList().run();
      }
      return;
    }

    let tr = state.tr;
    for (const { pos, node } of [...lists].reverse()) {
      const converted = convertListNode(node, target, state.schema);
      if (converted) {
        tr = tr.replaceWith(pos, pos + node.nodeSize, converted);
      }
    }
    editor.view.dispatch(tr);
  }

  function handleImageFile(event: React.ChangeEvent<HTMLInputElement>) {
    if (!editor) return;
    const currentEditor = editor;
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      toast.error("Keep images under 4 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        currentEditor.chain().focus().setImage({ src: reader.result }).run();
        setImageOpen(false);
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <>
      <div className="toolbar-scroll flex shrink-0 items-center gap-0.5 overflow-x-auto border-b border-line bg-surface/85 px-2 py-1.5 shadow-[inset_-14px_0_12px_-14px_rgba(20,20,20,0.45)] backdrop-blur dark:shadow-[inset_-14px_0_12px_-14px_rgba(255,255,255,0.14)]">
      <ToolbarButton
        label="Undo (⌘Z)"
        disabled={!editor.can().undo()}
        onClick={() => editor.chain().focus().undo().run()}
      >
        <Undo2 className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        label="Redo (⇧⌘Z)"
        disabled={!editor.can().redo()}
        onClick={() => editor.chain().focus().redo().run()}
      >
        <Redo2 className="size-3.5" />
      </ToolbarButton>

      <Divider />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <TriggerButton title="Text style" className="min-w-0 justify-between sm:min-w-[92px]">
            {activeHeading ? (
              <span className="flex items-center gap-1.5">
                <span className="font-semibold sm:hidden">H{activeHeading}</span>
                <span className="hidden font-semibold sm:inline">{styleLabel}</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <Pilcrow className="size-3.5" />
                <span className="hidden sm:inline">{styleLabel}</span>
              </span>
            )}
            <ChevronDown className="size-3 text-muted" />
          </TriggerButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-[11.5rem]">
          <DropdownMenuLabel>Paragraph style</DropdownMenuLabel>
          <DropdownMenuItem
            onSelect={() => editor.chain().focus().setParagraph().run()}
          >
            <Pilcrow /> Normal text
            {!activeHeading && <Check className="ml-auto size-3.5 text-accent" />}
          </DropdownMenuItem>
          {HEADING_LEVELS.map((level) => (
            <DropdownMenuItem
              key={level}
              onSelect={() =>
                editor.chain().focus().toggleHeading({ level }).run()
              }
            >
              <span
                className={cn(
                  "flex size-4 items-center justify-center font-serif font-semibold text-muted",
                  level === 1 ? "text-[15px]" : level === 2 ? "text-[13px]" : "text-[11px]",
                )}
              >
                H{level}
              </span>
              Heading {level}
              {activeHeading === level && (
                <Check className="ml-auto size-3.5 text-accent" />
              )}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => editor.chain().focus().toggleBlockquote().run()}
          >
            <Quote /> Quote
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => editor.chain().focus().toggleCodeBlock().run()}
          >
            <Code2 /> Code block
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <TriggerButton title="Font family" className="min-w-[92px] justify-between">
            <span className="max-w-[82px] truncate" style={{ fontFamily: currentFont || undefined }}>
              {fontLabel}
            </span>
            <ChevronDown className="size-3 text-muted" />
          </TriggerButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-[320px] w-56 overflow-y-auto">
          <DropdownMenuItem
            onSelect={() => applyTextStyle({ fontFamily: null })}
          >
            <span className="font-serif">Source Serif</span>
            {!currentFont && <Check className="ml-auto size-3.5 text-accent" />}
            <span className="ml-auto text-[9px] uppercase tracking-wider text-muted">
              default
            </span>
          </DropdownMenuItem>
          {(["Serif", "Sans", "Mono", "System"] as const).map((group) => (
            <div key={group}>
              <DropdownMenuLabel>{group}</DropdownMenuLabel>
              {EDITOR_FONTS.filter((font) => font.group === group).map((font) => (
                <DropdownMenuItem
                  key={font.label}
                  onSelect={() =>
                    applyTextStyle({ fontFamily: font.value })
                  }
                >
                  <span style={{ fontFamily: font.value }}>{font.label}</span>
                  {currentFont === font.value && (
                    <Check className="ml-auto size-3.5 text-accent" />
                  )}
                </DropdownMenuItem>
              ))}
            </div>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <ToolbarButton
        label="Decrease font size"
        onClick={() => stepFontSize(-1)}
      >
        <Minus className="size-3.5" />
      </ToolbarButton>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <TriggerButton title="Font size" className="w-[54px] justify-between">
            {currentSize.replace("px", "")}
            <ChevronDown className="size-3 text-muted" />
          </TriggerButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-[300px] w-36 overflow-y-auto">
          <DropdownMenuItem onSelect={() => applyTextStyle({ fontSize: null })}>
            Default
            {!editor.getAttributes("textStyle").fontSize && (
              <Check className="ml-auto size-3.5 text-accent" />
            )}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {FONT_SIZES.map((size) => (
            <DropdownMenuItem
              key={size}
              onSelect={() => applyTextStyle({ fontSize: size })}
            >
              <span className="w-8 tabular-nums">{size.replace("px", "")}</span>
              <span className="text-[10px] text-muted">pt</span>
              {currentSize === size && (
                <Check className="ml-auto size-3.5 text-accent" />
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <ToolbarButton
        label="Increase font size"
        onClick={() => stepFontSize(1)}
      >
        <Plus className="size-3.5" />
      </ToolbarButton>

      <Divider />

      <ToolbarButton
        label="Bold (⌘B)"
        active={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <Bold className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        label="Italic (⌘I)"
        active={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <Italic className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        label="Underline (⌘U)"
        active={editor.isActive("underline")}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <UnderlineIcon className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        label="Strikethrough"
        active={editor.isActive("strike")}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      >
        <Strikethrough className="size-3.5" />
      </ToolbarButton>

      <Popover
        open={colorOpen}
        onOpenChange={(open) => {
          setColorOpen(open);
          if (open) setCustomColor(normalizeHex(currentColor) ?? "#ef5b2a");
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            title="Text color"
            className="flex size-7 shrink-0 flex-col items-center justify-center gap-0.5 rounded-md text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink"
          >
            <Palette className="size-3.5" />
            <span
              className="h-[2.5px] w-4 rounded-full"
              style={{ backgroundColor: currentColor }}
            />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[238px]">
          <p className="px-1 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
            Text color
          </p>
          <div className="grid grid-cols-8 gap-1">
            {TEXT_COLORS.map((color) => (
              <button
                key={color.value}
                type="button"
                title={color.name}
                onClick={() =>
                  applyTextStyle({ color: color.value })
                }
                className={cn(
                  "size-5 rounded-md border border-ink/10 transition-transform hover:scale-110",
                  currentColor === color.value && "ring-2 ring-accent ring-offset-1 ring-offset-surface",
                )}
                style={{ backgroundColor: color.value }}
              />
            ))}
          </div>

          <div className="mt-3 rounded-lg border border-line bg-surface-2/60 p-2">
            <p className="mb-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
              Custom colour
            </p>
            <div className="flex items-center gap-1.5">
              <label
                title="Open colour picker"
                className="relative size-7 shrink-0 cursor-pointer overflow-hidden rounded-full border border-line shadow-inner ring-1 ring-inset ring-black/5"
                style={{ backgroundColor: customColor }}
              >
                <input
                  type="color"
                  value={normalizeHex(customColor) ?? "#ef5b2a"}
                  onChange={(event) => {
                    setCustomColor(event.target.value);
                    applyTextStyle({ color: event.target.value });
                  }}
                  aria-label="Custom colour wheel"
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                />
              </label>
              <Input
                value={customColor}
                onChange={(event) => setCustomColor(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  const next = normalizeHex(customColor);
                  if (next) applyTextStyle({ color: next });
                  else toast.error("Enter a hex colour like #C24F22.");
                }}
                aria-label="Hex colour"
                className="h-8 flex-1 font-mono text-[11px] uppercase"
              />
              <Button
                type="button"
                size="sm"
                className="h-8 shrink-0 px-2.5"
                onClick={() => {
                  const next = normalizeHex(customColor);
                  if (next) applyTextStyle({ color: next });
                  else toast.error("Enter a hex colour like #C24F22.");
                }}
              >
                Apply
              </Button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => applyTextStyle({ color: null })}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-line py-1.5 text-[11px] text-ink-soft hover:bg-surface-2"
          >
            <X className="size-3" /> Reset color
          </button>
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            title="Highlight"
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink",
              editor.isActive("highlight") && "bg-ink/[0.08] text-ink",
            )}
          >
            <Highlighter className="size-3.5" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[190px]">
          <p className="px-1 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
            Highlighter
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {HIGHLIGHT_COLORS.map((color) => (
              <button
                key={color.value}
                type="button"
                title={color.name}
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .toggleHighlight({ color: color.value })
                    .run()
                }
                className="h-6 rounded-md border border-ink/10 transition-transform hover:scale-105"
                style={{ backgroundColor: color.value }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => editor.chain().focus().unsetHighlight().run()}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-line py-1.5 text-[11px] text-ink-soft hover:bg-surface-2"
          >
            <X className="size-3" /> Remove highlight
          </button>
        </PopoverContent>
      </Popover>

      <Divider />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <TriggerButton title="Alignment">
            <AlignIcon className="size-3.5" />
            <ChevronDown className="size-2.5 text-muted" />
          </TriggerButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {ALIGNMENTS.map((item) => (
            <DropdownMenuItem
              key={item.value}
              onSelect={() =>
                editor.chain().focus().setTextAlign(item.value).run()
              }
            >
              <item.icon />
              {item.label}
              {editor.isActive({ textAlign: item.value }) && (
                <Check className="ml-auto size-3.5 text-accent" />
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <ToolbarButton
        label="Decrease indent (⌘[)"
        disabled={indentLevel <= 0}
        onClick={() => editor.chain().focus().outdent().run()}
      >
        <IndentDecrease className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        label="Increase indent (⌘])"
        onClick={() => editor.chain().focus().indent().run()}
      >
        <IndentIncrease className="size-3.5" />
      </ToolbarButton>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <TriggerButton title="Line spacing" className="w-[48px] justify-between">
            <span className="tabular-nums">{activeLineHeight || "1.8"}</span>
            <ChevronDown className="size-2.5 text-muted" />
          </TriggerButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-44">
          <DropdownMenuLabel>Line spacing</DropdownMenuLabel>
          <DropdownMenuItem
            onSelect={() => editor.chain().focus().setLineHeight(null).run()}
          >
            Default
            {!activeLineHeight && <Check className="ml-auto size-3.5 text-accent" />}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {LINE_HEIGHTS.map((option) => (
            <DropdownMenuItem
              key={option.value}
              onSelect={() =>
                editor.chain().focus().setLineHeight(option.value).run()
              }
            >
              <span className="w-8 tabular-nums">{option.value}</span>
              <span className="text-[10px] text-muted">{option.label}</span>
              {activeLineHeight === option.value && (
                <Check className="ml-auto size-3.5 text-accent" />
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <TriggerButton title="Lists">
            <List className="size-3.5" />
            <ChevronDown className="size-2.5 text-muted" />
          </TriggerButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem
            onSelect={() => applyList("bulletList")}
          >
            <List /> Bullet list
            {editor.isActive("bulletList") && (
              <Check className="ml-auto size-3.5 text-accent" />
            )}
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => applyList("orderedList")}
          >
            <ListOrdered /> Numbered list
            {editor.isActive("orderedList") && (
              <Check className="ml-auto size-3.5 text-accent" />
            )}
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => applyList("taskList")}
          >
            <ListChecks /> Checklist
            {editor.isActive("taskList") && (
              <Check className="ml-auto size-3.5 text-accent" />
            )}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Divider />

      <Popover open={linkOpen} onOpenChange={setLinkOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            title="Add link"
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink",
              editor.isActive("link") && "bg-ink/[0.08] text-ink",
            )}
          >
            <Link2 className="size-3.5" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[310px]">
          <p className="px-1 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
            Link
          </p>
          {editor.isActive("link") && activeHref && (
            <div className="mb-2.5 rounded-lg border border-line bg-surface-2/70 px-2.5 py-2">
              <p className="truncate text-[11.5px] font-medium text-ink">
                {(() => {
                  try {
                    const url = new URL(activeHref, window.location.origin);
                    return url.hostname.replace(/^www\./, "") || activeHref;
                  } catch {
                    return activeHref;
                  }
                })()}
              </p>
              <p className="truncate text-[10px] text-muted">{activeHref}</p>
            </div>
          )}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              applyLink();
            }}
            className="flex gap-1.5"
          >
            <Input
              autoFocus
              value={linkUrl}
              onChange={(event) => setLinkUrl(event.target.value)}
              placeholder="https://example.com"
              className="h-8 text-[12px]"
            />
            <Button type="submit" size="sm" className="h-8 shrink-0 px-2.5">
              Apply
            </Button>
          </form>
          <p className="mt-2 px-1 text-[10px] leading-relaxed text-muted">
            {editor.isActive("link")
              ? "Edit the address, or select different text to retarget the link."
              : editor.state.selection.empty
                ? "Nothing selected — the address will be inserted as a link."
                : "The selected text will become a link."}
          </p>
          {editor.isActive("link") && (
            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
              {activeHref && (
                <a
                  href={activeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-md border border-line py-1.5 text-[11px] text-ink-soft transition-colors hover:border-accent/40 hover:bg-surface-2 hover:text-ink"
                >
                  <ExternalLink className="size-3" /> Visit
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!activeHref) return;
                  navigator.clipboard?.writeText(activeHref);
                  toast.success("Link copied.");
                }}
                className="flex items-center justify-center gap-1.5 rounded-md border border-line py-1.5 text-[11px] text-ink-soft transition-colors hover:border-accent/40 hover:bg-surface-2 hover:text-ink"
              >
                <Copy className="size-3" /> Copy
              </button>
              <button
                type="button"
                onClick={() => {
                  editor.chain().focus().extendMarkRange("link").unsetLink().run();
                  setLinkOpen(false);
                }}
                className="flex items-center justify-center gap-1.5 rounded-md border border-line py-1.5 text-[11px] text-ink-soft transition-colors hover:border-red-500/40 hover:bg-surface-2 hover:text-red-600"
              >
                <X className="size-3" /> Remove
              </button>
            </div>
          )}
        </PopoverContent>
      </Popover>

      <Popover open={imageOpen} onOpenChange={setImageOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            title="Insert image"
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink"
          >
            <ImageIcon className="size-3.5" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[290px]">
          <p className="px-1 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
            Insert image
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              insertImage(imageUrl.trim());
            }}
            className="flex gap-1.5"
          >
            <Input
              autoFocus
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
              placeholder="Paste an image URL"
              className="h-8 text-[12px]"
            />
            <Button type="submit" size="sm" className="h-8 shrink-0 px-2.5">
              Add
            </Button>
          </form>
          <div className="my-2 flex items-center gap-2 text-[9px] uppercase tracking-wider text-muted">
            <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
          </div>
          <input
            ref={imageFileRef}
            type="file"
            accept="image/*"
            onChange={handleImageFile}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => imageFileRef.current?.click()}
          >
            <Upload className="size-3.5" /> Upload from device
          </Button>
        </PopoverContent>
      </Popover>

      <Popover open={tableOpen} onOpenChange={setTableOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            title="Table"
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink",
              editor.isActive("table") && "bg-ink/[0.08] text-ink",
            )}
          >
            <Table2 className="size-3.5" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[284px]">
          <p className="px-1 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
            Insert table
          </p>
          <div className="px-1">
            <div className="mb-1.5 text-[11px] font-medium text-ink">
              {tableSize.rows} × {tableSize.cols}
            </div>
            <div className="grid w-fit gap-1" style={{ gridTemplateColumns: "repeat(10, 18px)" }}>
              {Array.from({ length: 8 }).map((_, row) =>
                Array.from({ length: 10 }).map((_, col) => {
                  const active =
                    row < tableSize.rows && col < tableSize.cols;
                  return (
                    <button
                      key={`${row}-${col}`}
                      type="button"
                      aria-label={`Insert ${row + 1} by ${col + 1} table`}
                      onMouseEnter={() =>
                        setTableSize({ rows: row + 1, cols: col + 1 })
                      }
                      onFocus={() =>
                        setTableSize({ rows: row + 1, cols: col + 1 })
                      }
                      onClick={() => {
                        editor
                          .chain()
                          .focus()
                          .insertTable({
                            rows: row + 1,
                            cols: col + 1,
                            withHeaderRow: true,
                          })
                          .run();
                        setTableOpen(false);
                      }}
                      className={cn(
                        "size-[18px] rounded-[3px] border transition-colors",
                        active
                          ? "border-accent/70 bg-accent/25"
                          : "border-line bg-surface-2 hover:border-accent/50",
                      )}
                    />
                  );
                }),
              )}
            </div>
            <p className="mt-2 text-[10px] text-muted">
              Hover the grid, then click to insert. Header row included.
            </p>
          </div>

          {editor.isActive("table") && (
            <>
              <div className="my-2.5 h-px bg-line" />
              <p className="px-1 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                Table tools
              </p>
              <div className="grid grid-cols-4 gap-1 px-1">
                {[
                  { label: "Row above", icon: BetweenHorizontalStart, run: () => editor.chain().focus().addRowBefore().run() },
                  { label: "Row below", icon: BetweenHorizontalEnd, run: () => editor.chain().focus().addRowAfter().run() },
                  { label: "Column left", icon: BetweenVerticalStart, run: () => editor.chain().focus().addColumnBefore().run() },
                  { label: "Column right", icon: BetweenVerticalEnd, run: () => editor.chain().focus().addColumnAfter().run() },
                  { label: "Merge cells", icon: Merge, run: () => editor.chain().focus().mergeCells().run() },
                  { label: "Split cell", icon: Split, run: () => editor.chain().focus().splitCell().run() },
                  { label: "Toggle header row", icon: PanelTop, run: () => editor.chain().focus().toggleHeaderRow().run() },
                  { label: "Delete table", icon: Trash2, run: () => editor.chain().focus().deleteTable().run(), danger: true },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    title={item.label}
                    aria-label={item.label}
                    onClick={item.run}
                    className={cn(
                      "flex h-8 items-center justify-center rounded-md border border-line text-ink-soft transition-colors hover:border-accent/40 hover:bg-surface-2 hover:text-ink",
                      item.danger && "hover:border-red-500/40 hover:text-red-600",
                    )}
                  >
                    <item.icon className="size-3.5" />
                  </button>
                ))}
              </div>
              <div className="mt-1 grid grid-cols-3 gap-1 px-1">
                <button
                  type="button"
                  onClick={() => editor.chain().focus().deleteRow().run()}
                  className="rounded-md border border-line py-1.5 text-[10px] text-ink-soft transition-colors hover:border-red-500/40 hover:text-red-600"
                >
                  Delete row
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().deleteColumn().run()}
                  className="rounded-md border border-line py-1.5 text-[10px] text-ink-soft transition-colors hover:border-red-500/40 hover:text-red-600"
                >
                  Delete column
                </button>
                <button
                  type="button"
                  onClick={() => editor.chain().focus().deleteTable().run()}
                  className="rounded-md border border-line py-1.5 text-[10px] text-ink-soft transition-colors hover:border-red-500/40 hover:text-red-600"
                >
                  Delete table
                </button>
              </div>

              <div className="mt-2.5 px-1">
                <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  <PaintBucket className="size-3" /> Cell fill
                </p>
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    title="No fill"
                    aria-label="No fill"
                    onClick={() =>
                      editor
                        .chain()
                        .focus()
                        .setCellAttribute("backgroundColor", null)
                        .run()
                    }
                    className="flex h-6 w-6 items-center justify-center rounded-md border border-line text-[9px] text-muted hover:bg-surface-2"
                  >
                    <X className="size-3" />
                  </button>
                  {HIGHLIGHT_COLORS.slice(0, 11).map((color) => (
                    <button
                      key={color.value}
                      type="button"
                      title={color.name}
                      aria-label={`Fill ${color.name}`}
                      onClick={() =>
                        editor
                          .chain()
                          .focus()
                          .setCellAttribute("backgroundColor", color.value)
                          .run()
                      }
                      className="size-6 rounded-md border border-ink/10 transition-transform hover:scale-110"
                      style={{ backgroundColor: color.value }}
                    />
                  ))}
                </div>
                <p className="mt-2 text-[10px] text-muted">
                  Select cell text to change its font with the toolbar above.
                </p>
              </div>
            </>
          )}
        </PopoverContent>
      </Popover>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <TriggerButton title="Insert shape">
            <Shapes className="size-3.5" />
          </TriggerButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuLabel>Insert shape</DropdownMenuLabel>
          {SHAPE_KINDS.map((shape) => (
            <DropdownMenuItem
              key={shape.value}
              onSelect={() =>
                editor
                  .chain()
                  .focus()
                  .insertShape({ kind: shape.value })
                  .run()
              }
            >
              <span
                className="size-5 shrink-0 rounded-[3px]"
                style={{
                  backgroundImage: `url("${shapeDataUri({
                    kind: shape.value,
                    width: 28,
                    height: 20,
                    fill: "#fbe7dd",
                    stroke: "#c24f22",
                    strokeWidth: 2,
                  })}")`,
                  backgroundSize: "contain",
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "center",
                }}
              />
              {shape.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <ToolbarButton
        label="Quote"
        active={editor.isActive("blockquote")}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      >
        <Quote className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        label="Code block"
        active={editor.isActive("codeBlock")}
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
      >
        <Code2 className="size-3.5" />
      </ToolbarButton>
      {editor.isActive("codeBlock") && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <TriggerButton title="Code language" className="text-[10px] text-muted">
              {codeLanguageLabel}
              <ChevronDown className="size-3" />
            </TriggerButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
            <DropdownMenuLabel>Language</DropdownMenuLabel>
            {CODE_LANGUAGES.map((language) => (
              <DropdownMenuItem
                key={language.label}
                onSelect={() =>
                  editor
                    .chain()
                    .focus()
                    .updateAttributes("codeBlock", { language: language.value })
                    .run()
                }
              >
                {language.label}
                {codeLanguage === language.value && (
                  <Check className="ml-auto size-3.5 text-accent" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <ToolbarButton
        label="Divider"
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
      >
        <Minus className="size-3.5" />
      </ToolbarButton>

      <Divider />

      <ToolbarButton
        label="Clear formatting"
        onClick={() =>
          editor.chain().focus().unsetAllMarks().clearNodes().run()
        }
      >
        <RemoveFormatting className="size-3.5" />
      </ToolbarButton>

      <ToolbarButton
        label="New page (⌘↵)"
        onClick={() => editor.chain().focus().setPageBreak().run()}
      >
        <SeparatorHorizontal className="size-3.5" />
      </ToolbarButton>

      <div className="ml-auto hidden shrink-0 items-center gap-1 pl-2 md:flex">
        <span className="rounded-full border border-line bg-surface px-2 py-1 text-[9px] font-medium text-muted">
          Auto-saved
        </span>
      </div>
      </div>

      {imageSelected && (
        <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-line bg-surface/90 px-2 py-1.5">
          <span className="px-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
            Image
          </span>
          <span className="mx-1 h-4 w-px bg-line" />
          <span className="px-1 text-[10px] text-muted">Width</span>
          {["25%", "50%", "75%", "100%"].map((width) => {
            const active =
              width === "100%" ? !imageAttrs.width : imageAttrs.width === width;
            return (
              <button
                key={width}
                type="button"
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .updateAttributes("image", {
                      width: width === "100%" ? null : width,
                    })
                    .run()
                }
                className={cn(
                  "rounded-md px-1.5 py-1 text-[10px] transition-colors hover:bg-ink/[0.06]",
                  active ? "bg-ink/[0.08] text-ink" : "text-ink-soft",
                )}
              >
                {width}
              </button>
            );
          })}
          <span className="mx-1 h-4 w-px bg-line" />
          <span className="px-1 text-[10px] text-muted">Align</span>
          {(
            [
              { value: "left", label: "Align left", Icon: AlignLeft },
              { value: "center", label: "Align center", Icon: AlignCenter },
              { value: "right", label: "Align right", Icon: AlignRight },
            ] as const
          ).map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              title={label}
              aria-label={label}
              onClick={() =>
                editor
                  .chain()
                  .focus()
                  .updateAttributes("image", { align: value })
                  .run()
              }
              className={cn(
                "flex size-6 items-center justify-center rounded-md transition-colors hover:bg-ink/[0.06]",
                (imageAttrs.align ?? "center") === value
                  ? "bg-ink/[0.08] text-ink"
                  : "text-ink-soft",
              )}
            >
              <Icon className="size-3.5" />
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-line" />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                title="Text wrapping"
                className="flex h-6 items-center gap-1 rounded-md px-1.5 text-[10px] text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink"
              >
                <WrapText className="size-3.5" />
                <span className="hidden sm:inline">
                  {IMAGE_WRAPS.find((item) => item.value === imageWrap)?.label ??
                    "In line with text"}
                </span>
                <ChevronDown className="size-2.5 text-muted" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel>Text wrapping</DropdownMenuLabel>
              {IMAGE_WRAPS.map(({ value, label, icon: Icon }) => (
                <DropdownMenuItem
                  key={value}
                  onSelect={() => {
                    const patch: Record<string, unknown> = { wrap: value };
                    if (value === "inline") {
                      patch.offsetX = null;
                      patch.offsetY = null;
                    }
                    editor.chain().focus().updateAttributes("image", patch).run();
                  }}
                >
                  <Icon />
                  {label}
                  {imageWrap === value && (
                    <Check className="ml-auto size-3.5 text-accent" />
                  )}
                </DropdownMenuItem>
              ))}
              {imageWrap === "behind" || imageWrap === "front" ? (
                <p className="px-2.5 pb-1 pt-1.5 text-[10px] leading-snug text-muted">
                  Drag the image in the page to move it freely.
                </p>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                title="Image border"
                className="flex h-6 items-center gap-1 rounded-md px-1.5 text-[10px] text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink"
              >
                <Square className="size-3.5" />
                <span className="hidden sm:inline">
                  {IMAGE_BORDERS.find((item) => item.value === imageBorder)?.label ??
                    "No border"}
                </span>
                <ChevronDown className="size-2.5 text-muted" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuLabel>Border</DropdownMenuLabel>
              {IMAGE_BORDERS.map(({ value, label }) => (
                <DropdownMenuItem
                  key={value}
                  onSelect={() =>
                    editor.chain().focus().updateAttributes("image", { border: value }).run()
                  }
                >
                  <span
                    className="size-4 rounded-sm"
                    style={{
                      border:
                        value === "none"
                          ? "1px dashed var(--line)"
                          : value === "thin"
                            ? "1px solid var(--ink-soft)"
                            : value === "medium"
                              ? "2px solid var(--ink-soft)"
                              : value === "thick"
                                ? "3px solid var(--ink-soft)"
                                : "1px solid var(--line)",
                      boxShadow:
                        value === "shadow" ? "0 4px 8px rgba(20,18,12,0.3)" : undefined,
                    }}
                  />
                  {label}
                  {imageBorder === value && (
                    <Check className="ml-auto size-3.5 text-accent" />
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <span className="mx-1 h-4 w-px bg-line" />
          <button
            type="button"
            title="Rotate left 90°"
            aria-label="Rotate image left 90 degrees"
            onClick={() =>
              editor
                .chain()
                .focus()
                .updateAttributes("image", {
                  rotation: ((imageRotation - 90) % 360 + 360) % 360,
                })
                .run()
            }
            className="flex size-6 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink"
          >
            <RotateCcw className="size-3.5" />
          </button>
          <button
            type="button"
            title="Rotate right 90°"
            aria-label="Rotate image right 90 degrees"
            onClick={() =>
              editor
                .chain()
                .focus()
                .updateAttributes("image", {
                  rotation: (imageRotation + 90) % 360,
                })
                .run()
            }
            className="flex size-6 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink"
          >
            <RotateCw className="size-3.5" />
          </button>
          <span className="mx-1 h-4 w-px bg-line" />
          <button
            type="button"
            onClick={() => editor.chain().focus().deleteSelection().run()}
            className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400"
          >
            <Trash2 className="size-3.5" /> Remove
          </button>
        </div>
      )}

      {shapeSelected && (
        <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-line bg-surface/90 px-2 py-1.5">
          <span className="px-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
            Shape
          </span>
          <span className="mx-1 h-4 w-px bg-line" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex h-6 items-center gap-1.5 rounded-md px-1.5 text-[10px] text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink"
              >
                <span
                  className="size-4"
                  style={{
                    backgroundImage: `url("${shapeDataUri({
                      kind: shapeAttrs.kind ?? "rectangle",
                      width: 24,
                      height: 18,
                      fill: shapeAttrs.fill ?? "#fbe7dd",
                      stroke: shapeAttrs.stroke ?? "#c24f22",
                      strokeWidth: Number(shapeAttrs.strokeWidth ?? 2),
                    })}")`,
                    backgroundSize: "contain",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "center",
                  }}
                />
                {SHAPE_KINDS.find((item) => item.value === shapeAttrs.kind)?.label ??
                  "Rectangle"}
                <ChevronDown className="size-2.5 text-muted" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-52">
              <DropdownMenuLabel>Shape</DropdownMenuLabel>
              {SHAPE_KINDS.map((shape) => (
                <DropdownMenuItem
                  key={shape.value}
                  onSelect={() =>
                    editor
                      .chain()
                      .focus()
                      .updateAttributes("shape", { kind: shape.value })
                      .run()
                  }
                >
                  <span
                    className="size-5"
                    style={{
                      backgroundImage: `url("${shapeDataUri({
                        kind: shape.value,
                        width: 28,
                        height: 20,
                        fill: shapeAttrs.fill ?? "#fbe7dd",
                        stroke: shapeAttrs.stroke ?? "#c24f22",
                        strokeWidth: Number(shapeAttrs.strokeWidth ?? 2),
                      })}")`,
                      backgroundSize: "contain",
                      backgroundRepeat: "no-repeat",
                      backgroundPosition: "center",
                    }}
                  />
                  {shape.label}
                  {shapeAttrs.kind === shape.value && (
                    <Check className="ml-auto size-3.5 text-accent" />
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <span className="mx-1 h-4 w-px bg-line" />
          <span className="px-1 text-[10px] text-muted">Fill</span>
          {TEXT_COLORS.slice(0, 7).map((color) => (
            <button
              key={`fill-${color.value}`}
              type="button"
              title={`Fill ${color.name}`}
              aria-label={`Fill ${color.name}`}
              onClick={() =>
                editor
                  .chain()
                  .focus()
                  .updateAttributes("shape", { fill: color.value })
                  .run()
              }
              className={cn(
                "size-4 rounded-[3px] border border-ink/10 transition-transform hover:scale-110",
                shapeAttrs.fill === color.value && "ring-2 ring-accent ring-offset-1",
              )}
              style={{ backgroundColor: color.value }}
            />
          ))}

          <span className="mx-1 h-4 w-px bg-line" />
          <span className="px-1 text-[10px] text-muted">Stroke</span>
          {TEXT_COLORS.slice(0, 7).map((color) => (
            <button
              key={`stroke-${color.value}`}
              type="button"
              title={`Stroke ${color.name}`}
              aria-label={`Stroke ${color.name}`}
              onClick={() =>
                editor
                  .chain()
                  .focus()
                  .updateAttributes("shape", { stroke: color.value })
                  .run()
              }
              className={cn(
                "size-4 rounded-full border border-ink/10 transition-transform hover:scale-110",
                shapeAttrs.stroke === color.value && "ring-2 ring-accent ring-offset-1",
              )}
              style={{ backgroundColor: color.value }}
            />
          ))}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="ml-1 flex h-6 items-center gap-1 rounded-md px-1.5 text-[10px] text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink"
              >
                {(shapeAttrs.strokeWidth ?? 2)}px
                <ChevronDown className="size-2.5 text-muted" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-36">
              <DropdownMenuLabel>Stroke width</DropdownMenuLabel>
              {[1, 2, 4, 6].map((width) => (
                <DropdownMenuItem
                  key={width}
                  onSelect={() =>
                    editor
                      .chain()
                      .focus()
                      .updateAttributes("shape", { strokeWidth: width })
                      .run()
                  }
                >
                  {width}px
                  {Number(shapeAttrs.strokeWidth ?? 2) === width && (
                    <Check className="ml-auto size-3.5 text-accent" />
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <span className="mx-1 h-4 w-px bg-line" />
          <span className="px-1 text-[10px] text-muted">Size</span>
          {[
            { label: "S", width: 150, height: 100 },
            { label: "M", width: 240, height: 150 },
            { label: "L", width: 360, height: 220 },
          ].map((size) => (
            <button
              key={size.label}
              type="button"
              onClick={() =>
                editor
                  .chain()
                  .focus()
                  .updateAttributes("shape", {
                    width: size.width,
                    height: size.height,
                  })
                  .run()
              }
              className="rounded-md px-1.5 py-1 text-[10px] text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink"
            >
              {size.label}
            </button>
          ))}

          <span className="mx-1 h-4 w-px bg-line" />
          <button
            type="button"
            title="Rotate shape left 90°"
            aria-label="Rotate shape left 90 degrees"
            onClick={() =>
              editor
                .chain()
                .focus()
                .updateAttributes("shape", {
                  rotation: ((Number(shapeAttrs.rotation ?? 0) - 90) % 360 + 360) % 360,
                })
                .run()
            }
            className="flex size-6 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink"
          >
            <RotateCcw className="size-3.5" />
          </button>
          <button
            type="button"
            title="Rotate shape right 90°"
            aria-label="Rotate shape right 90 degrees"
            onClick={() =>
              editor
                .chain()
                .focus()
                .updateAttributes("shape", {
                  rotation: (Number(shapeAttrs.rotation ?? 0) + 90) % 360,
                })
                .run()
            }
            className="flex size-6 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink"
          >
            <RotateCw className="size-3.5" />
          </button>

          <span className="mx-1 h-4 w-px bg-line" />
          {(
            [
              { value: "left", label: "Align shape left", Icon: AlignLeft },
              { value: "center", label: "Align shape center", Icon: AlignCenter },
              { value: "right", label: "Align shape right", Icon: AlignRight },
            ] as const
          ).map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              title={label}
              aria-label={label}
              onClick={() =>
                editor
                  .chain()
                  .focus()
                  .updateAttributes("shape", { align: value })
                  .run()
              }
              className={cn(
                "flex size-6 items-center justify-center rounded-md transition-colors hover:bg-ink/[0.06]",
                (shapeAttrs.align ?? "center") === value
                  ? "bg-ink/[0.08] text-ink"
                  : "text-ink-soft",
              )}
            >
              <Icon className="size-3.5" />
            </button>
          ))}

          <span className="mx-1 h-4 w-px bg-line" />
          <button
            type="button"
            onClick={() => editor.chain().focus().deleteSelection().run()}
            className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] text-red-600 transition-colors hover:bg-red-500/10 dark:text-red-400"
          >
            <Trash2 className="size-3.5" /> Remove
          </button>
        </div>
      )}
    </>
  );
}
