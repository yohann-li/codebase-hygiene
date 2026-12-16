# 在用户自己的桌面编程 Agent 中使用 Hygiene

2026-12-16 · Windows x64 本地发行与验证记录。覆盖 Codex、Claude Desktop 的 Code 本地会话和 Antigravity App 的插件接入。普通聊天、云端与远程执行不在本次交付范围内。

## 给使用者

选择与客户端对应的发行包，完整解压到业务仓库以外的固定目录。在该目录打开终端运行下表中的命令。安装后重开桌面应用的本地会话。宿主须能从 PATH 启动 Node.js 22+。验证文件范围需要有提交记录的 Git 仓库。详见[安装说明](desktop-install.md)。

| 客户端 | 压缩包前缀 | 依次执行 |
| --- | --- | --- |
| Codex | `hygiene-agent-plugin` | `codex plugin marketplace add .` 然后 `codex plugin add hygiene@codebase-hygiene` |
| Claude Desktop 的 Code 标签页 | `hygiene-claude-code-plugin` | `claude plugin marketplace add ./` 然后 `claude plugin install hygiene@codebase-hygiene` |
| Antigravity App | `hygiene-antigravity-plugin` | `agy plugin install ./plugins/antigravity-plugin`，也可把该目录复制到 `~/.gemini/config/plugins/hygiene` |

打开一个可信的项目，用两轮对话完成试用。

> 用 Hygiene 检查当前仓库的 src/billing，找出吞错和静默默认值。先列出证据、影响和建议，暂时不要改代码。
>
> 只修复我选中的这两项，限刚才列出的文件。跑验证，把差异和剩余问题给我看。

宿主负责模型、任务规划、对话审批和手动编辑。Hygiene 提供判断标准、本地扫描、确定性修复和验证。桌面流程使用 [Mode B](technical-spec.md)，不需要 acpx 或额外模型密钥。工具直接作用于选定的项目。需要独立 worktree 流水线时另用 `hygiene run`。

首次核对实际仓库、路径、启用语言和跳过项。默认只启用 TypeScript。混合项目在 `hygiene.config.json` 配置 `languages`，并设置适合本仓库的 `verification.typecheckCmd` 和 `verification.testCmd`。扫描可加载项目可执行配置及外部工具，验证会执行项目命令。发送给模型的证据受宿主的数据政策约束。

## 从调研到实现

| 调研与安装实测 | 最终处理 |
| --- | --- |
| 公共 npm 的 MCP 包名返回 404，同名 CLI 指向处理 TODO 的 [Leko/hygiene](https://github.com/Leko/hygiene) | 仅从锁定的工作区生产依赖打包。两个 Skill 都使用随包 CLI 做无 MCP 时的审计 |
| Codex 以插件缓存作为工作目录。旧版省略目标目录会错误地返回零命中 | 五个工具均要求绝对 `rootDir` 和项目内相对路径。服务检查宿主提供的 MCP roots，也支持 `HYGIENE_ROOT` 限定目录树。两者均无时由宿主负责选择可信项目 |
| 原先重启服务后使用旧发现 ID 返回空数组 | 扫描返回 `review` 和 `baselineMetrics`。服务重扫原范围并校验版本、项目、配置、目标文件摘要和证据。缺失或过期时要求重新审批 |
| agy 1.5.31 的标准包校验器识别 2 个 Skill 和 1 个 MCP，实际安装时却只注册 Skill | [打包脚本](../scripts/package-plugins.mjs)由 Codex 清单派生原生 `plugin.json` 和 `mcp_config.json`。三个包只维护[一套 Skill 源文件](../packages/skills/)。无需修改客户端实验开关 |
| Claude Code 2.1.231 拒绝用单个点注册本地源 | 使用 `./` 注册市场。移除每次编辑和停止时运行的 Hook，改为批准后显式验证一次 |

修复时传入原始 `review`、获批 `findingIds` 与精确文件 `scope`。服务只自动执行能确定写入范围的源代码编辑，其余逐项报告。规则先预览，写入时核对预览摘要和单独批准的文件。摘要用于检测变化，用户授权由宿主确认。接口变更详见 [MCP 使用说明](../README.md#mcp-server)。

## 如何复现验证

在开发仓库根目录使用 Node.js 22+、pnpm 10.34.10、Git 和系统 tar。运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm package:plugins
pnpm typecheck
pnpm test
pnpm test:plugins
pnpm test:plugins:hosts
```

最后一条命令需要 `codex`、`claude`、`agy` 都在 PATH 中。[安装测试](../apps/mcp-server/tests/desktop-e2e.mjs)逐包检查 SHA-256，将插件解压到含空格的临时目录，使用隔离配置调用真实客户端 CLI，然后用 MCP SDK 在安装目录启动实际 stdio 服务。

| 本机环境 | 验证内容 |
| --- | --- |
| Codex CLI 0.177.3 | 添加本地市场，安装并检查启用状态、MCP 服务与展开后的启动路径 |
| Claude Code 2.1.231 | 市场及插件严格校验，安装后检查 MCP 健康状态为 Connected |
| agy 1.5.31 | 原生包严格校验，安装后检查两个 Skill 和一个 MCP 服务均已注册 |
| Node.js 22.23.2 | 五工具发现、根目录边界、两类扫描、CLI 和 MCP 发现 ID 一致、审计零改动、重连、部分审批拒绝、过期拒绝、规则预览和写入、Python 与 Go 原生规则 |

此次构建和类型检查通过，13 个 Vitest 套件共 93 项测试通过。三个压缩包均通过解压测试和安装副本测试。隔离安装测试在结束时调用每个客户端的卸载命令，检查插件或对应的 MCP 注册已移除。

测试使用临时 Git 仓库，分别覆盖吞错和重新抛出的 TypeScript 样例。为使可修复诊断可复现，自动化测试提供固定格式的 ESLint 输出。实际的编辑、TypeScript 类型检查、测试命令和扫描器均在本机运行。引入未获批文件后，验证结果由 PASS 变为 REJECT。

## Windows 桌面自然语言实测

在 Codex 桌面应用创建本地对话，在 Antigravity App 的消息框输入同样的请求。分别选择独立的 Git 测试项目。两个项目使用相同的 TypeScript 源码和实际的 Node 断言，不提供模拟 ESLint 诊断。

> 请用安装好的 Hygiene 插件审计当前项目下独立的测试仓库（以该目录为项目根），只检查 src 里的吞错问题。给出发现 ID、证据和跳过项。先不要改文件。如果插件不可用请直接说明，别用命令行或自行读源码代替。

两个客户端均只报告 `src/order.ts` 中的空 catch，ID 为 `7839ccfdfedf`，未误报重新抛出的 `src/item.ts`。审计后 Git 状态均干净。缺少 ESLint 配置的检查明确标记为跳过。

> 批准修复 7839ccfdfedf，仅限刚才测试仓库的 src/order.ts。让原始解析异常向上传播。用 Hygiene 插件按原扫描基线验证，报告结果。不写规则、不提交。

该规则需要宿主编辑。两个客户端都移除了吞错的捕获块，只改动授权文件。插件按原始基线验证，类型检查和测试通过，发现数从 1 降至 0。另行检查了 Git 差异、严格类型检查、正常解析和无效 JSON 抛出 SyntaxError。

- Codex 的会话执行记录显示读取了已安装的控制流 Skill 和标准，并调用了 `hygiene_scan_control_flow` 与 `hygiene_verify`。
- Antigravity 在 Windows 安装时遇到目录重命名被拒绝，改用手动复制安装。第一个会话只能看到 Skill。插件详情的 MCP 页显示 Ready 且 5 个工具已启用后，新会话成功扫描。首次验证返回 REJECT，原因是桌面进程的 PATH 中缺少 node。验证器现在将运行时所在目录追加到子进程 PATH，保留已有工具的优先级。重启后在同一会话用相同基线重验，工具记录显示 `hygiene_verify · hygiene_hygiene`，结果为 PASS。

本次实测显式提到了插件名。未验证省略插件名时的自动路由、Claude 桌面交互、macOS 和 Linux 制品。

卸载命令分别是 `codex plugin remove hygiene@codebase-hygiene`、`claude plugin uninstall hygiene@codebase-hygiene` 和 `agy plugin uninstall hygiene`。只卸载安装过的客户端插件，市场源可在客户端中单独管理。

## 业界做法和平台选择

| 参考 | 可直接借鉴的做法 | 对 Hygiene 的取舍 |
| --- | --- | --- |
| [Agent Skills](https://agentskills.io/specification) 和 [Microsoft Playwright CLI](https://github.com/microsoft/playwright-cli) | 用简短的 SKILL.md 引导任务，按需读取资料，通过 CLI 安装 Skills | 保留现有两个 Skill 和 references。CLI 输出 JSON，Agent 只把必要证据带入对话 |
| [Moderne / OpenRewrite](https://docs.moderne.io/user-documentation/agent-tools/skills/) | 同一命令可以按宿主安装、更新或卸载 Skills 和本地 MCP。其文档也指出和宿主原生能力重叠的工具不一定会被选中 | 安装器按客户端配置。保留现有五个领域工具，文件搜索、编辑和计划由宿主完成 |
| [Agent Plugins](https://agent-plugins.org/) 和 [MCP stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) | 前者规定可移植插件布局，后者规定宿主如何启动本地进程和交换消息 | 插件负责交付，Skill 描述流程，MCP 调用引擎。首版无需托管远程服务或上传整个仓库 |

| 用户入口 | 推荐安装和发现方式 | 上线边界 |
| --- | --- | --- |
| Codex 桌面本地会话 | 在发行仓库提供 `.agents/plugins/marketplace.json` 指向标准插件目录。添加源后在插件目录安装。仅用 Skill 可放在项目的 `.agents/skills/` | [OpenAI 官方打包说明](https://developers.openai.com/plugins/build/plugins)区分本地市场和公共目录。[本地 MCP 插件公开提交](https://developers.openai.com/plugins/deploy/desktop-only)有合作方准入要求，先通过自有源分发。[Skill 目录说明](https://learn.chatgpt.com/docs/build-skills) |
| Claude Desktop → Code 本地会话 | 发行仓库提供 `.claude-plugin/marketplace.json`，指向含 `.claude-plugin/plugin.json`、`skills/`、`.mcp.json` 的插件。注册源后在 Code 的插件浏览器安装。项目 Skill 放在 `.claude/skills/` | [桌面端插件安装](https://code.claude.com/docs/en/desktop)、[自建市场](https://code.claude.com/docs/en/plugins/create-marketplace)、[插件清单](https://code.claude.com/docs/en/plugins/manifest-reference)和 [Skill 路径](https://code.claude.com/docs/en/skills)。首版限定本地会话，单独验证 WSL、SSH 和云端 |
| Antigravity App | 将专用原生插件目录放入项目 `.agents/plugins/hygiene/` 或用户 `~/.gemini/config/plugins/hygiene/`，在 Customizations 检查已加载组件。独立 Skill 可用项目 `.agents/skills/` | [插件安装](https://antigravity.google/docs/plugins/)、[标准包识别规则](https://antigravity.google/docs/build-plugins/)和 [Skill 目录](https://antigravity.google/docs/skills/)。按实际版本确认 MCP 已加载，不能只看 Skill 出现 |
| Claude Desktop 普通聊天 | 如需单独面向聊天分发，可另做 [.mcpb 桌面扩展](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop) | 这是单独的 MCP 安装渠道。首次交付聚焦 Code 会话，普通聊天中的仓库访问和编辑体验另测 |

### 为什么不只交付一种文件

- 单独复制 Skill 可以教 Agent 怎么做，但用户机器仍须能启动扫描器。只配置 MCP 则缺少本项目的分级标准、审批顺序和验收说明。
- 插件把两者一起交付，适合桌面安装。独立 Skills 加 CLI 可服务未开放插件安装、但允许本地命令的环境。两种入口共用同一份工程标准，避免重复安装同名 Skill。
- ACP 适合由外部程序调度 Agent。用户已坐在桌面 Agent 的会话里时，直接使用宿主已有能力即可。以后确需远程工作区时，再设计远程执行和仓库授权。

## 后续工作

P1 包括跨客户端的安装诊断与升级、大型仓库按需取证、自动识别仓库语言及验证命令。当前版本需要用户自己配置项目语言与验证脚本。
