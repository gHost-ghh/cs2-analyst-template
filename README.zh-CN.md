# CS2 Analyst

[English](README.md)

用这份支持 Agent 接手的 GitHub 模板搭建自己的《反恐精英 2》比赛分析系统。通过 Steam 发现官匹，下载并解析 Demo，在私有仪表盘复盘，也可以把站点生成的私有 MCP 插件接入 ChatGPT，查询同一份比赛证据。

**DeepSeek 是可选项。** Steam 同步、网页数据视图和 MCP 都可以在没有 DeepSeek 密钥的情况下使用。ChatGPT 用当前聊天所选模型分析 MCP 返回的数据。

首页默认使用英文。可在站点导航中选择「简体中文」，或在网址中加上 `?lang=zh-CN` 打开中文首页。部分功能页和数据标签沿用原语言。

## 搭建自己的站点

1. 选择 **Use this template → Create a new repository**，将新仓库设为 **Private**。每份安装只绑定一个 Steam 账号。
2. 准备 Python 3.12、Node.js 22 或以上和 Git。运行离线检查，并配置自己的仓库和 SteamID64。[安装与验收指南](docs/AGENT_SETUP.md)
3. 在自己的设备批准 Steam 登录，在私有仓库中配置所需的 GitHub Actions Secrets。将仓库变量 `CS2_SYNC_ENABLED` 设为 `true`，在 `main` 分支手动运行 **Actions → CS2 match sync → Run workflow**。确认 Demo 确实解析成功，索引及分片均已保存，再启用定时同步。[配置和密钥指南](docs/CONFIGURATION.md)
4. 注册自己的私有 Sites 项目并启用 R2 和 MCP。为本站配置可访问自己私有仓库的 `GITHUB_ACTIONS_TOKEN`，发布站点并导入数据。在 ChatGPT 连接该站点生成的 MCP 插件，实测它能返回自己的比赛。[私有 Sites 与 MCP 配置](docs/AGENT_SETUP.md#5-注册自己的私有-sites)
5. 按需在服务端配置 `DEEPSEEK_API_KEY` 开启网页教练，也可在自己的 Windows 电脑上使用 Steam 和 CS2 配置按需原生回放捕获。[可选功能](docs/AGENT_SETUP.md#7-可选网站教练与原生回放)

如果让编码 Agent 协助搭建，把新仓库链接和下面这段话交给它：

> 请读 AGENTS.md 和 docs/AGENT_SETUP.md，为我的 Steam 账号配置这个私有仓库。先运行离线检查，再引导我批准 Steam 登录和安全配置 Secrets。用一场真实比赛验收 Demo 下载、解析、私有发布和 ChatGPT MCP 查询。除非我另行要求，先不启用 DeepSeek。只使用我的仓库和托管项目，最后说明已实测的步骤和仍需我本人完成的授权。

## 主要功能

| 功能 | 用途 |
| --- | --- |
| 比赛同步 | 通过 Steam GC 发现比赛，可接入官方分享代码历史，排队下载和解析 Demo。模板初始通过手动运行。 |
| 网页仪表盘 | 表现总览、对局和玩家分析、战术回放、瞄准实验室与同步进度。近期录像尚未由源站提供时留在队列中重试。 |
| ChatGPT MCP | 只读、带来源的查询。可先在服务端跨比赛聚合，再按需下钻到已存储的回合、事件或帧窗口。 |
| 可选网页教练 | 通过 DeepSeek 执行多轮分析，生成带证据的结论与交互图表。 |
| 可选原生回放 | 按需在自己的游戏里捕获。通过媒体校验后，才可播放原生画面。 |

Steam 的近期比赛发现窗口有限，部分旧录像可能过期。网页会标出缺失覆盖和单场任务结果。工作流结束时，仍可能有排队或不可用的录像。

## 本地预览

在仓库根目录运行以下命令。测试进程应隔离生产凭证。

```sh
npm ci --prefix dashboard --ignore-scripts
npm test --prefix dashboard
npm run build --prefix dashboard
npm run dev --prefix dashboard
```

打开 [本地仪表盘](http://127.0.0.1:4173/)。首次安装时数据集为空。验收私有部署前，运行完整离线检查并使用本人比赛进行测试。[安装与验收指南](docs/AGENT_SETUP.md#1-审核与本地检查)

## 文档

- [系统架构与数据流](docs/ARCHITECTURE.md)
- [指标口径与证据覆盖](docs/METRICS.md)
- [MCP 原始查询、字段与分页（英文）](docs/MCP_RAW_QUERIES.md)
- [Agent 编排设计（英文）](docs/HARNESS_DESIGN.md)
- [故障排查](docs/TROUBLESHOOTING.md)
- [版本更新与迁移](docs/UPGRADING.md)
- [第三方组件和素材说明](THIRD_PARTY_NOTICES.md)
