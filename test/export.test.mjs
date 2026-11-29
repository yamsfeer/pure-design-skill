import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { findChromium, loadPlaywright } from '../scripts/visual-check.mjs';
import { ROOT } from '../scripts/task-types.mjs';

const skip = !findChromium() || !loadPlaywright() ? '本机缺 Chromium/playwright-core，跳过' : false;

test('导出完整页面 PNG', { skip }, () => {
  const out = join(tmpdir(), `pd-export-${process.pid}.png`);
  const r = spawnSync(
    process.execPath,
    ['scripts/export-png.mjs', 'test/fixtures/clean.html', '-o', out, '--width', '390'],
    { cwd: ROOT, encoding: 'utf8' },
  );
  assert.equal(r.status, 0, r.stderr || r.stdout);
  assert.ok(existsSync(out), 'PNG 未生成');
  assert.ok(statSync(out).size > 1000, 'PNG 过小');
  rmSync(out, { force: true });
});
