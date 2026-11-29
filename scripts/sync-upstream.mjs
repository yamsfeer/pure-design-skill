#!/usr/bin/env node
/**
 * scripts/sync-upstream.mjs — 对比上游 OpenDesign 资产与本地 assets/
 *
 * 这是一个维护脚本，不是 CLI 产品：不装 bin、不参与生成流程。
 * 维护者（或 agent）在更新资产时手动跑；默认只读，--apply 才写文件。
 *
 * 用法:
 *   node scripts/sync-upstream.mjs [--upstream ~/od-src] [--ref HEAD] [--json]
 *   node scripts/sync-upstream.mjs --apply [--prune]
 *
 * 判定方式: Git 的 blob SHA 是文件内容的精确哈希（sha1/sha256），不是模糊摘要。
 * 同路径同 SHA = 内容相同；同 SHA 不同路径 = 疑似改名；SHA 不同 = 内容变了。
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIRS = ['skills', 'design-systems', 'design-templates', 'craft', 'prompt-templates'];

function argValue(name) {
  const i = process.argv.indexOf(name);
  return i === -1 ? null : process.argv[i + 1];
}

function git(cwd, argv, opts = {}) {
  return execFileSync('git', ['-C', cwd, ...argv], { maxBuffer: 64 * 1024 * 1024, ...opts });
}

/* 读某一棵树下的 path → blob SHA。路径过滤在 Git 层完成，不扫工作区。 */
function treeMap(cwd, ref, path) {
  const out = git(cwd, ['ls-tree', '-r', '-z', ref, '--', path], { encoding: 'utf8' });
  const map = new Map();
  for (const rec of out.split('\0')) {
    if (!rec) continue;
    const tab = rec.indexOf('\t');
    if (tab === -1) continue;
    const [, type, sha] = rec.slice(0, tab).split(' ');
    if (type !== 'blob') continue;
    map.set(rec.slice(tab + 1), sha);
  }
  return map;
}

function stripPrefix(map, prefix) {
  const out = new Map();
  for (const [path, sha] of map) {
    if (path === prefix || !path.startsWith(prefix + '/')) continue;
    out.set(path.slice(prefix.length + 1), sha);
  }
  return out;
}

/* 纯函数：对比两份 path → sha 表，输出新增/修改/删除/疑似改名。 */
export function classify(upstream, ours) {
  const modified = [];
  const upstreamOnly = [];
  const oursOnly = [];

  for (const [path, sha] of upstream) {
    if (!ours.has(path)) upstreamOnly.push([path, sha]);
    else if (ours.get(path) !== sha) modified.push(path);
  }
  for (const [path, sha] of ours) {
    if (!upstream.has(path)) oursOnly.push([path, sha]);
  }

  // 同内容、不同路径：多半是改名（Open Design → OpenDesign 这类）
  const oursBySha = new Map();
  for (const [path, sha] of oursOnly) {
    if (!oursBySha.has(sha)) oursBySha.set(sha, []);
    oursBySha.get(sha).push(path);
  }

  const renamed = [];
  const added = [];
  const usedOld = new Set();
  for (const [path, sha] of upstreamOnly) {
    const from = (oursBySha.get(sha) || []).find((p) => !usedOld.has(p));
    if (from !== undefined) {
      renamed.push({ from, to: path });
      usedOld.add(from);
    } else {
      added.push(path);
    }
  }

  const removed = oursOnly.map(([path]) => path).filter((path) => !usedOld.has(path));

  return { added, removed, modified, renamed };
}

function usage() {
  console.error('用法: node scripts/sync-upstream.mjs [--upstream ~/od-src] [--ref HEAD] [--json] [--apply] [--prune]');
  process.exit(2);
}

function main() {
  const upstream = resolve(
    argValue('--upstream') || process.env.PURE_DESIGN_UPSTREAM || join(homedir(), 'od-src'),
  );
  const ref = argValue('--ref') || 'HEAD';
  const json = process.argv.includes('--json');
  const apply = process.argv.includes('--apply');
  const prune = process.argv.includes('--prune');

  if (!existsSync(upstream)) {
    console.error(`✗ 上游目录不存在: ${upstream}\n  先 clone: git clone https://github.com/nexu-io/open-design.git ~/od-src`);
    process.exit(1);
  }
  let commit;
  try {
    commit = git(upstream, ['rev-parse', '--short', ref], { encoding: 'utf8' }).trim();
  } catch {
    console.error(`✗ 上游 ref 无效: ${ref}`);
    process.exit(1);
  }

  const report = {};
  const totals = { added: 0, modified: 0, removed: 0, renamed: 0 };
  for (const dir of DIRS) {
    const up = stripPrefix(treeMap(upstream, ref, dir), dir);
    const ours = stripPrefix(treeMap(ROOT, 'HEAD', `assets/${dir}`), `assets/${dir}`);
    const diff = classify(up, ours);
    report[dir] = diff;
    for (const k of Object.keys(totals)) totals[k] += diff[k].length;
  }

  if (json) {
    console.log(JSON.stringify({ upstream, ref, commit, dirs: report, totals }, null, 2));
  } else {
    console.log(`上游 ${upstream} @ ${commit}（ref: ${ref}）\n`);
    console.log('目录                 新增  修改  删除  改名');
    for (const dir of DIRS) {
      const d = report[dir];
      console.log(
        `${dir.padEnd(18)} ${String(d.added.length).padStart(4)} ${String(d.modified.length).padStart(5)} ${String(d.removed.length).padStart(5)} ${String(d.renamed.length).padStart(5)}`,
      );
    }
    console.log(
      `${'合计'.padEnd(17)} ${String(totals.added).padStart(4)} ${String(totals.modified).padStart(5)} ${String(totals.removed).padStart(5)} ${String(totals.renamed).padStart(5)}`,
    );
    const sample = [
      ...report.skills?.added.slice(0, 8).map((p) => `  + skills/${p}`),
      ...report['design-systems']?.added.slice(0, 8).map((p) => `  + design-systems/${p}`),
      ...report['design-templates']?.added.slice(0, 8).map((p) => `  + design-templates/${p}`),
      ...report.skills?.renamed.slice(0, 4).map((r) => `  ~ skills/${r.from} → ${r.to}`),
    ];
    if (sample.length) console.log('\n示例:\n' + sample.join('\n'));
    if (totals.modified) console.log('\n提示: 修改项包含上游内容更新；用 --json 看完整清单。');
  }

  if (!apply) {
    if (!json) console.log('\n只读报告。要写入: 加 --apply（建议先 --json 审查清单）；--prune 才会删除上游已移除的文件。');
    return;
  }

  const dirty = git(ROOT, ['status', '--porcelain', '--', 'assets'], { encoding: 'utf8' }).trim();
  if (dirty) {
    console.error('✗ assets/ 有未提交改动，先提交或清理，再 --apply。');
    process.exit(1);
  }

  let copied = 0;
  let deleted = 0;
  for (const dir of DIRS) {
    const d = report[dir];
    for (const path of [...d.added, ...d.modified]) {
      const content = git(upstream, ['show', `${ref}:${dir}/${path}`], { encoding: 'buffer' });
      const target = join(ROOT, 'assets', dir, path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, content);
      copied += 1;
    }
    if (prune) {
      for (const path of d.removed) {
        unlinkSync(join(ROOT, 'assets', dir, path));
        deleted += 1;
      }
      for (const r of d.renamed) {
        unlinkSync(join(ROOT, 'assets', dir, r.from));
        deleted += 1;
      }
    }
  }

  execFileSync(process.execPath, [join(ROOT, 'scripts/index.mjs')], { cwd: ROOT, stdio: 'inherit' });
  console.log(`\n✓ 已写入 ${copied} 个文件${prune ? `，删除 ${deleted} 个文件` : '（未删除任何文件）'}`);
  console.log('下一步: git diff --stat + node --test + 抽查 catalog.md，确认后提交。');
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();
