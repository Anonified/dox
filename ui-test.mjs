import { chromium } from "playwright";

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("CONSOLE: " + m.text().slice(0, 300)); });

const log = (...args) => console.log(...args);

await page.goto("http://localhost:3000/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Sign in as demo admin/i }).click();
await page.waitForURL("**/app", { timeout: 30000 });
log("login ok");

await page.getByRole("button", { name: /New document/i }).first().click();
await page.waitForURL(/\/app\/doc\//, { timeout: 30000 });
await page.waitForSelector(".ProseMirror", { timeout: 30000 });
log("new doc ok:", page.url());

const editor = page.locator(".ProseMirror");
await page.locator('input[aria-label="Document title"]').fill("Smoke test page");
await editor.click();
await page.keyboard.type("This is very really good. Its a test of the thing that we need to do. I think we can make it better and more clear for everyone.");
await page.keyboard.press("Control+A");

// formatting
await page.locator('button[title="Font family"]').click();
await page.getByRole("menuitem", { name: /^Lora$/ }).click();
await page.locator('button[title="Font size"]').click();
await page.getByRole("menuitem", { name: /^20/ }).click();
let style = await editor.locator("p span").first().getAttribute("style");
log("style after family+size:", style);
await page.locator('button[title="Text color"]').click();
await page.locator('button[title="Sage"]').click();
await page.keyboard.press("Escape");
style = await editor.locator("p span").first().getAttribute("style");
log("style after color:", style);

// autosave + reload
await page.waitForTimeout(1800);
await page.reload({ waitUntil: "networkidle" });
await page.waitForSelector(".ProseMirror");
await page.waitForTimeout(1500);
log("persisted text:", (await editor.innerText()).slice(0, 60));
log("persisted style:", await editor.locator("p span").first().getAttribute("style"));
log("title:", await page.locator('input[aria-label="Document title"]').inputValue());

// AI whole-document grammar edit
await editor.click();
await page.keyboard.press("Control+End");
const before = await editor.innerText();
const aiResp = page.waitForResponse((r) => r.url().includes("/ai") && r.request().method() === "POST", { timeout: 60000 });
await page.getByRole("button", { name: /Fix grammar/i }).click();
const resp = await aiResp;
log("ai status:", resp.status());
const aiJson = await resp.json().catch(() => null);
log("ai mode/ops:", aiJson?.mode, aiJson?.ops?.length, "| summary:", aiJson?.summary);
await page.waitForTimeout(3500);
const after = await editor.innerText();
log("text changed by AI:", before !== after);
log("after text:", after.slice(0, 90));
const aiErrors = await page.locator('[data-sonner-toast]').allInnerTexts();
log("toasts:", aiErrors);

// command palette
await page.keyboard.press("Control+k");
await page.waitForTimeout(400);
log("palette visible:", await page.getByPlaceholder(/Search actions|Ask Dox/i).or(page.locator("input")).first().isVisible().catch(() => false));
await page.keyboard.press("Escape");

// history dialog
await page.getByRole("button", { name: /Version history/i }).first().click();
await page.waitForTimeout(800);
const dialogText = await page.locator('[role="dialog"]').innerText().catch(() => "");
log("history dialog:", dialogText.replace(/\s+/g, " ").slice(0, 120));
await page.keyboard.press("Escape");

// export
const downloadPromise = page.waitForEvent("download", { timeout: 30000 });
await page.getByRole("button", { name: /Export and more/i }).click();
await page.getByRole("menuitem", { name: /Export as .docx/i }).click();
const download = await downloadPromise;
const path = "/tmp/" + download.suggestedFilename();
await download.saveAs(path);
log("downloaded:", download.suggestedFilename());

// dark mode screenshot
await page.getByRole("button", { name: /Account menu/i }).click();
await page.getByRole("menuitem", { name: /Toggle theme/i }).click();
await page.waitForTimeout(600);
await page.screenshot({ path: "/tmp/dox-editor-dark.png" });
await page.keyboard.press("Escape");

await page.screenshot({ path: "/tmp/dox-editor-light.png" });

// mobile view
const mobile = await context.newPage();
await mobile.setViewportSize({ width: 390, height: 844 });
await mobile.goto("http://localhost:3000/app", { waitUntil: "networkidle" });
await mobile.screenshot({ path: "/tmp/dox-mobile-dashboard.png", fullPage: false });
await mobile.goto("http://localhost:3000/app/doc/" + page.url().split("/").pop(), { waitUntil: "networkidle" });
await mobile.waitForTimeout(800);
await mobile.screenshot({ path: "/tmp/dox-mobile-editor.png", fullPage: false });

log("errors:", errors.length ? errors : "none");
await browser.close();
