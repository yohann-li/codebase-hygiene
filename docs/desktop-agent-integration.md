# 在用户自己的桌面编程 Agent 中使用 Hygiene

2026-12-16 · Windows x64 本地发行与验证记录。面向 Codex、Claude Desktop 的 Code 本地会话和 Antigravity App。普通聊天、云端与远程执行不在本次交付范围内。

## 给使用者

选择与客户端对应的发行包，完整解压到业务仓库以外的固定目录。在该目录打开终端运行下表中的命令。安装后重开桌面应用的本地会话。宿主须能从 PATH 启动 Node.js 22+。共同变更分析需要 Git 历史。详见[安装说明](desktop-install.md)。

| 客户端 | 压缩包前缀 | 依次执行 |
| --- | --- | --- |
| Codex | `hygiene-agent-plugin` | `codex plugin marketplace add .` 然后 `codex plugin add hygiene@codebase-hygiene` |
| Claude Desktop 的 Code 标签页 | `hygiene-claude-code-plugin` | `claude plugin marketplace add ./` 然后 `claude plugin install hygiene@codebase-hygiene` |
| Antigravity App | `hygiene-antigravity-plugin` | `agy plugin install ./plugins/antigravity-plugin`，也可把该目录复制到 `~/.gemini/config/plugins/hygiene` |

打开一个可信的项目，用两轮对话完成试用。

> 用 Hygiene 检查当前仓库的 src/billing，找出吞错和静默默认值。先列出证据、影响和建议，暂时不要改代码。
>
> 只修复我选中的这两项，限刚才列出的文件。跑验证，把差异和剩余问题给我看。

宿主负责模型、调查顺序、用户授权、编辑和验证。Hygiene 提供八个只读工具和两份可独立阅读的 Skill。没有强制调用顺序。比如只想看共同变更时可直接调用 `hygiene_co_change`，只想判断模块职责时可以直接阅读结构 Skill。修改与验证由宿主按任务决定。无人值守流程见 [CI 示例](../examples/ci.md)。

## 工具边界

需要项目的工具使用绝对 `rootDir` 和项目相对路径。优先启用客户端 roots 或显式配置 `HYGIENE_ROOT`。默认只分析 TypeScript。混合项目设置 `hygiene.config.json` 的 `languages`。只对可信仓库使用分析器，项目配置可以执行代码。宿主决定哪些证据可发送给模型。

`hygiene_suggest` 返回源文件预览或待人工判断的建议，`hygiene_rule_patches` 返回配置预览。两者均不写入磁盘。`hygiene_compare` 只读入两个完整报告，不需要项目根目录。旧版扫描回执与复合验证入口已移除。详见 [接口表](../README.md#mcp-over-stdio)。

## 本地验证

`pnpm package:plugins` 为当前平台构建三份归档并生成 SHA256SUMS。`pnpm test:plugins` 检查归档、依赖、Skill 和工具发现，用临时仓库测试 CLI、stdio MCP、重连、独立查询、只读预览、过期源文件和多语言扫描。`pnpm test:plugins:hosts` 还会在临时用户目录安装和卸载插件。如果 Claude 对临时目录报告未信任，测试会明确跳过其内置连接探测，直接对已安装副本做 stdio 调用，无需变更用户信任设置。宿主 CLI 测试不覆盖桌面 GUI 中的自然语言触发。

卸载命令分别是 `codex plugin remove hygiene@codebase-hygiene`、`claude plugin uninstall hygiene@codebase-hygiene` 和 `agy plugin uninstall hygiene`。只卸载安装过的客户端插件，市场源可在客户端中单独管理。

## 业界做法和平台选择

| 参考 | 可直接借鉴的做法 | 对 Hygiene 的取舍 |
| --- | --- | --- |
| [Agent Skills](https://agentskills.io/specification) 和 [Microsoft Playwright CLI](https://github.com/microsoft/playwright-cli) | 用简短的 SKILL.md 引导任务，按需读取资料，通过 CLI 安装 Skills | 保留现有两个 Skill 和 references。CLI 输出 JSON，Agent 只把必要证据带入对话 |
| [Moderne / OpenRewrite](https://docs.moderne.io/user-documentation/agent-tools/skills/) | 同一命令可以按宿主安装、更新或卸载 Skills 和本地 MCP。其文档也指出和宿主原生能力重叠的工具不一定会被选中 | 安装器按客户端配置。提供八个独立领域工具，文件搜索、编辑和计划由宿主完成 |
| [Agent Plugins](https://agent-plugins.org/) 和 [MCP stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) | 前者规定可移植插件布局，后者规定宿主如何启动本地进程和交换消息 | 插件负责交付，Skill 描述判断标准，MCP 调用引擎。首版无需托管远程服务或上传整个仓库 |

| 用户入口 | 推荐安装和发现方式 | 上线边界 |
| --- | --- | --- |
| Codex 桌面本地会话 | 在发行仓库提供 `.agents/plugins/marketplace.json` 指向标准插件目录。添加源后在插件目录安装。仅用 Skill 可放在项目的 `.agents/skills/` | [OpenAI 官方打包说明](https://developers.openai.com/plugins/build/plugins)区分本地市场和公共目录。[本地 MCP 插件公开提交](https://developers.openai.com/plugins/deploy/desktop-only)有合作方准入要求，先通过自有源分发。[Skill 目录说明](https://learn.chatgpt.com/docs/build-skills) |
| Claude Desktop → Code 本地会话 | 发行仓库提供 `.claude-plugin/marketplace.json`，指向含 `.claude-plugin/plugin.json`、`skills/`、`.mcp.json` 的插件。注册源后在 Code 的插件浏览器安装。项目 Skill 放在 `.claude/skills/` | [桌面端插件安装](https://code.claude.com/docs/en/desktop)、[自建市场](https://code.claude.com/docs/en/plugins/create-marketplace)、[插件清单](https://code.claude.com/docs/en/plugins/manifest-reference)和 [Skill 路径](https://code.claude.com/docs/en/skills)。首版限定本地会话，单独验证 WSL、SSH 和云端 |
| Antigravity App | 将专用原生插件目录放入项目 `.agents/plugins/hygiene/` 或用户 `~/.gemini/config/plugins/hygiene/`，在 Customizations 检查已加载组件。独立 Skill 可用项目 `.agents/skills/` | [插件安装](https://antigravity.google/docs/plugins/)、[标准包识别规则](https://antigravity.google/docs/build-plugins/)和 [Skill 目录](https://antigravity.google/docs/skills/)。按实际版本确认 MCP 已加载，不能只看 Skill 出现 |
| Claude Desktop 普通聊天 | 如需单独面向聊天分发，可另做 [.mcpb 桌面扩展](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop) | 这是单独的 MCP 安装渠道。首次交付聚焦 Code 会话，普通聊天中的仓库访问和编辑体验另测 |

### 为什么不只交付一种文件

- 单独复制 Skill 可以复用判断标准。只配置 MCP 也能独立查询证据。
- 插件把两者一起交付，适合桌面安装。独立 Skills 加 CLI 可服务未开放插件安装、但允许本地命令的环境。两种入口共用同一份工程标准，避免重复安装同名 Skill。
- ACP 适合由外部程序调度 Agent。用户已坐在桌面 Agent 的会话里时，直接使用宿主已有能力即可。以后确需远程工作区时，再设计远程执行和仓库授权。

## 后续工作

P1 包括跨客户端的安装诊断与升级、大型仓库按需取证、自动识别仓库语言。当前版本需要用户自己配置项目语言。
