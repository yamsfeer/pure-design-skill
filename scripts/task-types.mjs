/**
 * scripts/task-types.mjs — 任务类型 → 候选模板 / skill 的单一事实源
 *
 * catalog 生成器与 `--check` 都从这里读。候选增删只改这一处，避免两份表漂移。
 */
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export const TASK_TYPES = {
  web: {
    label: 'Web 落地页/营销页',
    templates: ['web-prototype', 'saas-landing', 'waitlist-page', 'pricing-page'],
    skills: ['frontend-design', 'taste-skill', 'copywriting', 'marketing-psychology'],
  },
  dashboard: {
    label: 'Dashboard / 数据工具',
    templates: ['dashboard', 'live-dashboard', 'github-dashboard', 'kanban-board'],
    skills: ['frontend-design', 'd3-visualization', 'data-report'],
  },
  mobile: {
    label: '移动端界面',
    templates: ['mobile-app', 'mobile-onboarding'],
    skills: ['frontend-design', 'swiftui-design', 'imagegen-frontend-mobile'],
  },
  deck: {
    label: '演示文稿 / Deck',
    templates: ['simple-deck', 'replit-deck', 'kami-deck'],
    skills: ['deck-open-slide-canvas', 'frontend-slides'],
  },
  editorial: {
    label: '编辑/杂志风页面',
    templates: ['web-prototype', 'magazine-poster', 'blog-post'],
    skills: ['frontend-design', 'taste-skill', 'copywriting'],
  },
  brand: {
    label: '品牌页 / 作品集',
    templates: ['web-prototype', 'open-design-landing', 'image-poster'],
    skills: ['brand-extract', 'brand-guidelines', 'design-md', 'frontend-design'],
  },
};

export const TASK_KEYS = Object.keys(TASK_TYPES);

/* ─── 资产探测：模板是否存在、有没有种子骨架 / 参考成品 ────────────────── */
export function templateAssets(id) {
  const dir = join(ROOT, 'assets/design-templates', id);
  if (!existsSync(dir)) return { exists: false, seed: false, example: false };
  return {
    exists: existsSync(join(dir, 'SKILL.md')),
    seed: existsSync(join(dir, 'assets/template.html')),
    example: existsSync(join(dir, 'example.html')),
  };
}

export function skillExists(id) {
  return existsSync(join(ROOT, 'assets/skills', id, 'SKILL.md'));
}

/* ─── 校验：候选表里有没有指向不存在的资产（--check / 测试用）────────────── */
export function checkTaskTypeAssets() {
  const problems = [];
  for (const [key, t] of Object.entries(TASK_TYPES)) {
    for (const tpl of t.templates) {
      const a = templateAssets(tpl);
      if (!a.exists) problems.push(`[${key}] 模板不存在: ${tpl}`);
      else if (!a.seed && !a.example) problems.push(`[${key}] 模板既无种子也无参考成品: ${tpl}`);
    }
    for (const s of t.skills) {
      if (!skillExists(s)) problems.push(`[${key}] skill 不存在: ${s}`);
    }
  }
  return problems;
}
