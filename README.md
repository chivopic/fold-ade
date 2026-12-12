# Fold ADE

[![Tests](https://github.com/chivopic/fold-ade/actions/workflows/test.yml/badge.svg)](https://github.com/chivopic/fold-ade/actions/workflows/test.yml)

A lightweight local workspace for Codex CLI. Browse files, continue conversations, and review Git changes without installing npm packages.

一个供单人本地使用的智能体开发工作台。Node.js 提供 HTTP 服务，浏览器显示文件与任务，Codex CLI 执行任务，Git 提供差异。无需安装 npm 包或构建前端。

## 启动

使用 macOS 或 Linux、Node.js 22+、Git 和已登录的 Codex CLI。开发时使用 Node.js 26 和 codex-cli 0.177.3。

```sh
git clone https://github.com/chivopic/fold-ade.git
cd fold-ade
node server.js
```

打开 http://127.0.0.1:4387 。首次启动会从 examples/timer 复制示例并建立本地 Git 基线。默认项目是 playground，一个有独立 Git 历史的专注计时器。可直接用浏览器打开其中的 index.html。

1. 点击右侧 timer.js，预览后点击「添加到任务」。
2. 选择「只读分析」，输入「浏览器标签页进入后台后，倒计时还准确吗？请解释原因。」按 ⌘ Enter 或 Ctrl Enter。
3. 新建任务，切换为「允许修改」，输入「给计时器增加重置按钮，点击后停止计时并显示 25:00。请验证暂停时重置的行为。」
4. 在「变更」里打开文件检查差异。刷新计时器页面试用。

## 查看执行过程

启动 Fold 后，点左侧「运行演示」或打开 [本地演示](http://127.0.0.1:4387/#demo)。约 13 秒的模拟回放使用内置数据，不执行命令、不写文件、不消耗模型额度。

运行真实任务时，顶部显示本轮用时、命令数和 Codex 报告的文件数。点击统计可查看整个工作区的 Git 变更。展开命令可查看完整命令行和 CLI 在命令结束时返回的输出，失败的命令默认展开。上翻记录时可以用「回到最新」恢复跟随。计划仅在 CLI 提供时显示。

## 选择 Codex 工作方式

| 场景 | 设置 | 行为 |
| --- | --- | --- |
| 快速读代码 | 临时任务 · 只读分析 | 使用 `--ephemeral`，下一次发送不继承上下文 |
| 持续排查 | 连续会话 · 只读分析 | 保存 Codex 线程，通过 `codex exec resume` 追问 |
| 实现与验证 | 连续会话 · 允许修改 | 直接修改当前项目，可以继续要求补测试 |
| 复查工作区 | 变更 → 用 Codex 审查变更 | 准备只读任务，确认发送后才执行 |

连续会话由 Codex CLI 在本机保存。Fold 只允许续接本次服务启动后创建的线程，并沿用原权限。切换读写权限请用 ⌘ K 或 Ctrl K 新建任务。想在终端继续时，先复制续聊命令，在同一项目目录下运行。终端使用自己的权限配置。

默认沿用 Codex 的模型和推理设置。需要时可逐轮选择低、中、高推理强度，具体支持情况取决于模型。界面按 CLI 返回的事件显示命令、输出、耗时和 token 用量。浏览器通过 Server-Sent Events 接收更新通知。

## 使用其他项目

每个进程绑定一个目录。按 Ctrl+C 关闭自己启动的服务，或指定另一个端口并行打开第二个项目。将下面的路径换成仓库根目录。

```sh
PORT=4388 node server.js /path/to/repository
```

打开 http://127.0.0.1:4388 。非 Git 目录也可运行任务。变更面板以仓库根目录的 HEAD 为基线，包含之前尚未提交的改动。新文件显示全文。外部修改后可点刷新。

## 使用边界

- 仅监听本机，未提供多用户鉴权。仅用于可信设备、可信项目，勿通过代理公开端口。
- 调用 `codex exec --json`，使用本地 CLI 的账号和配置。提交任务可能将代码和提示发送给模型服务并消耗额度。选择文件只是提供路径提示，不限制智能体能读取的范围。文件树隐藏 .env 等条目不等于保密。
- 新任务默认为 read-only，允许修改对应 workspace-write。会直接写入工作区，停止不会撤销已有变更。重要修改请先提交或备份。
- 同时只运行一个任务。服务内存保留最近 40 条任务，每条至多 200 个事件，每个事件最多 24000 字符，每条任务的事件总量上限为 30 万字符。服务重启后清空列表，Codex 保存的连续会话仍在本机。文件预览上限 500 KiB。
- 运行 `npm test` 做前端语法检查与 Node.js 测试。测试使用临时 Git 仓库和模拟 CLI，无需 Codex 账号。
