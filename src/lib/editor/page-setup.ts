export type PageSetup = {
  marginTop: number;
  marginBottom: number;
  marginLeft: number;
  marginRight: number;
  header: string;
  footer: string;
  showHeader: boolean;
  showFooter: boolean;
  pageNumbers: boolean;
};

export const DEFAULT_PAGE_SETUP: PageSetup = {
  marginTop: 64,
  marginBottom: 64,
  marginLeft: 80,
  marginRight: 80,
  header: "",
  footer: "",
  showHeader: false,
  showFooter: false,
  pageNumbers: true,
};

export const MARGIN_PRESETS: Array<{
  label: string;
  hint: string;
  top: number;
  bottom: number;
  left: number;
  right: number;
}> = [
  { label: "Narrow", hint: "0.5 in", top: 48, bottom: 48, left: 48, right: 48 },
  { label: "Normal", hint: "1 in", top: 64, bottom: 64, left: 80, right: 80 },
  { label: "Relaxed", hint: "1.5 in", top: 96, bottom: 96, left: 112, right: 112 },
  { label: "Wide", hint: "2 in", top: 128, bottom: 128, left: 160, right: 160 },
];

export const PAGE_HEIGHT = 900;
export const PAGE_GAP = 26;

function storageKey(docId: string) {
  return `dox:page-setup:${docId}`;
}

export function loadPageSetup(docId: string): PageSetup {
  if (typeof window === "undefined") return DEFAULT_PAGE_SETUP;
  try {
    const raw = window.localStorage.getItem(storageKey(docId));
    if (!raw) return DEFAULT_PAGE_SETUP;
    const parsed = JSON.parse(raw) as Partial<PageSetup>;
    return {
      ...DEFAULT_PAGE_SETUP,
      ...parsed,
      marginTop: clampMargin(parsed.marginTop, DEFAULT_PAGE_SETUP.marginTop),
      marginBottom: clampMargin(parsed.marginBottom, DEFAULT_PAGE_SETUP.marginBottom),
      marginLeft: clampMargin(parsed.marginLeft, DEFAULT_PAGE_SETUP.marginLeft),
      marginRight: clampMargin(parsed.marginRight, DEFAULT_PAGE_SETUP.marginRight),
      header: typeof parsed.header === "string" ? parsed.header : "",
      footer: typeof parsed.footer === "string" ? parsed.footer : "",
      showHeader: Boolean(parsed.showHeader),
      showFooter: Boolean(parsed.showFooter),
      pageNumbers: parsed.pageNumbers !== false,
    };
  } catch {
    return DEFAULT_PAGE_SETUP;
  }
}

export function savePageSetup(docId: string, setup: PageSetup) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(docId), JSON.stringify(setup));
  } catch {
    // Storage can be unavailable in private modes; the editor still works.
  }
}

export function clampMargin(value: number | undefined, fallback: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(192, Math.max(24, Math.round(value)));
}

export function marginInInches(px: number) {
  return Math.round((px / 96) * 10) / 10;
}

export function inchesToMargin(inches: number) {
  return clampMargin(inches * 96, 64);
}

/** Page setup travels with an export request so downloads keep the editor's frame. */
export function pageSetupToSearchParams(setup: PageSetup): URLSearchParams {
  const params = new URLSearchParams();
  params.set("mt", String(clampMargin(setup.marginTop, DEFAULT_PAGE_SETUP.marginTop)));
  params.set("mb", String(clampMargin(setup.marginBottom, DEFAULT_PAGE_SETUP.marginBottom)));
  params.set("ml", String(clampMargin(setup.marginLeft, DEFAULT_PAGE_SETUP.marginLeft)));
  params.set("mr", String(clampMargin(setup.marginRight, DEFAULT_PAGE_SETUP.marginRight)));
  if (setup.header) params.set("header", setup.header);
  if (setup.footer) params.set("footer", setup.footer);
  params.set("showHeader", setup.showHeader ? "1" : "0");
  params.set("showFooter", setup.showFooter ? "1" : "0");
  params.set("pageNumbers", setup.pageNumbers ? "1" : "0");
  return params;
}

export function pageSetupFromSearchParams(params: URLSearchParams): PageSetup {
  const readNumber = (name: string, fallback: number) => {
    const raw = params.get(name);
    if (raw === null) return fallback;
    return clampMargin(Number(raw), fallback);
  };
  return {
    marginTop: readNumber("mt", DEFAULT_PAGE_SETUP.marginTop),
    marginBottom: readNumber("mb", DEFAULT_PAGE_SETUP.marginBottom),
    marginLeft: readNumber("ml", DEFAULT_PAGE_SETUP.marginLeft),
    marginRight: readNumber("mr", DEFAULT_PAGE_SETUP.marginRight),
    header: (params.get("header") ?? "").slice(0, 180),
    footer: (params.get("footer") ?? "").slice(0, 180),
    showHeader: params.get("showHeader") === "1",
    showFooter: params.get("showFooter") === "1",
    pageNumbers: params.get("pageNumbers") !== "0",
  };
}
