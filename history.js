import { createHash, randomUUID } from 'node:crypto'
import { appendFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

const MAX_PREVIEW = 120

export const historyPath = () => join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), 'dsh-prompt-optimizer', 'history.jsonl')

/** 写操作串行化：append 与 trim 并发时不互相覆盖。 */
let writeQueue = Promise.resolve()
const enqueue = (task) => {
  const run = writeQueue.then(task, task)
  writeQueue = run.then(() => undefined, () => undefined)
  return run
}

/** 12 位短哈希：正文关掉时仍能看出量级与是否重复。 */
export const digest = (text) => createHash('sha256').update(text).digest('hex').slice(0, 12)

const parseLines = (text) => {
  const entries = []
  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (trimmed === '') continue
    try {
      const parsed = JSON.parse(trimmed)
      if (parsed !== null && typeof parsed === 'object') entries.push(parsed)
    } catch {
      // 单行损坏不影响其它记录。
    }
  }
  return entries
}

/** 读全量记录（run 与 outcome 两类），文件不存在视为空。 */
export const readEntries = async () => {
  try {
    return parseLines(await readFile(historyPath(), 'utf8'))
  } catch (error) {
    if (error !== null && typeof error === 'object' && error.code === 'ENOENT') return []
    throw error
  }
}

/** 把 outcome 记录折进对应的 run，按时间倒序返回。 */
export const foldRuns = (entries) => {
  const runs = new Map()
  for (const entry of entries) {
    if (entry.type === 'run' && typeof entry.id === 'string') {
      if (!runs.has(entry.id)) runs.set(entry.id, { ...entry })
      continue
    }
    if (entry.type === 'outcome' && typeof entry.id === 'string' && runs.has(entry.id)) {
      runs.get(entry.id).outcome = entry.outcome
    }
  }
  return [...runs.values()].sort((left, right) => String(right.at).localeCompare(String(left.at)))
}

const preview = (text) => {
  const value = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : ''
  return value.length > MAX_PREVIEW ? value.slice(0, MAX_PREVIEW) + '…' : value
}

/** 一条 run 的对外形态：列表用轻量字段，详情再取全文。 */
export const summarize = (run) => ({
  id: run.id,
  at: run.at,
  trigger: run.trigger,
  provider: run.model === undefined ? '' : run.model.provider,
  model: run.model === undefined ? '' : run.model.model,
  elapsedMs: run.elapsedMs,
  ok: run.ok === true,
  outcome: typeof run.outcome === 'string' ? run.outcome : 'none',
  inputChars: run.input === undefined ? 0 : run.input.chars,
  outputChars: run.output === undefined ? 0 : run.output.chars,
  inputPreview: run.input === undefined ? '' : preview(run.input.text),
  error: typeof run.error === 'string' ? run.error : '',
})

/** 统计：次数、成功率、平均耗时、触发与模型分布、写回采纳率。 */
export const computeStats = (runs) => {
  const total = runs.length
  const okCount = runs.filter((run) => run.ok === true).length
  const applied = runs.filter((run) => run.outcome === 'applied').length
  const decided = runs.filter((run) => run.outcome === 'applied' || run.outcome === 'aborted' || run.outcome === 'rejected').length
  const durations = runs.filter((run) => typeof run.elapsedMs === 'number' && run.elapsedMs > 0).map((run) => run.elapsedMs)
  const triggers = {}
  const models = {}
  for (const run of runs) {
    const trigger = typeof run.trigger === 'string' && run.trigger !== '' ? run.trigger : 'button'
    triggers[trigger] = (triggers[trigger] ?? 0) + 1
    const model = run.model === undefined ? '' : String(run.model.model ?? '')
    if (model !== '') models[model] = (models[model] ?? 0) + 1
  }
  const avgInput = runs.length === 0 ? 0 : Math.round(runs.reduce((sum, run) => sum + (run.input === undefined ? 0 : run.input.chars), 0) / total)
  const avgOutput = runs.length === 0 ? 0 : Math.round(runs.reduce((sum, run) => sum + (run.output === undefined ? 0 : run.output.chars), 0) / total)
  return {
    total,
    ok: okCount,
    failed: total - okCount,
    applied,
    adoptionRate: decided === 0 ? null : Math.round((applied / decided) * 100),
    avgElapsedMs: durations.length === 0 ? null : Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length),
    avgInputChars: avgInput,
    avgOutputChars: avgOutput,
    triggers,
    models,
  }
}

const countRuns = (entries) => entries.reduce((count, entry) => count + (entry.type === 'run' ? 1 : 0), 0)

/** 超出保留条数时重写文件，只留最近的 run 及其 outcome。 */
const trim = async (keep) => {
  const entries = await readEntries()
  if (countRuns(entries) <= keep) return
  const runs = foldRuns(entries).slice(0, keep)
  const keptIds = new Set(runs.map((run) => run.id))
  const outcomes = new Map()
  for (const entry of entries) {
    if (entry.type === 'outcome' && keptIds.has(entry.id)) outcomes.set(entry.id, entry)
  }
  const lines = []
  for (const run of runs) {
    lines.push(JSON.stringify({ ...run, type: 'run', outcome: undefined }))
    if (outcomes.has(run.id)) lines.push(JSON.stringify(outcomes.get(run.id)))
  }
  const path = historyPath()
  const temp = path + '.' + randomUUID() + '.tmp'
  try {
    await writeFile(temp, lines.join('\n') + '\n', 'utf8')
    await rename(temp, path)
  } catch (error) {
    await rm(temp, { force: true }).catch(() => undefined)
    throw error
  }
}

const ensureDir = async () => {
  await mkdir(join(historyPath(), '..'), { recursive: true })
}

/** 追加一条运行记录；返回 id，便于客户端回填 outcome。 */
export const appendRun = async (config, run) => {
  const id = randomUUID()
  if (config.historyEnabled !== true) return id
  await enqueue(async () => {
    await ensureDir()
    await appendFile(historyPath(), JSON.stringify({ type: 'run', id, ...run }) + '\n', 'utf8')
  })
  // 轮转失败不丢已写入的记录。
  await enqueue(() => trim(Math.max(50, Number(config.historyKeep) || 500))).catch(() => undefined)
  return id
}

/** 回填一次写入结果：applied / aborted / rejected。 */
export const appendOutcome = async (config, id, outcome) => {
  if (config.historyEnabled !== true || typeof id !== 'string' || id === '') return
  await enqueue(async () => {
    await ensureDir()
    await appendFile(historyPath(), JSON.stringify({ type: 'outcome', id, outcome }) + '\n', 'utf8')
  })
}

export const clearHistory = async () => {
  await enqueue(() => rm(historyPath(), { force: true }))
}

/** 导出原始 JSONL 文本。 */
export const exportHistory = async () => readFile(historyPath(), 'utf8').catch(() => '')
