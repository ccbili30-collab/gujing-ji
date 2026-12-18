import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const root = process.cwd();
const outDir = path.join(root, "out");
fs.mkdirSync(outDir, { recursive: true });

const htmlPath = path.join(root, "古镜记-长乐坡夜宿.html");
if (!fs.existsSync(htmlPath)) {
  console.error("Single-file HTML missing. Run npm run build first.");
  process.exit(1);
}

const browsers = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];
const executablePath = browsers.find((p) => fs.existsSync(p));
if (!executablePath) {
  console.error("No Chromium/Edge executable found.");
  process.exit(1);
}

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});

const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on("pageerror", (err) => errors.push(`PAGEERROR: ${err.message}`));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(`CONSOLE_ERROR: ${msg.text()}`);
});

await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
await page.waitForTimeout(900);
await page.screenshot({ path: path.join(outDir, "01-splash.png") });

// Explore courtyard
await page.evaluate(() => window.__GUJING__.startExplore());
await page.waitForTimeout(700);
await page.screenshot({ path: path.join(outDir, "02-explore.png") });

// Real-time golden mirror beam sweep onto West Wing Yingwu
await page.evaluate(() => window.__GUJING__.demoMirrorSweep());
await page.waitForTimeout(350);
await page.screenshot({ path: path.join(outDir, "03-mirror.png") });

// Dialogue with Yingwu (pixel portrait + vernacular Chinese choices)
await page.evaluate(() => window.__GUJING__.demoDialogue());
await page.waitForTimeout(350);
await page.screenshot({ path: path.join(outDir, "05-dialogue.png") });

// Transformed Huashan Fox Demon + Hovering Ancient Mirror + Turn-based Combat HUD
await page.evaluate(() => window.__GUJING__.demoCombat());
await page.waitForTimeout(350);
const stats = await page.evaluate(() => window.__GUJING__.getStats());
await page.screenshot({ path: path.join(outDir, "04-combat.png") });

await browser.close();

console.log("Render verification stats:", JSON.stringify(stats));
if (errors.length > 0) {
  console.error("Browser errors detected:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Screenshots saved in:", outDir);
