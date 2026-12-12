// Renders scripts/og-card.html to public/og.png (the link preview on LinkedIn, WhatsApp, X).
// Usage: node scripts/og-card.mjs
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const html = fileURLToPath(new URL('./og-card.html', import.meta.url));
const out = fileURLToPath(new URL('../public/og.png', import.meta.url));
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`file://${html}`);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();
console.log(out);
