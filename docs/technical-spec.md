# Hygiene 桌面与 CI 技术规范

## 依赖边界

`apps/cli` 和 `apps/mcp-server` 分别负责命令行和 stdio 协议。桌面端的生产依赖从 `apps/desktop` 出发，经这两个入口到达 `@hygiene/tools`。插件中的两个 Skill 由源文件直接复制。宿主决定什么时候读 Skill、取证、编辑和检查。即使没有插件，也可用 CLI 或单独阅读 Skill。

`apps/ci/src/pipeline.ts` 负责预编排。它在进程内调用相同的 Tools，依赖 `@hygiene/verifier` 管理 worktree 和验证命令，按需调用 `@hygiene/agent-runtime`。runner 从 `@hygiene/skills` 加载对应领域的判断标准，重构时按语言补充示例。CI 无需 MCP 服务或桌面插件。

## 分析契约

分析根目录由调用方明确选择。MCP 的 `rootDir` 是绝对路径，受服务端 `HYGIENE_ROOT` 和客户端声明的 roots 约束。宿主没有声明 roots 时应设置 `HYGIENE_ROOT`。文件和扫描范围使用项目相对路径，拒绝上级目录、绝对路径和链接组件。CLI 和 CI 的报告及策略文件可放在项目之外。仅在可信仓库执行，加载 JS/TS 配置和运行项目分析器均可执行代码。

`hygiene.config.json`、`.mjs`、`.js`、`.ts` 按上述扩展名顺序查找。默认语言为 TypeScript。`architecture` 描述入口、架构和遗留代码位置，`baseline` 描述运行环境、版本和观察期，`guardrails` 只保留重复分支与内聚性判断。见[分析配置](../examples/hygiene.config.ts)。

| 证据 | 来源和限制 |
| --- | --- |
| 控制流 | ast-grep 规则、判别轴、布尔条件、遗留期限和语言检查。可附加覆盖率或命中次数，未观察到的数据保持缺失。自动补充最多 20 次调用者查询、前 40 项 Git 上下文 |
| 结构 | 依赖、文件职责、浅模块和 Git 耦合。全仓分析按任一目标命中范围过滤，保留完整关联目标 |
| 调用者 | TS/JS 用 ts-morph。Python 和 Go 尝试 LSP，必要时使用文本匹配，最多返回 25 个引用。空结果无法证明无调用者 |
| 内聚性 | TS/JS 使用声明引用，Python 和 Go 用顶层符号和文本引用估算。断连本身不足以决定拆分 |
| 共同变更 | 最近 300 次提交，跳过超过 25 个文件的提交。共同提交数至少 3，除以两文件较小的提交数得到分数，最低 0.5。独立查询保留同目录关系，结构建议只选跨目录关系 |
| 编辑建议 | 捕获 ESLint 和 Ruff 的可复现编辑，保留原始换行。其他诊断列入 `manual`。规则建议合并同一路径的 ls-lint 配置，已有设置优先 |

扫描报告包含 `pack`、规范化 `paths`、`languages`、`configHash`、可选 `runtimeStatsPath`、`filesScanned`、`versions`、`warnings` 和 `findings`。`evidence` 记录观察，`proposedAction`、`tier` 和 `rationale` 描述建议。A/B/C 表示判断级别，均不授权修改。完全重复的诊断只保留一次。三次提交都同时修改 A、B、C 时，限定 A 的结构扫描原先只留下 A–B 或 A–C，现在稳定保留这两条并排除 B–C。

`compare` 仅返回新增、消失的 ID、净差和两侧警告。分析包、范围、语言、配置摘要和运行数据路径必须相同，允许不同 checkout 根目录。ID 可包含位置，行号变化也可能产生新增项。基线需使用相同版本的工具重新生成。

## CI 策略和结果

用 `--policy` 显式传入[可信 JSON 策略](../examples/hygiene-ci.json)。相对文件名从 `--cwd` 解析。策略由 CI 维护，禁止直接采用不可信变更中的策略或命令。自动化运行环境应隔离凭据和网络。Git worktree 共享 Git 元数据，无法隔离任意进程。

- `audit` 返回同一份扫描报告。`--review` 有发现时才通过 acpx 评审，`review.candidateIds` 和摘要仅供判断。`agent` 可为 `claude`、`codex`、`antigravity`，可指定 `model`。模型调用需要在对应环境中能执行 `npx --no-install acpx` 并已配置后端。
- `quality-gate` 读取两份可信的完整报告。默认 `maxAdded=0`，即使总数持平也会拒绝新增 ID。两侧均未配置的可选检查带有 `[unconfigured]` 标记。`requireAllChecks=true` 也会拒绝这些警告。检查可用性变化、缺少工具、浅克隆的结构历史、空扫描范围或请求的命中次数缺失都会阻止通过。与仓库身份、提交的对应关系由 CI 保证，报告本身没有签名。
- `auto-refactor` 必须提供报告、ID、恰好覆盖目标的文件清单和 `autoRefactor` 配置。默认最多 15 个文件，示例限制为 5。仅支持已跟踪的普通文件。对照原工作区内容版本，在临时 detached HEAD worktree 中运行可选 `setupCmd` 并重新扫描。安装依赖、恢复运行数据等准备工作不能改变源码或产生未忽略的新文件。
- 确定性编辑来自复扫结果。共享修改需完整授权，重叠编辑被拒绝。`allowModel` 默认关闭。开启后其余发现可由只读 runner 提出精确文本替换，每处原文必须唯一，禁止越界、冲突或与确定性编辑共用文件。编排层核验源文件后写入。不会自动改名、创建文件或写入规则。
- `typecheckCmd` 和 `testCmd` 均为必填命令，分别在 worktree 中运行。复扫沿用原分析范围。只有验证通过、已选 ID 消失、门禁通过且补丁非空、稳定、未越界时返回 `diffPatch`。异常或拒绝均无可导出补丁。退出前清理 worktree，原工作区与未提交的无关修改保留。

标准输出为 JSON。退出码 0 表示审计完成或策略通过，1 表示拒绝，2 表示参数、证据格式、授权、配置或执行错误。失败时保留诊断日志，仅在成功时提取补丁。没有自动提交、推送、发布或创建 PR 的步骤。见 [CI 示例](../examples/ci.md)。
