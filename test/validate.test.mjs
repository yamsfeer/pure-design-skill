import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../scripts/task-types.mjs';

const page = (body) =>
  `<!doctype html><html><head><title>x</title></head><body>${body}${'<p>内容</p>'.repeat(12)}</body></html>`;

const run = (html) => {
  const dir = mkdtempSync(join(tmpdir(), 'pd-validate-'));
  const file = join(dir, 'x.html');
  writeFileSync(file, html);
  const r = spawnSync(process.execPath, ['scripts/validate.mjs', file], { cwd: ROOT, encoding: 'utf8' });
  rmSync(dir, { recursive: true, force: true });
  return r;
};

test('内联 base64 图片通过', () => {
  const r = run(page('<img src="data:image/png;base64,iVBORw0KGgo=" alt="x">'));
  assert.equal(r.status, 0, r.stdout);
});

test('外部图片 URL 被拦下', () => {
  const r = run(page('<img src="https://example.com/a.png" alt="x">'));
  assert.equal(r.status, 1, r.stdout);
});

test('CSS 外链背景被拦下', () => {
  const r = run(page('<div style="background:url(https://example.com/a.png)"></div>'));
  assert.equal(r.status, 1, r.stdout);
});
