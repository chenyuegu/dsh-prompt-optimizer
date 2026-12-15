import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { appendOutcome, appendRun, clearHistory, computeStats, digest, exportHistory, foldRuns, historyPath, readEntries, summarize } from './history.js'
import z from '@deepseek-ai/schemastery'

export const name = 'dsh-prompt-optimizer'

/** llm / sessions 是核心；workingDirectory 只在拼项目信息时用，缺失时降级。 */
export const inject = ['llm', 'sessions', 'agentDefaultModel', 'webServer']

const CONFIG_PATH = '/api/prompt-optimizer/config'
const SETTINGS_PATH = '/api/prompt-optimizer/settings'
const OPTIMIZE_PATH = '/api/prompt-optimizer/optimize'
const HISTORY_PATH = '/api/prompt-optimizer/history'
const HISTORY_ITEM_PATH = '/api/prompt-optimizer/history/item'
const HISTORY_OUTCOME_PATH = '/api/prompt-optimizer/history/outcome'
const HISTORY_ANALYZE_PATH = '/api/prompt-optimizer/history/analyze'
const HISTORY_EXPORT_PATH = '/api/prompt-optimizer/history/export'
/** 草稿上限 20 万字符，中文 JSON 转义后最坏约 1.2MB。 */
const MAX_BODY_BYTES = 2 * 1024 * 1024

export const Config = z.object({
  enabled: z.boolean().default(true),
  provider: z.string().default(''),
  model: z.string().default(''),
  reasoningEffort: z.string().default(''),
  maxTokens: z.number().step(1).min(64).max(8192).default(2048),
  temperature: z.number().min(0).max(2).default(0.3),
  contextTurns: z.number().step(1).min(0).max(50).default(8),
  includeSystemPrompt: z.boolean().default(true),
  includeProjectInfo: z.boolean().default(true),
  maxInputChars: z.number().step(1).min(200).max(200000).default(6000),
  maxContextChars: z.number().step(1).min(0).max(200000).default(6000),
  timeoutMs: z.number().step(1).min(5000).max(600000).default(60000),
  systemPrompt: z.string().default(''),
  buttonEnabled: z.boolean().default(true),
  selectionOnly: z.boolean().default(true),
  historyEnabled: z.boolean().default(true),
  historyKeep: z.number().step(1).min(50).max(10000).default(500),
  historyRecordText: z.boolean().default(true),
  historyAnalyzeCount: z.number().step(1).min(5).max(100).default(30),
})

/** 设置页可写的字段与其合法范围；patch 里的 Config 只当初始默认值。 */
const FIELD_RULES = {
  enabled: ['boolean'],
  provider: ['string', 0, 200],
  model: ['string', 0, 200],
  reasoningEffort: ['string', 0, 40],
  maxTokens: ['number', 64, 8192, 'int'],
  temperature: ['number', 0, 2],
  contextTurns: ['number', 0, 50, 'int'],
  includeSystemPrompt: ['boolean'],
  includeProjectInfo: ['boolean'],
  maxInputChars: ['number', 200, 200000, 'int'],
  maxContextChars: ['number', 0, 200000, 'int'],
  timeoutMs: ['number', 5000, 600000, 'int'],
  systemPrompt: ['string', 0, 20000],
  buttonEnabled: ['boolean'],
  selectionOnly: ['boolean'],
  historyEnabled: ['boolean'],
  historyKeep: ['number', 50, 10000, 'int'],
  historyRecordText: ['boolean'],
  historyAnalyzeCount: ['number', 5, 100, 'int'],
}

/** 设置文件放在 DSH 主目录下，与其它第三方插件一致。 */
const settingsFile = () => join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), 'dsh-prompt-optimizer', 'settings.json')

/** 只保留已知字段的合法值，其余回落到基线。 */
const normalize = (input, base) => {
  const source = input !== null && typeof input === 'object' ? input : {}
  const merged = {}
  for (const [key, rule] of Object.entries(FIELD_RULES)) {
    const fallback = base[key]
    merged[key] = fallback
    if (!(key in source)) continue
    const value = source[key]
    if (rule[0] === 'boolean') {
      if (typeof value === 'boolean') merged[key] = value
      continue
    }
    if (rule[0] === 'number') {
      // 只接受真正的 number：布尔/数组/数字字符串都不算，避免 true -> 1 这类隐式转换。
      if (typeof value !== 'number' || !Number.isFinite(value)) continue
      if (value < rule[1] || value > rule[2]) continue
      merged[key] = rule[3] === 'int' ? Math.round(value) : value
      continue
    }
    if (typeof value === 'string') merged[key] = value.slice(0, rule[2] ?? 200)
  }
  return merged
}

/** 优化逻辑按文件 mtime 做 revision：改提示词/取上下文逻辑无需重启，mtime 未变则复用模块。 */
let coreRevision
let coreModule
const loadCore = async () => {
  const url = new URL('./optimize.js', import.meta.url)
  const revision = String((await stat(url)).mtimeMs)
  if (coreModule !== undefined && coreRevision === revision) return coreModule
  coreModule = await import(url.href + '?rev=' + revision)
  coreRevision = revision
  return coreModule
}

/** 按 mtime 缓存读取设置文件；读不到就表示没有覆盖，全部用基线。 */
const createSettingsStore = (logger) => {
  let revision
  let saved = {}
  return {
    async read() {
      const path = settingsFile()
      try {
        const info = await stat(path)
        const next = String(info.mtimeMs)
        if (revision === next) return saved
        const parsed = JSON.parse(await readFile(path, 'utf8'))
        saved = parsed !== null && typeof parsed === 'object' ? parsed : {}
        revision = next
        return saved
      } catch (error) {
        // 文件不存在属正常；其它读取/解析失败要留痕，不能静默回默认。
        if (error !== null && typeof error === 'object' && error.code !== 'ENOENT') {
          logger?.warn?.('[prompt-optimizer] settings unreadable: ' + messageOf(error))
        }
        saved = {}
        revision = undefined
        return saved
      }
    },
    async write(values) {
      const path = settingsFile()
      if (Object.keys(values).length === 0) {
        await rm(path, { force: true })
        revision = undefined
        saved = {}
        return
      }
      await mkdir(join(path, '..'), { recursive: true })
      const temp = path + '.' + randomUUID() + '.tmp'
      await writeFile(temp, JSON.stringify(values, null, 2) + '\n', 'utf8')
      await rename(temp, path)
      revision = undefined
      saved = {}
    },
  }
}

class BodyTooLarge extends Error {
  constructor() {
    super('请求体过大')
    this.name = 'BodyTooLarge'
  }
}

/** 读取并限制请求体大小；超限抛错，由调用方转 413。 */
const readBody = async (req) => {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new BodyTooLarge()
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

/** 统一的 JSON 响应出口。 */
const sendJson = (res, status, payload) => {
  if (res.headersSent || res.writableEnded) return
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(payload))
}

/** 错误对象转一句可展示文本，过长截断。 */
const messageOf = (error) => {
  const text = error instanceof Error ? error.message : String(error)
  return text.length > 500 ? text.slice(0, 500) + '…' : text
}

export const apply = (ctx, config) => {
  const logger = ctx.logger
  const store = createSettingsStore(logger)
  const defaults = normalize(config, config)
  const effective = async () => normalize(await store.read(), defaults)

  /** GET /api/prompt-optimizer/config：向浏览器下发触发开关、模型与超时配置。 */
  const onConfig = async (req, res) => {
    const values = await effective()
    sendJson(res, 200, {
      ok: true,
      enabled: values.enabled,
      trigger: {
        button: values.buttonEnabled,
        selectionOnly: values.selectionOnly,
      },
      model: { provider: values.provider, model: values.model },
      timeoutMs: values.timeoutMs,
    })
  }

  /** GET /api/prompt-optimizer/settings：设置页读取当前生效值、默认值与文件路径。 */
  const onReadSettings = async (req, res) => {
    const values = await effective()
    const saved = await store.read()
    sendJson(res, 200, { ok: true, values, defaults, overridden: Object.keys(saved).length > 0, path: settingsFile() })
  }

  /** PUT /api/prompt-optimizer/settings：设置页保存；values 为空对象表示恢复默认（等价 DELETE）。 */
  const onWriteSettings = async (req, res) => {
    if (req.method !== 'PUT' && req.method !== 'POST') {
      sendJson(res, 405, { ok: false, error: '仅支持 PUT' })
      return
    }
    let body
    try {
      body = JSON.parse(await readBody(req))
    } catch (error) {
      if (error instanceof BodyTooLarge) {
        sendJson(res, 413, { ok: false, error: '请求体过大' })
        return
      }
      sendJson(res, 400, { ok: false, error: '请求体不是合法 JSON：' + messageOf(error) })
      return
    }
    const incoming = body !== null && typeof body === 'object' && body.values !== null && typeof body.values === 'object' ? body.values : null
    if (incoming === null) {
      sendJson(res, 400, { ok: false, error: '缺少 values 字段' })
      return
    }
    try {
      if (Object.keys(incoming).length === 0) {
        await store.write({})
        sendJson(res, 200, { ok: true, values: defaults, defaults, overridden: false, path: settingsFile() })
        return
      }
      const next = normalize(incoming, await effective())
      if ((next.provider === '') !== (next.model === '')) {
        sendJson(res, 400, { ok: false, error: 'provider 与 model 必须同时填写，或同时留空' })
        return
      }
      await store.write(next)
      sendJson(res, 200, { ok: true, values: next, defaults, overridden: true, path: settingsFile() })
    } catch (error) {
      logger?.warn?.('[prompt-optimizer] save settings failed: ' + messageOf(error))
      sendJson(res, 500, { ok: false, error: '保存设置失败（详见宿主日志）' })
    }
  }

  /** DELETE /api/prompt-optimizer/settings：清除覆盖，恢复 patch 默认。 */
  const onResetSettings = async (req, res) => {
    try {
      await store.write({})
      sendJson(res, 200, { ok: true, values: defaults, defaults, overridden: false, path: settingsFile() })
    } catch (error) {
      sendJson(res, 500, { ok: false, error: messageOf(error) })
    }
  }

  /** POST /api/prompt-optimizer/optimize：校验入参 → 组装上下文 → 调模型 → 回传文本。 */
  const onOptimize = async (req, res) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { ok: false, error: '仅支持 POST' })
      return
    }
    const settings = await effective()
    if (!settings.enabled) {
      sendJson(res, 503, { ok: false, error: '提示词优化器已在配置中关闭' })
      return
    }
    let request
    if (Number(req.headers['content-length'] ?? 0) > MAX_BODY_BYTES) {
      sendJson(res, 413, { ok: false, error: '请求体过大' })
      return
    }
    try {
      request = JSON.parse(await readBody(req))
    } catch (error) {
      if (error instanceof BodyTooLarge) {
        sendJson(res, 413, { ok: false, error: '请求体过大' })
        return
      }
      sendJson(res, 400, { ok: false, error: '请求体不是合法 JSON：' + messageOf(error) })
      return
    }
    if (request === null || typeof request !== 'object' || typeof request.draft !== 'string') {
      sendJson(res, 400, { ok: false, error: '缺少 draft 字段' })
      return
    }
    if (request.draft.trim() === '') {
      sendJson(res, 400, { ok: false, error: '草稿为空' })
      return
    }
    let session
    if (typeof request.sessionId === 'string' && request.sessionId !== '') {
      try {
        session = ctx.sessions.get(request.sessionId)
      } catch {
        session = undefined
      }
    }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(new Error('优化超时')), settings.timeoutMs)
    const onClientGone = () => {
      if (!res.writableEnded) controller.abort(new Error('客户端已断开'))
    }
    res.on('close', onClientGone)
    const startedAt = Date.now()
    const trigger = typeof request.trigger === 'string' && request.trigger !== '' ? request.trigger : 'button'
    /** 一次运行的参数快照：只记与效果/成本相关的项，正文按开关截取。 */
    const recordBase = () => ({
      at: new Date().toISOString(),
      trigger,
      mode: request.mode === 'selection' ? 'selection' : 'draft',
      params: {
        temperature: settings.temperature,
        maxTokens: settings.maxTokens,
        contextTurns: settings.contextTurns,
        includeSystemPrompt: settings.includeSystemPrompt,
        includeProjectInfo: settings.includeProjectInfo,
        maxInputChars: settings.maxInputChars,
        maxContextChars: settings.maxContextChars,
        systemPromptChars: settings.systemPrompt.length,
        systemPromptHash: digest(settings.systemPrompt),
      },
      input: {
        chars: request.draft.length,
        text: settings.historyRecordText === true ? request.draft : '',
        hash: digest(request.draft),
      },
    })
    /** 历史写入失败不影响优化本体。 */
    const recordRun = async (config, run) => {
      try {
        return await appendRun(config, run)
      } catch (error) {
        logger?.warn?.('[prompt-optimizer] history write failed: ' + messageOf(error))
        return ''
      }
    }
    try {
      const core = await loadCore()
      const result = await core.generatePrompt(
        ctx,
        settings,
        session,
        { sessionId: request.sessionId, draft: request.draft, mode: request.mode },
        controller.signal,
      )
      const elapsedMs = Date.now() - startedAt
      const historyId = trigger === 'test' ? '' : await recordRun(settings, {
        ...recordBase(),
        model: { provider: result.route.provider, model: result.route.model },
        output: {
          chars: result.text.length,
          text: settings.historyRecordText === true ? result.text : '',
          hash: digest(result.text),
        },
        elapsedMs,
        ok: true,
      })
      sendJson(res, 200, {
        ok: true,
        id: historyId,
        text: result.text,
        meta: { provider: result.route.provider, model: result.route.model, elapsedMs },
      })
    } catch (error) {
      logger?.warn?.('[prompt-optimizer] optimize failed: ' + messageOf(error))
      if (trigger !== 'test') {
        await recordRun(settings, {
          ...recordBase(),
          elapsedMs: Date.now() - startedAt,
          ok: false,
          error: messageOf(error),
        })
      }
      sendJson(res, 500, { ok: false, error: '优化失败（详见宿主日志）' })
    } finally {
      clearTimeout(timer)
      res.off('close', onClientGone)
    }
  }

  /** 设置端点：GET 读、PUT/POST 写、DELETE 恢复默认（同一路径按方法分派）。 */
  const onSettings = async (req, res) => {
    if (req.method === 'GET') {
      await onReadSettings(req, res)
      return
    }
    if (req.method === 'DELETE') {
      await onResetSettings(req, res)
      return
    }
    await onWriteSettings(req, res)
  }


  /** GET /history：统计 + 分页列表；DELETE：清空。 */
  const onHistory = async (req, res) => {
    if (req.method === 'DELETE') {
      try {
        await clearHistory()
        sendJson(res, 200, { ok: true })
      } catch (error) {
        logger?.warn?.('[prompt-optimizer] clear history failed: ' + messageOf(error))
        sendJson(res, 500, { ok: false, error: '清空失败（详见宿主日志）' })
      }
      return
    }
    try {
      const runs = foldRuns(await readEntries())
      const url = new URL(req.url ?? '/', 'http://127.0.0.1')
      const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit')) || 20))
      const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0)
      const settings = await effective()
      sendJson(res, 200, {
        ok: true,
        enabled: settings.historyEnabled === true,
        recordText: settings.historyRecordText === true,
        keep: settings.historyKeep,
        total: runs.length,
        offset,
        limit,
        stats: computeStats(runs),
        items: runs.slice(offset, offset + limit).map(summarize),
        path: historyPath(),
      })
    } catch (error) {
      logger?.warn?.('[prompt-optimizer] read history failed: ' + messageOf(error))
      sendJson(res, 500, { ok: false, error: '读取历史失败（详见宿主日志）' })
    }
  }

  /** GET /history/item?id=：单条记录全文。 */
  const onHistoryItem = async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1')
      const id = url.searchParams.get('id')
      if (typeof id !== 'string' || id === '') {
        sendJson(res, 400, { ok: false, error: '缺少 id' })
        return
      }
      const run = foldRuns(await readEntries()).find((item) => item.id === id)
      if (run === undefined) {
        sendJson(res, 404, { ok: false, error: '记录不存在' })
        return
      }
      sendJson(res, 200, { ok: true, run })
    } catch (error) {
      logger?.warn?.('[prompt-optimizer] read history item failed: ' + messageOf(error))
      sendJson(res, 500, { ok: false, error: '读取记录失败（详见宿主日志）' })
    }
  }

  /** POST /history/outcome：客户端回填写回结果。 */
  const onHistoryOutcome = async (req, res) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { ok: false, error: '仅支持 POST' })
      return
    }
    let body
    try {
      body = JSON.parse(await readBody(req))
    } catch (error) {
      if (error instanceof BodyTooLarge) {
        sendJson(res, 413, { ok: false, error: '请求体过大' })
        return
      }
      sendJson(res, 400, { ok: false, error: '请求体不是合法 JSON' })
      return
    }
    const outcome = body === null || typeof body !== 'object' ? '' : String(body.outcome ?? '')
    if (!['applied', 'aborted', 'rejected'].includes(outcome)) {
      sendJson(res, 400, { ok: false, error: 'outcome 只能是 applied/aborted/rejected' })
      return
    }
    try {
      await appendOutcome(await effective(), body.id, outcome)
      sendJson(res, 200, { ok: true })
    } catch (error) {
      logger?.warn?.('[prompt-optimizer] append outcome failed: ' + messageOf(error))
      sendJson(res, 500, { ok: false, error: '写入结果失败' })
    }
  }

  /** POST /history/analyze：模型读历史，给出参数/提示词调整建议。 */
  const onHistoryAnalyze = async (req, res) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { ok: false, error: '仅支持 POST' })
      return
    }
    const settings = await effective()
    if (!settings.enabled) {
      sendJson(res, 503, { ok: false, error: '提示词优化器已在配置中关闭' })
      return
    }
    const runs = foldRuns(await readEntries())
    if (runs.length === 0) {
      sendJson(res, 200, { ok: false, error: '还没有历史记录' })
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(new Error('分析超时')), settings.timeoutMs)
    try {
      const core = await loadCore()
      const result = await core.analyzeHistory(ctx, settings, { stats: computeStats(runs), runs }, controller.signal)
      sendJson(res, 200, { ok: true, text: result.text, meta: { provider: result.route.provider, model: result.route.model, samples: Math.min(runs.length, Number(settings.historyAnalyzeCount) || 30) } })
    } catch (error) {
      logger?.warn?.('[prompt-optimizer] analyze history failed: ' + messageOf(error))
      sendJson(res, 500, { ok: false, error: '分析失败（详见宿主日志）' })
    } finally {
      clearTimeout(timer)
    }
  }

  /** GET /history/export：下载原始 JSONL。 */
  const onHistoryExport = async (req, res) => {
    try {
      const text = await exportHistory()
      if (res.headersSent || res.writableEnded) return
      res.statusCode = 200
      res.setHeader('content-type', 'application/x-ndjson; charset=utf-8')
      res.setHeader('content-disposition', 'attachment; filename="prompt-optimizer-history.jsonl"')
      res.setHeader('cache-control', 'no-store')
      res.end(text)
    } catch (error) {
      logger?.warn?.('[prompt-optimizer] export history failed: ' + messageOf(error))
      sendJson(res, 500, { ok: false, error: '导出失败（详见宿主日志）' })
    }
  }

  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: CONFIG_PATH, handler: onConfig }), 'prompt-optimizer: config route')
  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: SETTINGS_PATH, handler: onSettings }), 'prompt-optimizer: settings route')
  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: OPTIMIZE_PATH, handler: onOptimize }), 'prompt-optimizer: optimize route')
  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: HISTORY_PATH, handler: onHistory }), 'prompt-optimizer: history route')
  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: HISTORY_ITEM_PATH, handler: onHistoryItem }), 'prompt-optimizer: history item route')
  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: HISTORY_OUTCOME_PATH, handler: onHistoryOutcome }), 'prompt-optimizer: history outcome route')
  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: HISTORY_ANALYZE_PATH, handler: onHistoryAnalyze }), 'prompt-optimizer: history analyze route')
  ctx.effect(() => ctx.webServer.register({ kind: 'exact', path: HISTORY_EXPORT_PATH, handler: onHistoryExport }), 'prompt-optimizer: history export route')
}
