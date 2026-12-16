# Hygiene 纯 Skill 化重构方案

> 日期：2026-12-16
> 适用仓库：`codebase-hygiene`

## 1. 背景与重构目标

当前 `hygiene` 仓库同时维护了确定性扫描引擎（`ast-grep`、`ts-morph`、多语言适配器、Git 共变分析）、CLI（`apps/cli`）、Mode A `acpx` 流水线、Mode B MCP 审批状态机（`apps/mcp-server`），以及按操作系统/架构打包完整 `node_modules` 的离线 ZIP 分发链路（`apps/desktop`、`scripts/package-plugins.mjs`）。

在桌面 Code Agent 场景下，宿主 Agent（Codex、Claude Code、Antigravity App、VS Code Copilot）本身已经具备代码检索、Git 历史查询、项目原生静态检查调用、文件编辑审批与测试验证能力。继续自带重型静态分析引擎和 MCP 状态机，会带来过高的跨平台打包、清单同步和重连状态维护成本。

本方案将 `hygiene` 重构为**“零原生二进制、零 MCP 运行时、由宿主 Agent 自主控制”的纯 Skill 工程治理包**：

- **保留核心资产**：控制流与结构治理的两套工程判断标准、分级动作标签、多语言反模式样例、以及“先审计取证 → 精确审批 → 分批改造 → 原生验证”的纪律约束。
- **彻底做减法**：移除自带扫描引擎、多语言适配器、MCP 服务端、CLI、Mode A 编排和按平台打包逻辑；改由宿主 Agent 使用自身文件工具、本机 `rg`/`git` 以及目标项目自带工具链自主取证与验证。
- **取舍边界**：
  - 放弃跨百余文件的全仓离线精确静态图谱与确定性 AST 自动改写；
  - 换取零运行时依赖、跨操作系统完全通用、单一纯文本 Skill 目录即可直接作为各家桌面端插件源的极简维护成本。

---

## 2. 资产保留、精简与移除清单

### 2.1 保留资产（核心方法论）

- `packages/skills/hygiene-control-flow/SKILL.md`（重写为自主执行流）
- `packages/skills/hygiene-control-flow/references/directions-and-actions.md`
- `packages/skills/hygiene-control-flow/references/examples-typescript.md`
- `packages/skills/hygiene-control-flow/references/examples-python.md`
- `packages/skills/hygiene-control-flow/references/examples-go.md`
- `packages/skills/hygiene-structure/SKILL.md`（重写为自主执行流）
- `packages/skills/hygiene-structure/references/directions-and-actions.md`
- `packages/skills/hygiene-structure/references/examples-multilang.md`
- `LICENSE`、`README.md`、`docs/`（同步精简为纯 Skill 说明）

### 2.2 精简为纯 Skill 插件清单

移除 `mcp.json`、`.mcp.json`、`mcp_config.json`、`runtime/`、`apps/desktop/` 及各平台 ZIP/SHA256SUMS 产物，保留统一纯文本插件目录，一份源目录同时兼容三大桌面客户端：

- Codex / VS Code Copilot：`.agents/plugins/marketplace.json` + `plugins/hygiene/plugin.json`
- Claude Code：`.claude-plugin/marketplace.json` + `plugins/hygiene/.claude-plugin/plugin.json`
- Antigravity App：`plugins/hygiene/plugin.json`（保留原生包兼容字段，不再包含 `mcp_config.json`）
- 共享 Skill：`plugins/hygiene/skills/hygiene-control-flow/` 与 `plugins/hygiene/skills/hygiene-structure/`

### 2.3 移除资产（引擎、MCP、CLI 与平台打包）

| 路径 | 原职责 | 移除理由 |
| --- | --- | --- |
| `packages/core/` | 统一 IR、仲裁器、报告渲染 | 无内置扫描引擎后不再需要 IR 与仲裁器 |
| `packages/shared-analyzers/` | `ast-grep`、Git 共变、`ls-lint`、LSP 客户端 | 改由宿主用 `rg`、`git log` 和项目自有工具完成 |
| `packages/verifier/` | Git worktree 沙箱、CI fitness delta 检查 | 改由宿主使用原生测试/类型检查命令验证 |
| `packages/adapters/` | `adapter-ts`、`adapter-python`、`adapter-go` | 改由宿主调用项目自带 `tsc`/`eslint`/`ruff`/`go vet` |
| `packages/pack-control-flow/` | 控制流规则包与自动修复器 | 判断标准保留在 `references/directions-and-actions.md` |
| `packages/pack-structure/` | 结构规则包与内聚度检查器 | 判断标准保留在 `references/directions-and-actions.md` |
| `packages/agent-runtime/` | Mode A `acpx` 7 阶段流水线 | 不再由外部 CLI 驱动 `acpx exec` |
| `apps/cli/` | `hygiene` CLI | 不再提供独立 CLI 工具 |
| `apps/desktop/` | 生产依赖图与打包锚点 | 无生产运行时依赖，不再需要平台部署图 |
| `apps/mcp-server/` | Mode B stdio MCP 服务及 E2E 夹具 | 不再运行 MCP Server 与状态机 |
| `hygiene.config.ts`、`examples/hygiene.config.ts` | 引擎语言与验证命令配置 | 宿主直接读取目标仓库的 `package.json`/`pyproject.toml`/`go.mod` |
| `scripts/package-plugins.mjs` 内部署逻辑 | `pnpm deploy --prod --offline`、`@ast-grep` 二进制裁剪、平台 `.zip` 与 `SHA256SUMS` | 纯文本 Skill 无平台二进制，直接 Git/目录安装或打统一纯文本包 |

---

## 3. 两个 `SKILL.md` 的自主执行设计（借用项目原生工具）

去掉自带引擎与 MCP 后，`SKILL.md` 不再要求调用 `hygiene_scan_*`、`hygiene_apply_deterministic`、`hygiene_verify` 或 `hygiene_lock_rules`，而是直接规范宿主 Agent 的自主工作流。

### 3.1 `hygiene-control-flow/SKILL.md` 执行闭环

1. **边界识别与原生工具取证**
   - 由宿主先读取目标项目的构建与 lint 配置（如 `package.json`、`tsconfig.json`、`pyproject.toml`、`go.mod`），识别实际启用的语言与可用检查命令。
   - 使用宿主原生搜索（或本机 `rg`）定位候选模式：`catch (...) {}` / 空 `except` / 忽略 `err`、深层嵌套 `if-else`、重复的 `switch` 判别式、掩盖缺参的 `?.` / `??` / `|| []` 默认值。
   - 若目标项目自带 `eslint`、`tsc`、`ruff`、`mypy`/`pyright`、`go vet`，先执行只读检查收集现有告警基线；缺失的工具显式标记为 `skipped`，不得假装已检查。
2. **分级审计报告（先审计、不直接改代码）**
   - 严格依据 `references/directions-and-actions.md` 的 Tier、决策树和 Action 标签评估候选点，参考对应语言的 `examples-*.md`。
   - 向用户输出带明确位置（`文件:行号`）、Tier、唯一建议动作、原文证据片段、影响与跳过项的审计清单；若用户仅要求审计，到此为止。
3. **精确审批与宿主自主修改**
   - 仅针对用户明确批准的条目和精确文件范围执行修改，保持与 `hygiene-structure` 分批/分 PR，先结构后控制流。
4. **原生验收**
   - 改动后运行目标项目自带的 `typecheck`、单测及 linter，并用 `git diff` 核对变更仅落在获批文件范围内；如有新增或遗留未运行检查，在最终结论中如实标出。

### 3.2 `hygiene-structure/SKILL.md` 执行闭环

1. **结构与历史共变取证**
   - 使用宿主目录枚举和导入检索（如 `rg`）检查顶层分层与 `feature-sliced`/域边界、`utils`/`helpers`/`common` 大杂烩文件、深层相对导入穿透、孤儿文件及循环依赖。
   - 借用 Git 原生命令统计时间耦合与文件热点（无需额外打包共变分析器）：
     - 最近高频变更文件：`git log -n 100 --name-only --pretty=format:`
     - 特定目录变更共现情况：针对候选高频文件交叉检查同提交文件集合。
   - 若当前目录不是 Git 仓库或浅克隆无历史，显式把共变分析标记为 `skipped`。
2. **方案输出与审批**
   - 按 `references/directions-and-actions.md` 给出结构治理方案（拆分子域、溶解 `utils`、打断环依赖、合并过碎单调用方模块），列出受影响文件清单和引用关系。
   - 必须获得用户对具体文件和移动/合并方案的明确批准后再实施。
3. **分批迁移与原生验收**
   - 宿主分批完成文件移动与导入路径更新，禁止在同一批次混入控制流逻辑重写。
   - 运行目标项目自带的构建、`typecheck`、全量测试，并检查 `git status` / `git diff` 确认无悬空引用或未授权改动。

### 3.3 保留的核心工程纪律

- **先审计后修改**：未获明确批准前只做只读取证与方案输出。
- **结构与控制流分离**：先完成并验证结构调整，再处理控制流清理。
- **诚实报告跳过项**：所有缺失或未运行的检查（例如无 `eslint`、无 `git` 历史、未跑全量集成测试）必须明确列为 `skipped`，禁止口头声明“已全部验证”。
- **引文忠于实际观测**：结论中的路径、行号与命令输出必须来自本次会话真实读取或执行的结果。

---

## 4. 目标仓库结构与分发方式

重构完成后的目标仓库结构收敛为纯文本 Skill 仓（零编译产物、零 `node_modules` 运行时依赖）：

```text
codebase-hygiene/
├── .agents/
│   └── plugins/
│       └── marketplace.json            # Codex / VS Code Copilot 插件市场清单
├── .claude-plugin/
│   └── marketplace.json                # Claude Code 插件市场清单
├── plugins/
│   └── hygiene/
│       ├── plugin.json                 # Codex / VS Code / Antigravity 插件清单
│       ├── .claude-plugin/
│       │   └── plugin.json             # Claude Code 插件清单
│       └── skills/
│           ├── hygiene-control-flow/
│           │   ├── SKILL.md
│           │   └── references/
│           │       ├── directions-and-actions.md
│           │       ├── examples-typescript.md
│           │       ├── examples-python.md
│           │       └── examples-go.md
│           └── hygiene-structure/
│               ├── SKILL.md
│               └── references/
│                   ├── directions-and-actions.md
│                   └── examples-multilang.md
├── scripts/
│   └── verify-skills.mjs               # 轻量静态校验：frontmatter、JSON 清单、相对链接检查
├── docs/
│   ├── desktop-install.md
│   └── skill-only-refactor-plan.md
├── LICENSE
├── package.json                        # 仅保留轻量 verify 脚本，可选零第三方依赖
└── README.md
```

### 分发方式

- **Git / 本地目录直接挂载（首选）**：用户只需 `git clone` 或在客户端中直接添加该仓库（或 `plugins/hygiene`）为本地插件源，无需区分 Windows/macOS/Linux 或 x64/arm64，也不再要求预装 Node.js 22+ 生产依赖。
- **无版本同步漂移**：`.agents/`、`.claude-plugin/` 与 `plugins/hygiene/` 直接作为单一真源托管，不再需要 `sync-plugin-skills.mjs` 在多份拷贝间来回复制。

---

## 5. 分阶段实施与验收清单

### Phase 1：清理引擎与运行时代码
1. 删除 `packages/` 下除 `skills` 外的全部源码包、`apps/` 全部目录、`hygiene.config.ts`、`examples/` 及 `pnpm-workspace.yaml` / `vitest.config.ts` / `tsconfig.base.json`。
2. 清理 `package.json` 中的 `pnpm` 工作区构建、测试及平台打包脚本。

### Phase 2：收口 Skill 与插件清单
1. 将 `packages/skills/hygiene-control-flow/` 与 `packages/skills/hygiene-structure/` 移入或同步至 `plugins/hygiene/skills/`，移除旧 `packages/skills/` 包装代码（`src/`、`package.json`、`tsconfig.json`）。
2. 按第 3 节重写两份 `SKILL.md`，删除所有 `hygiene_*` MCP 工具名和 `node <plugin-root>/runtime/...` 兜底命令行说明。
3. 精简 `.agents/plugins/marketplace.json`、`.claude-plugin/marketplace.json`、`plugins/hygiene/plugin.json` 与 `plugins/hygiene/.claude-plugin/plugin.json`，移除 `mcp.json`、`.mcp.json` 和 `mcp_config.json`。

### Phase 3：编写轻量静态校验脚本与更新文档
1. 新增 `scripts/verify-skills.mjs`（仅使用 Node 内置模块）：
   - 校验所有 JSON 清单语法与必填字段（`name`、`version`、相对路径 `source`）；
   - 校验两份 `SKILL.md` 的 YAML frontmatter（`name` 与目录名一致、非空 `description`）；
   - 校验 `SKILL.md` 与 `references/` 内所有相对 Markdown 链接目标存在，且不再残留已删除的 `hygiene_*` MCP 工具引用。
2. 更新 `README.md` 与 `docs/desktop-install.md`，移除 MCP、CLI、`HYGIENE_ROOT`、Mode A/Mode B 与平台压缩包说明。

### Phase 4：真实验收清单
- [ ] **静态校验通过**：`node scripts/verify-skills.mjs` 退出码为 0。
- [ ] **Codex Desktop 安装与两轮实测**：通过本地市场安装 `hygiene`，测试目录审计仅输出带证据与 `skipped` 的报告且不改文件；二次批准指定文件后完成吞错修复并通过项目自身 `typecheck`/单测。
- [ ] **Claude Code 安装与两轮实测**：通过 `.claude-plugin/marketplace.json` 注册安装，确认两项 Skill 可发现且无 MCP 错误，完成一次审计与批准改造。
- [ ] **Antigravity App 安装实测**：安装 `plugins/hygiene`，确认两项 Skill 正常加载并能按 `references/` 执行结构共变或控制流检查。
