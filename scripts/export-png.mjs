#!/usr/bin/env node
/**
 * scripts/export-png.mjs — 把设计稿截成 PNG 预览图
 *
 * 用本机 Chromium 打开自包含 HTML，按指定宽度截完整页面。
 * 给 agent 用：生成完设计后跑一次，把 PNG 贴给用户看；用户要交互再打开 HTML。
 *
 * 用法: node scripts/export-png.mjs <file.html> [-o out.png] [--width 1440] [--viewport]
 * 默认: 输出同目录同名 .png，宽度 1440，截完整页面。
 */
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findChromium, loadPlaywright } from './visual-check.mjs';

function argValue(name) {
  const i = process.argv.indexOf(name);
  return i === -1 ? null : process.argv[i + 1];
}

const file = process.argv.slice(2).find((a) => !a.startsWith('-') && a !== argValue('-o') && a !== argValue('--width'));
if (!file) {
  console.error('用法: node scripts/export-png.mjs <file.html> [-o out.png] [--width 1440] [--viewport]');
  process.exit(2);
}
if (!existsSync(file)) {
  console.error(`✗ 文件不存在: ${file}`);
  process.exit(1);
}

const width = Number(argValue('--width') || 1440);
if (!Number.isFinite(width) || width < 200) {
  console.error(`✗ 宽度不合法: ${argValue('--width')}`);
  process.exit(2);
}

const out = resolve(
  argValue('-o') || argValue('--out') || join(dirname(file), basename(file, extname(file)) + '.png'),
);

const pw = loadPlaywright();
if (!pw) {
  console.error('✗ 未找到 playwright-core；装一份或设 PURE_DESIGN_CHROME，再试。');
  process.exit(1);
}
const executablePath = findChromium();
if (!executablePath) {
  console.error('✗ 未找到本机 Chromium；设 PURE_DESIGN_CHROME 指向 chrome 可启用。');
  process.exit(1);
}

const fullPage = !process.argv.includes('--viewport');
let browser;
try {
  browser = await pw.chromium.launch({ executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(resolve(file)).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts?.ready);
  mkdirSync(dirname(out), { recursive: true });
  await page.screenshot({ path: out, fullPage });
} catch (e) {
  console.error(`✗ 截图失败: ${e.message}`);
  process.exit(1);
} finally {
  await browser?.close();
}

console.log(`✓ 预览图: ${out}（${width}px，${fullPage ? '完整页面' : '视口'}，${statSync(out).size} 字节）`);
