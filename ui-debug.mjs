import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
await page.goto("http://localhost:3000/login", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Sign in as demo admin/i }).click();
await page.waitForURL("**/app", { timeout: 30000 });
await page.waitForTimeout(1000);

// desktop AI panel
await page.goto("http://localhost:3000/app/doc/doc_clear_writing", { waitUntil: "networkidle" });
await page.waitForSelector(".ProseMirror");
await page.waitForTimeout(800);
console.log("ai btn label before:", await page.getByRole("button", { name: /Dox AI/i }).first().getAttribute("aria-label"));
await page.getByRole("button", { name: /Dox AI/i }).first().click();
await page.waitForTimeout(1000);
console.log("ai btn label after:", await page.getByRole("button", { name: /Dox AI/i }).first().getAttribute("aria-label"));
console.log("improve visible:", await page.getByRole("button", { name: /^Improve writing$/ }).isVisible());
await page.screenshot({ path: "/tmp/dox-desktop-ai-4.png" });

// invalid import
await page.goto("http://localhost:3000/app", { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.locator('input[type="file"]').first().setInputFiles({
  name: "bad.txt",
  mimeType: "text/plain",
  buffer: Buffer.from("not a docx"),
});
for (let i = 0; i < 10; i++) {
  await page.waitForTimeout(400);
  const t = await page.locator("[data-sonner-toast]").allInnerTexts();
  if (t.length) { console.log("bad import toast:", JSON.stringify(t)); break; }
  if (i === 9) console.log("bad import toast: none");
}
console.log("errors:", errors.length ? errors : "none");
await browser.close();
