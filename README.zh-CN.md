# dsh-dual-model-orchestrator（双模型协作）

[English](README.md)

DeepSeek Harness (DSH) 的按会话双模型协作插件。每个主会话独立指定一位**主导模型（Commander，负责规划、委派、审核与最终交付）**和一位**高性价比执行模型（Worker，通过 `subagent` 子智能体干活）**。新会话默认关闭，各会话互不影响。

## 功能说明

- **按会话隔离**：开关、主导/执行模型对、返工轮数、审核严格度、运行方式都按当前 `sessionId` 保存在 DSH 官方存储域中（`storages/dual_model_sessions/sessions/<sessionId>.json`），不会写入 profile 全局开关，也不会改动其他会话或全局默认模型。
- **默认关闭**：新开会话、从未配置过的会话默认关闭双模型。
- **主导模型严格锁定**：会话开启双模型后，主循环模型通过官方 `agent.model.select()` 接口锁定为所选主导模型，并配有偏离回正与每步前置兜底；在底部模型菜单手动点其他模型会自动弹回主导模型。全程不污染 profile 的全局默认模型。
- **关闭时恢复原模型**：关闭当前会话的双模型并保存后，撤销本会话的双模型提示词，并恢复开启前本会话使用的模型（若开启前有记录）。
- **只通过 `subagent` 委派执行模型**：执行模型只跑在显式指定 `provider` / `model` 的 `subagent` 子代理中，不使用会继承主导模型的 `subagent_fork`。子代理会话本身不会被注入双模型规程或锁定模型。
- **省 Token 编排规程**：委派后台子代理后先结束回合等通知（不空转陪等）、精简自包含任务简报、执行者返回短摘要与 `文件:行号` 定位、限制返工轮数（默认 2 轮，可设 1–8 轮）、同时运行的子代理最多 2 个。
- **跨窗口实时同步**：同一 Host 下多个窗口通过 NDJSON 事件流同步配置变更。

## 使用方法

1. 在**目标主会话**中打开底部输入框的**模型菜单**，点击 **双模型协作**（右侧 `已开启` / `未开启` 只反映当前会话）。
2. 打开「在本会话启用双模型协作」，选择主导模型和执行模型，按需调整最多返工轮数、审核严格度（宽松 / 标准 / 严格）与运行方式（自动执行 / 确认方案后执行）。
3. 点击 **保存并启用**。模型立即锁定（正在流式输出的当次请求不中断，从下一个模型步骤起用新模型）；输入框下方会出现常驻状态条 `2× 双模型 · 主导 … → 执行 …`，并提示当前是否为主导模型在运行。
4. 需要关闭时，回到同一面板关掉开关并点击 **保存配置**。

## 前置条件

- **DSH 版本 `^0.4.0-rc.1`**（见 `package.json` 的 `engines.dsh`，已在 DSH `0.4.0-rc.1` 桌面版实测）。
- 主导模型和执行模型都必须已在你当前 DSH profile 中配置并可路由（保存时会通过 `llm.resolveCallConfig` 校验）。
- **执行模型必须在子智能体允许列表中**：先打开 **设置 → 子智能体 → 模型选择**，开启「允许 Agent 为子智能体选择模型」，并勾选要作为执行模型的模型。未满足时插件会拒绝保存并给出中文提示。
- 纯 JavaScript ESM，无第三方运行时 npm 依赖、无构建脚本、无原生模块，安装时不需要编译授权。

## 安装

### 方式一：Release 预构建包（推荐，免构建）

直接从 GitHub Release 下载预构建包安装，不需要 clone 源码，也不会触发构建脚本确认：

```sh
# DSH 桌面版（Desktop profile 通常叫 desktop）：
dsh plugin --profile desktop add https://github.com/interrice/dsh-dual-model-orchestrator/releases/latest/download/dsh-dual-model-orchestrator.tgz

# 网页版 dsh web（或你自己的 profile 名）：
dsh plugin --profile web add https://github.com/interrice/dsh-dual-model-orchestrator/releases/latest/download/dsh-dual-model-orchestrator.tgz
```

在 **DSH 桌面版**里也可以直接打开 **插件（Plugins）→ 添加插件（Add plugin）**，粘贴上面的 `.tgz` 链接，点 **安装** 后再 **立即启用**。如提示重启，重启一次 DSH 即可。

> 桌面版注意：在 DSH 桌面版中请优先用 **插件 → 添加插件** 界面安装，或命令行显式加 `--profile desktop`。直接跑 `dsh plugin --profile web add ...` 会装进 `web` 配置目录，桌面版窗口里看不到。

### 方式二：从 GitHub 源码安装

在 **DSH 桌面版 → 插件 → 添加插件** 中输入：

```text
github:interrice/dsh-dual-model-orchestrator
```

或命令行（把 `desktop` 换成你的实际 profile 名）：

```sh
dsh plugin --profile desktop add github:interrice/dsh-dual-model-orchestrator
```

### 方式三：插件市场（`dshmarket`）一键安装

等 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 收录 PR 合并、目录刷新后，在 **插件 → 插件市场（Plugin Market）** 搜索 `dual-model-orchestrator` 或 `interrice/dsh-dual-model-orchestrator` 即可一键安装。

## 注意事项与边界

- 双模型开启期间如需更换主导模型，请在本插件面板里改并保存（底部菜单手动切换会被视为偏离锁定并自动弹回）。
- 若锁定的主导模型后续凭证过期、provider 被禁用或模型下架，主循环请求会明确报错，不会悄悄降级偷换其他模型。
- 会话标题生成等辅助模型调用走各自的辅助模型路由，不受主循环锁定影响。
- Host 端接口通过 DSH 官方 `ctx.connection.fetch.register` 注册：`/api/__dual-model/state`（GET）、`/api/__dual-model/save`（POST）、`/api/__dual-model/events`（GET，NDJSON）。插件自身不发起任何外网请求，也不读取或保存任何 API Key。

## 开源协议

MIT，见 [LICENSE](LICENSE)。
