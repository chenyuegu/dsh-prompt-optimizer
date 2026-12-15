# dsh-prompt-optimizer

DSH（DeepSeek Harness）插件：在聊天输入框工具行加一个按钮，把当前草稿结合会话上下文改写成更适合 AI agent 执行、更健壮的提示词，并**原地回填**到输入框；另带一个设置页（设置 ▸ 提示词优化），模型、上下文、触发方式、优化器提示词全部可调、保存即生效。

## 合入位置

| 位置 | 内容 |
| --- | --- |
| `conversation.input.right` | 输入框工具行里模型选择器左侧、发送按钮左侧的 28×28 图标按钮 |
| `settings.section` | 设置面板左侧「提示词优化」一屏 |

## 用法

| 触发 | 说明 |
| --- | --- |
| 工具行按钮 | 点击一次：读草稿/选区 → 优化 → 原地替换；忙碌时图标**在原位闪烁**、右侧紧跟已用秒数（如 `3s`），成功/失败为同位置的短标签，无独立浮窗 |
| 选中片段 | 输入框里有选中文字时，按钮只优化并替换该片段（独立撤销步） |
| 失败重试 | 失败时就地显示「重试」短标签，点它重跑一次（失败不会改动草稿） |

消息发送中（`sending`/`submitting`）或命令仲裁期（`adjudicating`）按钮不写回。优化期间草稿被改动或切换了会话则放弃回填并提示；空草稿与忙碌态按钮置灰。

## 设置页

设置 ▸ 提示词优化，六组：

1. **开关**：总开关、工具行按钮、选中片段优先、记录历史、记录全文。
2. **模型与调用**：模式下拉「跟随当前会话 / 指定模型」——选指定后出现 provider、model、reasoningEffort 三个输入框（provider 与 model 必须成对填写，只填一个保存会被拒绝）；另有 `maxTokens`、`temperature`、`timeoutMs`。
3. **上下文**：对话轮数、草稿字数上限、上下文字数上限、是否带 system prompt 摘要与项目信息。
4. **优化器提示词**：整段可编辑，留空使用内置提示词。
5. **试优化**：输入样例点「试优化」，结果就地预览，不写入输入框，也不记入历史。
6. **历史与迭代**：统计（次数 / 成功率 / 平均耗时 / 写回采纳率 / 触发与模型分布）、最近记录列表（点开看原文与输出全文）、`分析并给建议`（模型读最近记录给出参数与提示词调整建议，只展示不改配置）、`导出 JSONL`、`清空历史`。

底部「保存」「恢复默认」，并显示配置文件路径。保存后**下一次优化立即生效**，无需刷新页面或重载插件；设置页改动也会同步到输入框按钮的显隐与触发开关。

## 配置存放

两层，设置页优先级更高：

| 层 | 位置 | 作用 |
| --- | --- | --- |
| 默认值 | profile 的 `cordis.patch.yml`，row id `prompt-optimizer`，`config:` | 首次运行时的默认配置 |
| 覆盖值 | `~/.dsh/dsh-prompt-optimizer/settings.json`（设置页写入） | 实际生效值；删除该文件或点「恢复默认」即回到默认值 |

默认值字段与含义：

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `enabled` | `true` | 总开关 |
| `provider` / `model` | `''` | 都为空 = 跟随当前会话模型；都填 = 固定模型；只填其一会报错 |
| `reasoningEffort` | `''` | 空 = 沿用模型默认/当前会话 |
| `maxTokens` | `2048` | 输出上限 |
| `temperature` | `0.3` | 采样温度 |
| `contextTurns` | `8` | 带最近多少轮对话（0 = 不带） |
| `includeSystemPrompt` | `true` | 带会话 system prompt 摘要（≤2000 字） |
| `includeProjectInfo` | `true` | 带工作目录 / package.json 项目名与描述 / 顶层目录 |
| `maxInputChars` | `6000` | 草稿截断长度 |
| `maxContextChars` | `6000` | 对话上下文截断长度；0 = 完全不带对话 |
| `timeoutMs` | `60000` | 单次优化超时 |
| `systemPrompt` | `''` | 空 = 内置提示词 |
| `buttonEnabled` | `true` | 是否显示工具行按钮 |
| `selectionOnly` | `true` | `true` = 有选区时只优化选区；`false` = 忽略选区，始终优化整稿 |
| `historyEnabled` | `true` | 是否记录优化历史 |
| `historyKeep` | `500` | 保留最近多少条，超出自动删最旧 |
| `historyRecordText` | `true` | 是否记录输入/输出全文；关掉只记长度与哈希 |
| `historyAnalyzeCount` | `30` | 「分析并给建议」最多读取多少条记录 |

## 数据与隐私

- 每次优化会把当前草稿、最近若干轮对话、system prompt 摘要及工作区信息（这三项均可在设置页关闭或调整）发送给你配置的模型服务商；插件本身不向作者或第三方上报数据。
- 设置与历史只保存在本机 `~/.dsh/dsh-prompt-optimizer/`（`settings.json`、`history.jsonl`）。历史默认记录输入/输出全文，可在设置页关闭全文记录、清空或导出。

## 工作原理

```
[Client] 按钮 → POST /api/prompt-optimizer/optimize { sessionId, draft, mode, trigger }
            设置页 → GET/PUT/DELETE /api/prompt-optimizer/settings
        ▼
[Host]  effective = patch 默认值 ← 覆盖 ~/.dsh/dsh-prompt-optimizer/settings.json（按 mtime 读）
        optimize.js：最近 N 轮对话 + system prompt 摘要 + 工作目录/项目信息 + 草稿
        → ctx.llm.prepareCall(...) + stream(...) → 优化后的提示词
        ▼
[Client] 无选区 → setDraft(整稿)；有选区 → captureInsertion + insertText（可 Ctrl+Z）
        → POST /history/outcome {id, applied|aborted|rejected} 回填写回结果

[Host]  每次真实优化追加一行到 ~/.dsh/dsh-prompt-optimizer/history.jsonl（试优化不记录）
        （时间 / 触发 / 模型 / 参数快照 / 输入 / 输出 / 耗时 / 成败），超限按 historyKeep 轮转
```

Host 侧文件分工：

| 文件 | 职责 |
| --- | --- |
| `index.js` | Config、设置存取（JSON 文件 + mtime 缓存）、八条 HTTP 路由、超时与断开处理 |
| `optimize.js` | 上下文拼装、LLM 调用与历史分析提示词；按 mtime 热加载，改提示词逻辑无需重启 |
| `history.js` | 历史 JSONL 的追加、折叠（run + outcome）、统计、轮转、导出 |
| `client.js` | 浏览器单文件：输入框按钮、设置页、状态与重试 |

内部路由 `/api/prompt-optimizer/*` 与同 profile 其它插件一致：本机 Web 服务把路径直接分发给插件处理函数。

## 安装

需要 DSH `0.2.2` 及以上的稳定版，或 `0.3.0-rc.*` 预发布版。

### 命令行

以桌面端 profile `desktop` 为例：

```powershell
dsh plugin --profile desktop add github:chenyuegu/dsh-prompt-optimizer
```

Web 版把 `desktop` 换成 `web`；其他 profile 填对应的 profile 名称。

### 图形界面

打开 **Plugins（插件）→ Add plugin（添加插件）**，在输入框填入：

```text
github:chenyuegu/dsh-prompt-optimizer
```

然后安装并启用。也可以直接填入该仓库的 Git 地址，或本机插件目录的绝对路径。安装后若未自动启用，在 Plugins 中打开它。

本插件零构建、无安装脚本、无原生依赖。首次安装可热生效；重装/升级后如果浏览器侧没变化，重启桌面端。

## 卸载

在 **Plugins（插件）→ 已安装插件** 中移除 `dsh-prompt-optimizer`。

如需连设置和历史一起清掉，再删除 `~/.dsh/dsh-prompt-optimizer/`。

## 已知限制

- 右键菜单未做：composer 草稿区没有官方 contextmenu 触发点，「选中片段优化」用按钮覆盖。
- 整稿替换走 `inputActions.setDraft`，不产生独立撤销步（选区替换是独立的）；发送中拒绝写回。
- 每次优化是一次独立模型调用，会消耗 token；只在触发时发起，不做自动优化。
- 客户端请求超时 = 设置里的 `timeoutMs` + 5 秒兜底，与 Host 侧超时对齐。
- 设置页只接受合法类型：数字字段传非数字（布尔 / 数组 / 数字字符串）会被丢弃并回落当前生效值，整数字段会取整；未知字段忽略。
- 部分 provider 要求请求带会话标识头，Host 侧用 `prompt-optimizer-<sessionId>` 作为优化请求的路由标识，与会话本身隔离。
- 上下文只取 user/assistant 文本消息与 system prompt；tool/developer 消息不纳入。
- 设置页保存到本机 DSH 主目录，跟随这台机器而不是某个浏览器。
- 历史存在本机 `~/.dsh/dsh-prompt-optimizer/history.jsonl`；`historyRecordText: false` 时不存正文，只存长度与短哈希；「分析并给建议」是一次独立模型调用，会消耗 token。
- 历史不区分「用户写回后又手改」这类细粒度采纳：`outcome` 只表示当时是否成功写回。

## 验证状态

- Host：`/config`、`/settings`（GET/PUT/DELETE）、`/optimize` 均已实测；真实会话上下文返回 200 与优化文本；关闭总开关后 `/optimize` 返回 503；非 POST → 405、非法 JSON → 400、空草稿 → 400、超限请求体 → 413；设置写入后 `/settings` 与 `/config` 同步反映，删除设置文件后回到默认。
- Client：无浏览器冒烟测试覆盖模块加载、两个槽注册（输入框按钮 / 设置页）、按钮启用态、点击写回、选区替换与失败不整稿覆盖、标准 props 缺失时走 `conversation.input.shell` 兜底、设置页渲染与取数、卸载清理；全部通过。
- 终检：独立只读审查三轮；第三轮针对设置页发现 1 个严重项（「指定模型」模式不可达）与若干建议，已全部修复。
- 设置页回归：冒烟升级为带状态的 React 桩，覆盖「加载配置 → 切到指定模型 → provider/model 字段出现 → 保存时携带 provider/model」；Host 侧验证了半填 400、空 values 等价恢复默认、`/config` 下发 `timeoutMs`。
- 历史：`/history`（列表+统计）、`/history/item`、`/history/outcome`（applied/aborted/rejected 校验）、`/history/export`（NDJSON 附件）、`DELETE /history`、`/history/analyze`（真实模型分析，返回建议文本）均已实测；写入后列表统计同步、清空后文件移除。
- 冒烟新增断言：设置页加载历史列表、优化请求带 `trigger`、写回成功后回填 `outcome=applied`。
- 历史层：临时 `DSH_HOME` 下实测追加/折叠/统计/outcome/轮转/并发写与清空，全部通过；Host 与客户端为静态审查，未做 GUI 冒烟。
- 状态反馈已改为内联：无浮窗、无绝对定位元素；冒烟断言「bundle 内不再包含 po-pill 浮窗样式、内联状态样式存在」。浏览器内实际观感（闪烁节奏、秒数宽度对布局的挤压）仍需在 GUI 确认。
