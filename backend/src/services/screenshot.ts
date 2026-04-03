import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs/promises';
import { prisma } from '../db';
import type { Screenshot } from '../../generated/prisma/client';

const SCREENSHOTS_DIR = path.join(__dirname, '..', '..', 'screenshots');

export async function takeScreenshot(appId: string, url: string): Promise<Screenshot> {
  await fs.mkdir(SCREENSHOTS_DIR, { recursive: true });

  const browser = await puppeteer.launch({
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
  });

  try {
    const page = await browser.newPage();

    await page.setViewport({ width: 1280, height: 900 });
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
    );
    await page.setExtraHTTPHeaders({ 'Accept-Language': 'en-US,en;q=0.9' });

    await page.goto(url, { waitUntil: 'networkidle2', timeout: 45000 });

    try {
      await page.waitForSelector('h1[itemprop="name"]', { timeout: 10000 });
    } catch {
      console.warn(`[screenshot] h1[itemprop="name"] not found on ${url} — proceeding anyway`);
    }

    const fileName = `${appId}_${Date.now()}.png`;
    const filePath = path.join(SCREENSHOTS_DIR, fileName);
    await page.screenshot({ path: filePath, fullPage: false });

    const record = await prisma.screenshot.create({
      data: { appId, fileName },
    });

    return record;
  } finally {
    await browser.close();
  }
}
