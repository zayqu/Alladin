import { chromium } from "playwright";
import { createServer } from "http";
import { readFileSync, existsSync, mkdirSync } from "fs";
import { join, extname, dirname } from "path";
import { fileURLToPath } from "url";

const WEB_DIR = "/tmp/alladin-play-screenshots";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const MOBILE_DIR = join(SCRIPT_DIR, "..");
const OUT_DIR = join(MOBILE_DIR, "assets/play-store-screenshots");

const MIME = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".ttf": "font/ttf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function serveStatic(port) {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      let path = req.url.split("?")[0];
      if (path === "/") path = "/index.html";
      const file = join(WEB_DIR, path);
      if (!existsSync(file) || !file.startsWith(WEB_DIR)) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = extname(file);
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      res.end(readFileSync(file));
    });
    server.listen(port, () => resolve(server));
  });
}

const VIEWPORTS = {
  phone: { width: 1080, height: 2400, name: "phone-01-home" },
  phone2: { width: 1080, height: 2400, name: "phone-02-shop" },
  tablet7: { width: 1200, height: 1920, name: "tablet-7in-01-home" },
  tablet10: { width: 1600, height: 2560, name: "tablet-10in-01-home" },
};

async function waitForApp(page) {
  await page.goto("http://127.0.0.1:4177/", { waitUntil: "networkidle", timeout: 90000 });
  await page.waitForTimeout(4000);
}

async function capture(page, filename) {
  const path = join(OUT_DIR, filename);
  await page.screenshot({ path, type: "png" });
  console.log("saved", path);
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const server = await serveStatic(4177);
  const browser = await chromium.launch();

  try {
    // Phone — home
    {
      const ctx = await browser.newContext({
        viewport: { width: VIEWPORTS.phone.width, height: VIEWPORTS.phone.height },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
      });
      const page = await ctx.newPage();
      await waitForApp(page);
      await capture(page, "phone-01-home.png");
      await ctx.close();
    }

    // Phone — try shop tab via bottom nav tap (approx coords for 1080x2400)
    {
      const ctx = await browser.newContext({
        viewport: { width: 1080, height: 2400 },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
      });
      const page = await ctx.newPage();
      await waitForApp(page);
      await page.mouse.click(324, 2320);
      await page.waitForTimeout(3000);
      await capture(page, "phone-02-shop.png");
      await ctx.close();
    }

    // Phone — categories
    {
      const ctx = await browser.newContext({
        viewport: { width: 1080, height: 2400 },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
      });
      const page = await ctx.newPage();
      await waitForApp(page);
      await page.mouse.click(540, 2320);
      await page.waitForTimeout(3000);
      await capture(page, "phone-03-categories.png");
      await ctx.close();
    }

    // Phone — cart
    {
      const ctx = await browser.newContext({
        viewport: { width: 1080, height: 2400 },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true,
      });
      const page = await ctx.newPage();
      await waitForApp(page);
      await page.mouse.click(756, 2320);
      await page.waitForTimeout(3000);
      await capture(page, "phone-04-cart.png");
      await ctx.close();
    }

    // 7-inch tablet
    {
      const ctx = await browser.newContext({
        viewport: { width: VIEWPORTS.tablet7.width, height: VIEWPORTS.tablet7.height },
        deviceScaleFactor: 1,
      });
      const page = await ctx.newPage();
      await waitForApp(page);
      await capture(page, "tablet-7in-01-home.png");
      await page.mouse.click(400, 1860);
      await page.waitForTimeout(3000);
      await capture(page, "tablet-7in-02-shop.png");
      await ctx.close();
    }

    // 10-inch tablet
    {
      const ctx = await browser.newContext({
        viewport: { width: VIEWPORTS.tablet10.width, height: VIEWPORTS.tablet10.height },
        deviceScaleFactor: 1,
      });
      const page = await ctx.newPage();
      await waitForApp(page);
      await capture(page, "tablet-10in-01-home.png");
      await page.mouse.click(533, 2480);
      await page.waitForTimeout(3000);
      await capture(page, "tablet-10in-02-shop.png");
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
