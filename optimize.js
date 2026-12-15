import { readFile, readdir } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { createUserMessage } from '@deepseek-ai/dsh-llm'

const TRUNCATED = '\n…[已截断]'

export const DEFAULT_SYSTEM_PROMPT = `你是「AI agent 提示词工兵」。用户会把他在编程 agent（DeepSeek Harness）输入框里写的草稿交给你，并附上该会话的上下文。

把你的任务理解为：把草稿改写成一份健壮、可直接执行、符合 AI agent 工作范式的提示词。

改写要求：
1. 保留用户原始意图与语言：中文草稿输出中文，英文草稿输出英文；不要替用户改需求，只把需求说清楚。
2. 补全执行要素【目标】【上下文】【约束】【验收标准】【输出格式】，用户没给的信息不要臆造路径、命令、版本号、文件名，缺失处写 [待确认: 具体问题]。
3. 面向 agent 的可执行性：先读后改、最小变更、可验证、报告改动；涉及代码时给出具体文件与命令；有多个方案时给出取舍而不是罗列。
4. 消除歧义：把「优化一下」「弄好」「看看哪里不对」改成可判定的具体标准。
5. 长度与信息量匹配，通常不超过原文 4 倍；不要扩写无关背景。
6. 只输出优化后的提示词正文：不要解释、不要前后缀、不要 Markdown 围栏，不要以「优化后的提示词：」开头。`

/** 按字符上限截断，0 表示不保留，且不切断代理对。 */
const clip = (text, max) => {
  const value = typeof text === 'string' ? text : ''
  if (!Number.isFinite(max) || max <= 0) return ''
  if (value.length <= max) return value
  let end = max
  const code = value.charCodeAt(end - 1)
  if (code >= 0xd800 && code <= 0xdbff) end -= 1
  return value.slice(0, end) + TRUNCATED
}

/** 把消息内容里的 text 块拼成纯文本。 */
const textOfContent = (content) => {
  if (!Array.isArray(content)) return ''
  return content
    .filter((block) => block !== null && block !== undefined && block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n')
    .trim()
}

/** 从模型实际看到的消息里取最近 N 轮 user/assistant 文本。 */
const recentTurns = (messages, turns) => {
  if (turns <= 0) return []
  const conversation = messages.filter((message) => message.role === 'user' || message.role === 'assistant')
  const picked = []
  let seenUser = 0
  for (let index = conversation.length - 1; index >= 0; index -= 1) {
    const message = conversation[index]
    if (message.role === 'user') {
      seenUser += 1
      if (seenUser > turns) break
    }
    const text = textOfContent(message.content)
    if (text !== '') picked.push({ role: message.role, text })
  }
  return picked.reverse()
}

/** 取会话里渲染后的 system prompt 文本。 */
const systemText = (messages) => {
  const system = messages.find((message) => message.role === 'system')
  return system === undefined ? '' : textOfContent(system.content)
}

/** 采集工作目录、项目名与顶层目录，供优化器判断项目语境。 */
const projectInfo = async (ctx, session) => {
  let cwd = process.cwd()
  try {
    if (session !== undefined && ctx.workingDirectory !== undefined) {
      const resolved = ctx.workingDirectory.get(session)
      if (typeof resolved === 'string' && resolved !== '') cwd = resolved
    }
  } catch {
    // 工作目录不可用时退回进程 cwd，不影响优化本体。
  }
  const info = { cwd, title: '', description: '', entries: [] }
  try {
    const manifest = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'))
    if (typeof manifest.name === 'string') info.title = manifest.name
    if (typeof manifest.description === 'string') info.description = manifest.description
  } catch {
    // 没有 package.json 就不是 Node 项目，只报目录。
  }
  try {
    const entries = await readdir(cwd, { withFileTypes: true })
    info.entries = entries
      .filter((entry) => entry.isDirectory() && entry.name !== 'node_modules' && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .slice(0, 12)
  } catch {
    // 目录不可读时只报工作目录。
  }
  return info
}

/** 组装交给优化器的上下文块，受各段字数上限约束。 */
const buildContextBlock = async (ctx, config, messages, request, session) => {
  const sections = []
  if (messages !== undefined) {
    if (config.contextTurns > 0 && config.maxContextChars > 0) {
      const turns = recentTurns(messages, config.contextTurns)
      if (turns.length > 0) {
        const lines = turns.map((turn) => `${turn.role === 'user' ? '用户' : '助手'}：${clip(turn.text, 1200)}`)
        sections.push('## 会话最近对话\n' + clip(lines.join('\n\n'), config.maxContextChars))
      }
    }
    if (config.includeSystemPrompt) {
      const system = systemText(messages)
      if (system !== '') sections.push('## 会话 system prompt 摘要\n' + clip(system, 2000))
    }
  }
  if (config.includeProjectInfo) {
    const info = await projectInfo(ctx, session)
    const lines = [`工作目录：${info.cwd}`]
    if (info.title !== '') lines.push(`项目：${info.title}${info.description === '' ? '' : ' — ' + info.description}`)
    if (info.entries.length > 0) lines.push(`顶层目录：${info.entries.join('、')}`)
    sections.push('## 工作区\n' + lines.join('\n'))
  }
  const label = request.mode === 'selection' ? '输入框选中片段' : '输入框正文'
  sections.push(`## 待优化的草稿（${label}）\n` + clip(request.draft, config.maxInputChars))
  return sections.join('\n\n')
}

/** 解析本次调用的模型路由：配置优先，缺省跟随当前会话；provider/model 必须成对出现。 */
const resolveRoute = (ctx, config) => {
  if ((config.provider === '') !== (config.model === '')) {
    throw new Error('provider 与 model 必须同时填写，或同时留空以跟随当前会话模型')
  }
  if (config.provider !== '' && config.model !== '') {
    return {
      provider: config.provider,
      model: config.model,
      ...(config.reasoningEffort === '' ? {} : { reasoningEffort: config.reasoningEffort }),
    }
  }
  const selection =
    ctx.agentDefaultModel === undefined || ctx.agentDefaultModel === null ? undefined : ctx.agentDefaultModel.currentSelection()
  if (selection === undefined || selection === null || typeof selection.provider !== 'string' || typeof selection.model !== 'string') {
    throw new Error('没有可用的模型：请在插件配置里填 provider/model')
  }
  const route = { provider: selection.provider, model: selection.model }
  const effort = config.reasoningEffort === '' ? selection.reasoningEffort : config.reasoningEffort
  if (effort !== undefined && effort !== null && effort !== '') route.reasoningEffort = effort
  return route
}

/** 把 finish 分块里的失败信息压成一句可展示的文字。 */
const failureText = (reason) => {
  const failure = reason.failure === undefined || reason.failure === null ? {} : reason.failure
  const code = failure.code === undefined ? 'UNKNOWN' : String(failure.code)
  const detail = failure.message === undefined ? '' : String(failure.message)
  return `${code}${detail === '' ? '' : ' ' + detail}`
}

/** 一次优化调用：拼上下文 → 请求模型 → 返回纯文本提示词。 */
export const generatePrompt = async (ctx, config, session, request, signal) => {
  const route = resolveRoute(ctx, config)
  const system = config.systemPrompt.trim() === '' ? DEFAULT_SYSTEM_PROMPT : config.systemPrompt
  let messages
  if (session !== undefined) {
    try {
      messages = session.deriveMessages()
    } catch {
      messages = undefined
    }
  }
  const userBlock = await buildContextBlock(ctx, config, messages, request, session)
  const trimmed = await streamText(ctx, route, config, { system, userText: userBlock, sessionId: request.sessionId }, signal)
  return { text: trimmed, route: { provider: route.provider, model: route.model } }
}

/** 历史分析用的固定提示词：只给建议，不改配置。 */
const ANALYSIS_SYSTEM = `你是「AI agent 提示词优化器」的调参顾问。用户会把最近若干次优化的记录交给你：每次包含时间、触发方式、所用模型、耗时、参数快照、输入草稿、输出结果、是否写回采纳。

任务：基于这些数据，给出下一轮该怎么调的**具体建议**，让优化效果更好、成本更低。

输出结构（纯文本，不要 Markdown 表格，不要围栏）：
1. 现状诊断：3-5 条，基于数字与例子，不空泛。
2. 参数建议：逐项给「参数 当前值 → 建议值（理由）」，只动数据支持要动的项；没有依据就写「维持」。
3. 提示词改进：针对 systemPrompt 的 1-3 条具体改法（可给替换句式）。
4. 不建议动的项：说明为什么。
5. 风险与验证：改完怎么验证是否变好（看哪些指标）。

约束：只依据给出的记录，不臆造不存在的样本；样本量小于 10 条时先说明置信度低；不要建议改与效果无关的开关。`

/** 把记录压成分析输入，控制总长度。 */
const buildAnalysisInput = (stats, runs, limit) => {
  const lines = [
    '## 统计',
    JSON.stringify(stats, null, 2),
    '',
    '## 记录（最多 ' + limit + ' 条，新的在前）',
  ]
  for (const run of runs.slice(0, limit)) {
    const params = run.params === undefined ? {} : run.params
    lines.push(
      [
        '---',
        `时间：${run.at}`,
        `触发：${run.trigger}｜模型：${run.model === undefined ? '?' : run.model.model}｜耗时：${run.elapsedMs}ms｜结果：${run.ok ? '成功' : '失败'}｜写回：${run.outcome ?? 'none'}`,
        `参数：temperature=${params.temperature} maxTokens=${params.maxTokens} contextTurns=${params.contextTurns} systemPrompt摘要=${params.includeSystemPrompt} 项目信息=${params.includeProjectInfo} 输入上限=${params.maxInputChars} 上下文上限=${params.maxContextChars} 提示词字数=${params.systemPromptChars}`,
        `输入（${run.input === undefined ? 0 : run.input.chars} 字）：${clip(run.input === undefined ? '' : run.input.text, 1200)}`,
        `输出（${run.output === undefined ? 0 : run.output.chars} 字）：${clip(run.output === undefined ? '' : run.output.text, 1600)}`,
      ].join('\n'),
    )
  }
  return lines.join('\n')
}

/** 让模型读历史给出参数/提示词调整建议；只产出文字，不改配置。 */
export const analyzeHistory = async (ctx, config, payload, signal) => {
  const route = resolveRoute(ctx, config)
  const userText = buildAnalysisInput(payload.stats, payload.runs, Number(config.historyAnalyzeCount) || 30)
  const text = await streamText(ctx, route, config, { system: ANALYSIS_SYSTEM, userText, sessionId: '' }, signal)
  return { text, route: { provider: route.provider, model: route.model } }
}

/** 统一的模型调用：拼请求、收流、校验 finish，返回纯文本。 */
const streamText = async (ctx, route, config, payload, signal) => {
  const message = createUserMessage({
    content: [{ type: 'text', text: payload.userText }],
    source: { kind: 'user' },
  })
  const call = await ctx.llm.prepareCall(
    {
      provider: route.provider,
      model: route.model,
      maxTokens: config.maxTokens,
      temperature: config.temperature,
      ...(route.reasoningEffort === undefined ? {} : { reasoningEffort: route.reasoningEffort }),
    },
    signal,
  )
  const options = {
    ...call.config,
    messages: [message],
    system: payload.system,
    signal,
    // 部分 provider（如 opencode-go）要求请求带会话标识做路由，缺失会 400；
    // 这里给优化请求一个独立前缀，避免与会话本身的请求混淆。
    sessionId: 'prompt-optimizer-' + (typeof payload.sessionId === 'string' && payload.sessionId !== '' ? payload.sessionId : randomUUID()),
  }
  let text = ''
  let finish
  const kinds = new Set()
  for await (const chunk of call.stream(options)) {
    kinds.add(chunk.type)
    if (chunk.type === 'text-delta') text += chunk.text
    if (chunk.type === 'finish') finish = chunk.reason
  }
  if (finish !== undefined && finish !== null && finish.kind === 'error') {
    throw new Error('模型调用失败：' + failureText(finish) + ' [chunks=' + [...kinds].join(',') + ']')
  }
  if (finish !== undefined && finish !== null && finish.kind === 'aborted') throw new Error('模型调用被取消')
  const trimmed = text.trim()
  if (trimmed === '') {
    throw new Error('模型没有返回文本' + (finish === undefined ? '（没有收到 finish 分块）' : '（finish=' + String(finish.kind) + '）') + ' [chunks=' + [...kinds].join(',') + ']')
  }
  return trimmed
}
