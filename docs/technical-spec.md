# 代码库架构熵减平台（Codebase Hygiene Engine）最终技术方案

## 1. 项目定位、背景与核心架构决策

### 1.1 命名约定
`hygiene`（下文统一以 `hygiene` 作为 CLI、包命名空间与 MCP 工具前缀，定名后全局替换即可）。

### 1.2 要解决的三类核心熵增问题

中大型代码库在持续演进过程中，通常会同时滋生三类隐蔽且相互放大的架构腐化：

1. **条件分支堆积**：历史兼容性判断、灰度开关残留、防御性判空（`if` / `? :` / `?.` / `??`）与跨文件重复分发逻辑散落各处，导致圈复杂度飙升和“霰弹式修改”。
2. **静默兜底泛滥**：违背 Fail Fast 原则的假默认值（`price ?? 0`、`items || []`、`fn(opts = {})`）和空 `catch` 吞错，掩盖上游数据或契约缺陷，把本应在开发/入口层暴露的错误拖延至线上演变为隐性故障。
3. **物理结构脱离变更规律**：顶层按技术分层割裂业务、万能垃圾桶文件（`utils` / `helpers` / `common`）膨胀、跨模块深层穿透引用与循环依赖，以及“上帝文件”与过度切碎的“浅模块”并存。

### 1.3 为什么不能直接让 Agent 全仓扫 `if` 或凭感觉整理目录？

* **缺少运行期证据**：仅凭静态源码（如 `user?.oldId ?? user.id` 或 `if (isLegacyFormat)`），Agent 无法判断数据库存量记录、老版本客户端或第三方回调是否仍在命中该分支。
* **信噪比极低**：中型仓库动辄包含数万个条件语句，绝大多数是正常业务逻辑；全量投喂给 LLM 既消耗巨额 Token，又会造成注意力稀释与误删。
* **缺乏客观标尺**：缺少显式架构宣言、依赖图与 Git 变更耦合度数据时，大模型容易“为了重构而套设计模式”或凭主观审美反复倒腾目录。

### 1.4 业界同类工具调研与能力缺口

| 方案 / 代表工具 | 核心能力与可借鉴范式 | 局限性与缺口 |
| --- | --- | --- |
| **Feature Flag 清理 Agent**<br>（Uber PolyglotPiranha + AutoClean、LaunchDarkly、Atlassian Rovo） | 定位废弃开关分支，内联结果并同步清理死代码与旧测试；Uber AutoClean 确立了“只删减、不顺手重构无关代码”的严格护栏 | 仅处理有明确标识的开关，无法治理隐式兼容和散落兜底 |
| **验证式 AI 重构**<br>（CodeScene ACE、Sourcery） | 专治复杂条件与深层嵌套；CodeScene 基于 10 万+案例验证：**原始 LLM 单次重构正确率仅 37%，叠加确定性语义验证层后提升至 98%** | 自动化边界刻意锁死在单函数内部，不做跨文件多态聚合与接口边界治理 |
| **确定性迁移与静态分析工具**<br>（OpenRewrite / Moderne、typescript-eslint、Knip、`ast-grep` / GritQL） | 无损语义树改写、基于严格类型的冗余条件检测（`no-unnecessary-condition`）、全仓死导出扫尾；Moderne 已采用 CLI + Skills + MCP 向外部 Agent 开放确定性能力 | 纯静态规则无法判断“类型合法但业务已过期”的兼容，也无法重构领域模型 |
| **静动态结合自动删代码**<br>（Meta SCARF） | 将静态依赖图与生产运行数据打通到符号级，确认零命中后自动提 PR 删除，累计清理超 1 亿行死代码 | 大厂内部闭源基础设施，无开箱即用开源替代品 |

**调研结论**：单点工具已覆盖“显式死代码删减”和“单函数扁平化”，但**尚无现成产品打通跨文件条件聚合、数据结构建模、防腐层隔离、Fail Fast 边界归一化与基于变更内聚的目录治理**。最优工程路径是**复用各语言成熟开源确定性工具做扫描与改写，在其上构建专家决策护栏、跨语言适配层与双模 Agent 接入层**。

### 1.5 六项核心架构决策

1. **平台层 + 适配层 + 领域包分层**：在 Monorepo 内实现一次扫描、统一 IR、多策略共享，彻底杜绝重复解析 AST、重复跑 `git log` 与跨方向补丁冲突。
2. **条件治理与去兜底合流**：将条件语句治理与 Fail Fast 去兜底统一归口至 `pack-control-flow`，收敛为 **5 大专家方向 + 9 类互斥处置标签**，并引入存量高危兜底的过渡态标签 `OBSERVE_FIRST`。
3. **结构治理同仓隔离、严格串行**：将目录与文件检查独立为 `pack-structure`，100% 复用底座设施，但与 `pack-control-flow` 严格分批次串行执行，绝不在同一 PR 中混改路径与业务逻辑。
4. **骨架跨语言、语义分析插件化**：主平台与核心协议 100% 语言无关；各语言专属静态分析工具通过 `LanguageAdapter`（子进程 JSON 协议）和通用 LSP Client 接入，避免跨运行时依赖地狱。
5. **双模分发**。模式 A 通过 `acpx` 执行自动化流水线，模式 B 由用户的 Coding Agent 调用 MCP 或 CLI。两种模式共享 `packages/skills/<skill>/references/` 中的工程知识。
6. **CI 适应度函数长效闭环**：遵循《演进式架构》的 Architectural Fitness Functions 范式——**Agent 负责存量清债，确定性门禁规则在 CI 层永久锁死增量不回退**。

---

## 2. 总体架构：跨语言底座 + 可插拔适配层 + 双模分发

### 2.1 核心设计原则

* **尽量不自研**：AST 匹配、类型检查、死代码检测、依赖图分析、文件搬迁与导入重写全部复用成熟开源包；自研代码控制在整体 15% 以内，仅聚焦于**统一中间表示（IR）、上下文拼装、跨文件聚类、冲突仲裁、专家规范与验收闭环**。
* **确定性拦截前置**：能在静态规则或确定性改写层解决的问题不进入 LLM，压低 Token 成本并消除幻觉。
* **共享工程知识**。每个治理包的 `references/directions-and-actions.md` 维护工程原则、Tier、动作标签、判断标准和决策树。语言示例保存在同目录。修改源文件后执行 `pnpm sync:plugins` 并提交两个插件副本。
* **执行自治**。Coding Agent 自主规划、选择执行顺序并决定是否使用原生协作和多会话。所有参与者遵守相同权限和范围，返回前完成整合。Hygiene 保留审批和验收责任。
* **协议与业务双解耦**：通过薄适配层隔离 `acpx`（当前处于 Active Alpha）与各语言底层工具，确保协议升级或技术栈切换时核心资产零损耗。

### 2.2 双模运行对比

| 维度 | 模式 A：独立 `acpx` 流水线（`apps/cli`） | 模式 B：用户自备 Coding Agent（MCP / CLI + Skills + Plugin） |
| --- | --- | --- |
| **典型场景** | 定时架构巡检、CI 自动化门禁、大仓库分批清债自动提 PR | 开发者日常交互式重构、单模块/单 PR 定向审计与清理 |
| **执行大脑** | `acpx` 驱动的 Headless Agent（可切换 Claude Code / Codex / Antigravity CLI） | 用户当前正在使用的 Claude Code / Cursor / Codex / VS Code / Copilot |
| **能力调用方式** | Pipeline 调用核心服务，通过 `acpx exec` 发送阶段任务 | 用户 Agent 按 `SKILL.md` 调用粗粒度本地 `stdio` MCP 工具（或 CLI JSON 命令） |
| **人工审批与护栏** | CLI 勾选审批清单 + `git worktree` 沙箱 + `verifier` | 宿主确认 ID 和文件，MCP 重扫核对原始 `review`，显式调用 `hygiene_verify`，规则补丁单独审批 |
| **核心复用率** | 共享 100% 扫描器、适配器、IR、仲裁器、专家规范与验收门禁 | 共享 100% 扫描器、适配器、IR、仲裁器、专家规范与验收门禁 |

### 2.3 Monorepo 目录结构

```text
codebase-hygiene/
├── packages/
│   ├── core/                    # 【平台层】统一 IR、LanguageAdapter 契约、Zod Schema、冲突仲裁器与报告渲染
│   ├── shared-analyzers/        # 【平台层】跨语言通用分析器：ast-grep、git blame/co-change、ls-lint、通用 LSP Client
│   ├── verifier/                # 【平台层】git worktree 沙箱、自定义检查/单测执行、指标对比与 CI 门禁验收
│   │
│   ├── adapters/                # 【语言适配层】子进程 + JSON 桥接各语言成熟开源 CLI
│   │   ├── adapter-ts/          # MVP 首发：typescript-eslint、knip、dependency-cruiser、ts-morph + TS ast-grep 规则
│   │   ├── adapter-python/      # 后续扩展：ruff、pyright、vulture、tach + Python ast-grep 规则
│   │   └── adapter-go/          # 后续扩展：golangci-lint、deadcode、depguard + Go ast-grep 规则
│   │
│   ├── pack-control-flow/       # 【领域包 1 · 语言无关】条件治理 + Fail Fast 编排、跨文件判断轴聚类与仲裁
│   ├── pack-structure/          # 【领域包 2 · 语言无关】目录规范、Co-change 分析、内聚度评估与边界治理编排
│   │
│   ├── skills/                  # 独立技能入口和两种模式共享的工程知识
│   │   ├── hygiene-control-flow/
│   │   │   ├── SKILL.md         # 模式 B 入口，说明工具、审批、验收和引用加载条件
│   │   │   └── references/      # 按需加载：5大治理方向、9类处置标签详解及多语言正反案例
│   │   └── hygiene-structure/
│   │       ├── SKILL.md         # 模式 B 入口，说明工具、审批、验收和引用加载条件
│   │       └── references/      # 按需加载：5大治理方向、6类处置标签与防碎纸机判定标准
│   │
│   └── agent-runtime/           # 【仅模式 A】组装阶段提示词并调用 acpx CLI
│
├── apps/
│   ├── cli/                     # 统一 CLI：
│   │                            #   - hygiene run（模式 A：拉起 acpx 全自动流水线）
│   │                            #   - hygiene scan / apply-deterministic / verify / lock-rules（纯确定性 JSON）
│   ├── desktop/                 # 桌面发行包的生产依赖图
│   └── mcp-server/              # 【模式 B 入口】以 stdio MCP 暴露 5 个粗粒度任务工具
│
├── plugins/                     # 【模式 B 零逻辑分发壳】构建时引用 packages/skills 与 mcp-server
│   ├── marketplace/             # Codex、Claude 的发行包市场索引
│   ├── agent-plugin/            # Codex 标准包，打包时派生 Antigravity 原生清单
│   │   ├── plugin.json
│   │   ├── mcp.json
│   │   └── skills/              # 同步生成的技能副本
│   └── claude-code-plugin/      # 遵循 Claude Code Plugin 格式（Claude Code / VS Code）
│       ├── .claude-plugin/plugin.json
│       ├── .mcp.json
│       └── skills/              # 同步生成的技能副本
│
└── examples/
    └── hygiene.config.ts        # 目标仓库架构宣言、语言声明与基线配置模板
```

### 2.4 统一中间表示（Core IR）

All analyzers and language adapters normalize outputs into `Finding`.

### 2.5 目标仓库基线配置契约（`hygiene.config.ts`）

Explicit configuration serving as the SSOT baseline for auditing and `verifier`.

---

## 3. 跨语言扩展架构与开源工具矩阵

### 3.1 跨语言能力边界拆解
`core`, `agent-runtime`, `mcp-server`, `plugins`, `shared-analyzers`, and `verifier` are 100% language-agnostic; `skills/` is 90% cross-language; `adapters/*` bridge language-specific toolchains.

### 3.2 `LanguageAdapter` 接口契约与子进程通信规范
Defines `getAstGrepRulesDir`, `scanControlFlow`, `scanStructure`, `getSymbolCallers`, `applyDeterministicFix`, and `generateLockRulesPatch`.

### 3.3 用通用 LSP Client 承接跨语言语义能力
Uses standard LSP requests (`references`, `documentSymbol`, `willRenameFiles`) for Phase 4 adapters (`basedpyright`, `gopls`, `jdtls`).

---

## 4. 领域包 1：`pack-control-flow`（条件判断治理与 Fail Fast 去兜底）
5 progressive directions, A/B/C tiers, and 9 mutually exclusive action tags:
`DELETE`, `PROPAGATE_ERROR`, `HOIST_TO_BOUNDARY`, `MODEL_AS_DATA`, `CONSOLIDATE_POLY`, `QUARANTINE_ACL`, `EXPLICIT_DEGRADE`, `OBSERVE_FIRST`, `FLATTEN_ONLY`.

## 5. 领域包 2：`pack-structure`（目录规范、依赖边界与文件拆分）
5 directions and 6 mutually exclusive action tags:
`CO_LOCATE_BY_CHANGE`, `DISSOLVE_DUMPING_GROUND`, `SPLIT_BY_COHESION`, `MERGE_SHALLOW_FILES`, `ENCAPSULATE_BOUNDARY`, `RENAME_TO_DOMAIN`.

## 6. 双模执行机制与集成规范
模式 A 通过 `@hygiene/skills` 的 `loadSkillReferences` 读取选定治理包的规则。只读审计依据配置和扫描结果提出候选 ID，证据不足时不推荐。重构仅接收批准后留给 Agent 的任务，按其中的语言加载示例并去重。结构治理的 Python 和 Go 共用一份示例。必需规则缺失或为空时，调用 Agent 前即报错。两个阶段分别调用 `acpx exec`，无需跨阶段共享会话。模式 B 由 `SKILL.md` 指引 Agent 读取相同规则并按需查阅示例。

- Mode A: 7-stage `acpx` pipeline (`packages/agent-runtime`)
- Mode B: 5 coarse-grained MCP tools (`apps/mcp-server`) + Skills (`packages/skills`) + Plugins (`plugins/`)

## 7. 10 条硬性工程护栏 & 8. 分阶段落地路线图
Phase 1 -> Phase 4 progressive roadmap.
