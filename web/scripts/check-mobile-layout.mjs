import { chromium } from "playwright";

const BASE = process.env.STORE_URL ?? "http://localhost:5176";
const VIEWPORT = { width: 390, height: 844 };

async function checkPage(path, name) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: VIEWPORT });
  const errors = [];

  try {
    await page.goto(`${BASE}${path}`, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForSelector(".product-card", { timeout: 20000 });

    const metrics = await page.evaluate(() => {
      const cards = [...document.querySelectorAll(".product-card")].slice(0, 4);
      const grid = document.querySelector(".product-listing-grid");
      const gridCols = grid ? getComputedStyle(grid).gridTemplateColumns.split(" ").length : 0;

      return cards.map((card, i) => {
        const rect = card.getBoundingClientRect();
        const footer = card.querySelector(".product-card__footer");
        const footerBtns = footer ? footer.querySelectorAll("button").length : 0;
        const title = card.querySelector("h3")?.textContent?.trim() ?? "";
        const price = card.querySelector(".product-card__body p:last-of-type")?.textContent?.trim() ?? "";
        return { i, width: Math.round(rect.width), height: Math.round(rect.height), footerBtns, title: title.slice(0, 40), price, gridCols };
      });
    });

    const pageWidth = await page.evaluate(() => ({
      viewport: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      gridWidth: document.querySelector(".product-listing-grid")?.getBoundingClientRect().width,
    }));
    if (pageWidth.scrollWidth > pageWidth.viewport + 2) {
      errors.push(`${name}: horizontal overflow (scroll ${pageWidth.scrollWidth}px > viewport ${pageWidth.viewport}px)`);
    }
    if (pageWidth.gridWidth > pageWidth.viewport) {
      errors.push(`${name}: grid wider than viewport (${Math.round(pageWidth.gridWidth)}px)`);
    }

    for (const m of metrics) {
      if (m.footerBtns !== 2) errors.push(`${name} card ${m.i}: expected 2 footer buttons, got ${m.footerBtns}`);
      if (!m.title) errors.push(`${name} card ${m.i}: missing title`);
      if (!m.price) errors.push(`${name} card ${m.i}: missing price`);
      if (m.width > 220) errors.push(`${name} card ${m.i}: too wide for mobile (${m.width}px)`);
      if (m.width < 120) errors.push(`${name} card ${m.i}: too narrow (${m.width}px)`);
    }

    const rowHeights = await page.evaluate(() => {
      const cards = [...document.querySelectorAll(".product-card")].slice(0, 4);
      const rows = [];
      for (let i = 0; i < cards.length; i += 2) {
        const a = cards[i]?.getBoundingClientRect().height ?? 0;
        const b = cards[i + 1]?.getBoundingClientRect().height ?? 0;
        if (cards[i + 1]) rows.push({ row: i / 2, a: Math.round(a), b: Math.round(b), diff: Math.abs(a - b) });
      }
      return rows;
    });
    for (const row of rowHeights) {
      if (row.diff > 2) errors.push(`${name} row ${row.row}: uneven card heights (${row.a}px vs ${row.b}px)`);
    }

    const widths = metrics.map((m) => m.width);
    const widthSpread = Math.max(...widths) - Math.min(...widths);
    if (widthSpread > 2) errors.push(`${name}: uneven card widths (spread ${widthSpread}px)`);

    if (metrics[0]?.gridCols !== 2) {
      errors.push(`${name}: expected 2-column grid on mobile, got ${metrics[0]?.gridCols}`);
    }

    await page.screenshot({ path: `/tmp/alladin-mobile-${name}.png`, fullPage: false });
    console.log(`OK ${name}:`, JSON.stringify(metrics, null, 2));
  } catch (e) {
    errors.push(`${name}: ${e.message}`);
  } finally {
    await browser.close();
  }

  return errors;
}

const allErrors = [];
allErrors.push(...(await checkPage("/", "home")));
allErrors.push(...(await checkPage("/products", "products")));

if (allErrors.length) {
  console.error("MOBILE LAYOUT CHECK FAILED:");
  for (const err of allErrors) console.error(" -", err);
  process.exit(1);
}

console.log("Mobile layout check passed.");
