export type EditorFont = {
  label: string;
  value: string;
  group: "Serif" | "Sans" | "Mono" | "System";
};

export const EDITOR_FONTS: EditorFont[] = [
  { label: "Source Serif", value: "var(--font-source-serif), Georgia, serif", group: "Serif" },
  { label: "Lora", value: "var(--font-lora), Georgia, serif", group: "Serif" },
  { label: "Playfair Display", value: "var(--font-playfair), Georgia, serif", group: "Serif" },
  { label: "Merriweather", value: "var(--font-merriweather), Georgia, serif", group: "Serif" },
  { label: "EB Garamond", value: "var(--font-eb-garamond), Garamond, Georgia, serif", group: "Serif" },
  {
    label: "Libre Baskerville",
    value: "var(--font-libre-baskerville), Baskerville, Georgia, serif",
    group: "Serif",
  },
  { label: "Crimson Pro", value: "var(--font-crimson-pro), Georgia, serif", group: "Serif" },
  { label: "Fraunces", value: "var(--font-fraunces), Georgia, serif", group: "Serif" },
  { label: "Inter", value: "var(--font-inter), system-ui, sans-serif", group: "Sans" },
  { label: "DM Sans", value: "var(--font-dm-sans), system-ui, sans-serif", group: "Sans" },
  { label: "Manrope", value: "var(--font-manrope), system-ui, sans-serif", group: "Sans" },
  {
    label: "Plus Jakarta Sans",
    value: "var(--font-jakarta), system-ui, sans-serif",
    group: "Sans",
  },
  { label: "JetBrains Mono", value: "var(--font-jetbrains), ui-monospace, monospace", group: "Mono" },
  { label: "IBM Plex Mono", value: "var(--font-plex-mono), ui-monospace, monospace", group: "Mono" },
  { label: "Georgia", value: "Georgia, 'Times New Roman', serif", group: "System" },
  { label: "Times New Roman", value: "'Times New Roman', Times, serif", group: "System" },
  { label: "Arial", value: "Arial, Helvetica, sans-serif", group: "System" },
  { label: "Courier New", value: "'Courier New', Courier, monospace", group: "System" },
];

export const FONT_SIZES = [
  "12px",
  "13px",
  "14px",
  "15px",
  "16px",
  "17.5px",
  "18px",
  "20px",
  "22px",
  "24px",
  "28px",
  "32px",
  "40px",
  "48px",
];

export const TEXT_COLORS = [
  { name: "Ink", value: "#191813" },
  { name: "Graphite", value: "#575349" },
  { name: "Slate", value: "#5B6472" },
  { name: "Stone", value: "#8C8678" },
  { name: "Red", value: "#C23B2A" },
  { name: "Persimmon", value: "#EF5B2A" },
  { name: "Amber", value: "#B7791F" },
  { name: "Olive", value: "#5F6B2E" },
  { name: "Sage", value: "#3D6A54" },
  { name: "Teal", value: "#2F6F6B" },
  { name: "Blue", value: "#2F55B8" },
  { name: "Indigo", value: "#4A3F9E" },
  { name: "Plum", value: "#7A3F7A" },
  { name: "Rose", value: "#B14D6E" },
  { name: "Brown", value: "#7A5433" },
  { name: "White", value: "#FFFFFF" },
];

export const HIGHLIGHT_COLORS = [
  { name: "Butter", value: "#FDE9A9" },
  { name: "Peach", value: "#FCD8C5" },
  { name: "Sage", value: "#DCEBDD" },
  { name: "Sky", value: "#D8E6F5" },
  { name: "Lilac", value: "#E6DDF4" },
  { name: "Rose", value: "#F6D9E1" },
  { name: "Sand", value: "#EEE6D2" },
  { name: "Mint", value: "#D2EFE6" },
];
