# Changelog

## 0.2.1 — 真实图片策略

- 输出契约允许内联 `data:image/...;base64`，继续禁止 `http(s)://` 外链；单张约 ≤1MB。
- `scripts/validate.mjs` 增加 CSS `url(http...)` 与 `<img srcset>` 的外链检查。
- 新增 3 个 validate 用例（总数 15）。

## 0.2.0 — 并入 CLI 0.2.0 的可用性改进

CLI 仓库（`yamsfeer/pure-design`）已归档，本仓库成为 Pure Design 的唯一维护线。本次把 CLI 分支
`improve/usable-2026-11` 中仍然适用的部分迁移过来：

- **选型单一事实源**：任务类型候选表抽成 `scripts/task-types.mjs`，`scripts/index.mjs` 不再内嵌副本。
- **`--check`**：`node scripts/index.mjs --check` 校验候选资产真实存在，且 `catalog.md` 与 `assets/` 一致。
- **回归测试**：新增 `test/`，覆盖 lint（6）、视觉自检（2）、候选表与 catalog（4），共 12 个用例，`node --test` 运行。
- **合规**：补 `LICENSE` 与 `NOTICE`。
- **SKILL.md**：新增「指令优先级」；模板没有种子时用 `example.html` 兜底；候选缺失时回退到同类型真实候选。
- **catalog.md**：按当前 craft 配置重新生成。

CLI 独有的 `--thinking`、fast 路径、Web UI、router 和模型接入不迁移。

## 0.1.0

首个可用版本：资产库 + 两段式工作流 + lint / visual / validate 脚本。
