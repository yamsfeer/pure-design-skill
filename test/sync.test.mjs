import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classify } from '../scripts/sync-upstream.mjs';

test('对比结果能分出新增 / 修改 / 删除 / 疑似改名', () => {
  const upstream = new Map([
    ['keep.md', '1'],
    ['changed.md', '2'],
    ['new.md', '9'],
    ['renamed-new.md', '7'],
  ]);
  const ours = new Map([
    ['keep.md', '1'],
    ['changed.md', '3'],
    ['old.md', '5'],
    ['renamed-old.md', '7'],
  ]);

  const d = classify(upstream, ours);
  assert.deepEqual(d.added, ['new.md']);
  assert.deepEqual(d.modified, ['changed.md']);
  assert.deepEqual(d.removed, ['old.md']);
  assert.deepEqual(d.renamed, [{ from: 'renamed-old.md', to: 'renamed-new.md' }]);
});

test('两边一致时没有差异', () => {
  const same = new Map([['a.md', '1'], ['b.md', '2']]);
  assert.deepEqual(classify(same, new Map(same)), { added: [], removed: [], modified: [], renamed: [] });
});
