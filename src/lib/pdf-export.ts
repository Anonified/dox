import puppeteer, { type Browser } from "puppeteer";
import { buildStandaloneHtml } from "./export-formats";
import type { PageSetup } from "./editor/page-setup";
import { DEFAULT_PAGE_SETUP } from "./editor/page-setup";

let browserPromise: Promise<Browser> | null = null;

function getBrowser() {
  if (!browserPromise) {
    browserPromise = puppeteer.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--font-render-hinting=none",
      ],
    });
    browserPromise.catch(() => {
      browserPromise = null;
    });
  }
  return browserPromise;
}

function escapeTemplate(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Renders the exact same HTML that the editor exports, then lets Chromium turn
 * it into a real PDF. Using the print engine means page breaks, tables, images,
 * task lists and text styles all keep their editor layout.
 */
export async function buildPdf(
  title: string,
  content: string,
  pageSetup: PageSetup = DEFAULT_PAGE_SETUP,
): Promise<Buffer> {
  const html = buildStandaloneHtml(title, content, { pageSetup, forPdf: true });
  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    await page.setContent(html, { waitUntil: "load", timeout: 30_000 });
    await page.evaluate(async () => {
      if (document.fonts?.ready) await document.fonts.ready;
    });

    const showHeader = pageSetup.showHeader;
    const showFooter = pageSetup.showFooter;
    const showPages = pageSetup.pageNumbers;
    const marginLeft = Math.max(0, pageSetup.marginLeft);
    const marginRight = Math.max(0, pageSetup.marginRight);
    const showChrome = showHeader || showFooter || showPages;

    const headerTemplate = showHeader
      ? `<div style="width:100%;box-sizing:border-box;padding:0 ${marginLeft}px;font-family:Georgia,'Times New Roman',serif;font-size:9px;letter-spacing:0.12em;text-transform:uppercase;color:#827b6d;display:flex;align-items:flex-end;justify-content:space-between;border-bottom:1px solid #e4dfd3;padding-bottom:6px;margin:0 ${marginRight}px 0 0;">${escapeTemplate(pageSetup.header)}</div>`
      : "<span></span>";

    const footerParts: string[] = [];
    footerParts.push(
      `<span style="flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:12px;">${showFooter ? escapeTemplate(pageSetup.footer) : ""}</span>`,
    );
    if (showPages) {
      footerParts.push(
        `<span style="flex:0 0 auto;">Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>`,
      );
    }
    const footerTemplate = showChrome
      ? `<div style="width:100%;box-sizing:border-box;padding:6px ${marginRight}px 14px ${marginLeft}px;font-family:Georgia,'Times New Roman',serif;font-size:9px;color:#827b6d;display:flex;align-items:flex-start;justify-content:space-between;border-top:1px solid #e4dfd3;">${footerParts.join("")}</div>`
      : "<span></span>";

    const pdf = await page.pdf({
      width: `${900 / 96}in`,
      height: `${900 / 96}in`,
      printBackground: true,
      displayHeaderFooter: showChrome,
      headerTemplate,
      footerTemplate,
    });

    return Buffer.from(pdf);
  } finally {
    await page.close().catch(() => undefined);
  }
}
