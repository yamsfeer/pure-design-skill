import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { TASK_TYPES, ROOT, checkTaskTypeAssets, skillExists, templateAssets } from '../scripts/task-types.mjs';

test('候选表全部指向真实资产', () => {
  assert.deepEqual(checkTaskTypeAssets(), []);
});

test('每个候选模板都有种子或参考成品', () => {
  for (const [type, t] of Object.entries(TASK_TYPES)) {
    for (const id of t.templates) {
      const a = templateAssets(id);
      assert.ok(a.exists, `${type}: ${id} 不存在`);
      assert.ok(a.seed || a.example, `${type}: ${id} 既无种子也无 example`);
    }
  }
});

test('每个候选技能都存在', () => {
  for (const [type, t] of Object.entries(TASK_TYPES)) {
    for (const id of t.skills) assert.ok(skillExists(id), `${type}: ${id} 不存在`);
  }
});

test('catalog.md 与 assets/ 一致', () => {
  execFileSync(process.execPath, ['scripts/index.mjs', '--check'], { cwd: ROOT, stdio: 'pipe' });
});
