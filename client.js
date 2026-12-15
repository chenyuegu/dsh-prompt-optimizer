window.__ModuleLoader__.load({
  id: 'dsh-prompt-optimizer',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'promptOptimizer'
    const CONFIG_ROUTE = '/api/prompt-optimizer/config'
    const SETTINGS_ROUTE = '/api/prompt-optimizer/settings'
    const OPTIMIZE_ROUTE = '/api/prompt-optimizer/optimize'
    const HISTORY_ROUTE = '/api/prompt-optimizer/history'
    const HISTORY_ITEM_ROUTE = '/api/prompt-optimizer/history/item'
    const HISTORY_OUTCOME_ROUTE = '/api/prompt-optimizer/history/outcome'
    const HISTORY_ANALYZE_ROUTE = '/api/prompt-optimizer/history/analyze'
    const HISTORY_EXPORT_ROUTE = '/api/prompt-optimizer/history/export'

    const ZH = {
      'button.label': '优化提示词',
      'button.busy': '正在优化…',
      'button.done': '已优化，可 Ctrl+Z 撤销',
      'button.ok.short': '已优化',
      'button.retry.short': '重试',
      'button.error': '优化失败',
      'hint.empty': '输入框是空的，先写点内容',
      'hint.frozen': '消息发送中，稍后再试',
      'hint.noSession': '当前会话未就绪',
      'hint.changed': '优化期间草稿被改动，已放弃回填，请重试',
      'retry.title': '点击重试',
      nav: '提示词优化',
      blurb: '配置提示词优化的模型、上下文、触发方式与优化器提示词；保存后立即生效。',
      'sec.basic': '开关',
      'sec.model': '模型与调用',
      'sec.context': '上下文',
      'sec.prompt': '优化器提示词',
      'sec.test': '试优化',
      'f.enabled': '启用提示词优化',
      'f.buttonEnabled': '显示工具行按钮',
      'f.selectionOnly': '有选区时只优化选区',
      'f.modeFollow': '跟随当前会话模型',
      'f.modeCustom': '指定模型',
      'f.provider': 'Provider',
      'f.model': 'Model',
      'f.reasoningEffort': '推理强度',
      'f.maxTokens': '输出上限（tokens）',
      'f.temperature': '温度',
      'f.timeoutMs': '单次超时（毫秒）',
      'f.contextTurns': '对话轮数',
      'f.maxInputChars': '草稿字数上限',
      'f.maxContextChars': '上下文字数上限（0 = 不带对话）',
      'f.includeSystemPrompt': '带会话 system prompt 摘要',
      'f.includeProjectInfo': '带工作目录与项目信息',
      'f.systemPrompt': '提示词正文',
      'f.systemPromptHint': '留空即使用内置提示词',
      'btn.resetDefault': '恢复默认',
      'btn.save': '保存',
      'btn.saving': '保存中…',
      'btn.try': '试优化',
      'btn.trying': '优化中…',
      'msg.saved': '已保存，下一次优化立即生效',
      'msg.reset': '已恢复默认',
      'msg.failed': '操作失败：',
      'msg.loadFailed': '读取配置失败：',
      'msg.testEmpty': '先输入一段待优化的草稿',
      'msg.testResult': '优化结果（未写入输入框）',
      'msg.testFailed': '试优化失败：',
      'msg.overridden': '当前使用设置页保存的覆盖值',
      'sec.history': '历史与迭代',
      'f.historyEnabled': '记录优化历史',
      'f.historyRecordText': '记录输入与输出全文',
      'f.historyKeep': '保留条数',
      'h.total': '累计 ',
      'h.times': ' 次',
      'h.ok': '成功 ',
      'h.failed': '失败 ',
      'h.avg': '平均 ',
      'h.adoption': '写回采纳 ',
      'h.triggers': '触发分布：',
      'h.models': '模型分布：',
      'h.list': '最近记录',
      'h.empty': '还没有历史记录，先点几次优化。',
      'h.off': '记录历史已关闭，当前不会新增记录。',
      'h.loadFailed': '读取历史失败：',
      'h.detail': '记录详情',
      'h.analysis': '调参建议',
      'btn.refresh': '刷新',
      'btn.export': '导出 JSONL',
      'btn.clear': '清空历史',
      'btn.analyze': '分析并给建议',
      'btn.analyzing': '分析中…',
      'msg.cleared': '历史已清空',
      'msg.analyzed': '已根据最近记录生成建议（仅供参考，不会自动改配置）',
      'msg.analyzeFailed': '分析失败：',
      'msg.noHistory': '没有可分析的记录',
      'msg.confirmClear': '确定清空全部优化历史？此操作不可撤销。',
      'trigger.button': '按钮',
      'trigger.selection': '选区',
      'outcome.applied': '已写回',
      'outcome.aborted': '已放弃',
      'outcome.rejected': '失败',
      'outcome.none': '未回填',
      'msg.path': '配置文件：',
      'field.customHint': 'provider 与 model 需同时填写',
      'test.placeholder': '输入一段草稿…',
    }

    const EN = {
      'button.label': 'Improve prompt',
      'button.busy': 'Improving…',
      'button.done': 'Improved — Ctrl+Z to undo',
      'button.ok.short': 'Improved',
      'button.retry.short': 'Retry',
      'button.error': 'Could not improve the prompt',
      'hint.empty': 'The composer is empty',
      'hint.frozen': 'A message is in flight, try again shortly',
      'hint.noSession': 'No active session',
      'hint.changed': 'The draft changed while improving; nothing was written back',
      'retry.title': 'Click to retry',
      nav: 'Prompt optimizer',
      blurb: 'Configure the optimizer model, context, triggers and prompt. Changes apply on save.',
      'sec.basic': 'Switches',
      'sec.model': 'Model and call',
      'sec.context': 'Context',
      'sec.prompt': 'Optimizer prompt',
      'sec.test': 'Try it',
      'f.enabled': 'Enable prompt improving',
      'f.buttonEnabled': 'Show the composer button',
      'f.selectionOnly': 'Improve only the selection when there is one',
      'f.modeFollow': 'Follow the current session model',
      'f.modeCustom': 'Use a fixed model',
      'f.provider': 'Provider',
      'f.model': 'Model',
      'f.reasoningEffort': 'Reasoning effort',
      'f.maxTokens': 'Max output tokens',
      'f.temperature': 'Temperature',
      'f.timeoutMs': 'Timeout (ms)',
      'f.contextTurns': 'Conversation turns',
      'f.maxInputChars': 'Draft character limit',
      'f.maxContextChars': 'Context character limit (0 = no conversation)',
      'f.includeSystemPrompt': 'Include the session system prompt',
      'f.includeProjectInfo': 'Include the working directory and project info',
      'f.systemPrompt': 'Prompt body',
      'f.systemPromptHint': 'Leave empty to use the built-in prompt',
      'btn.resetDefault': 'Restore defaults',
      'btn.save': 'Save',
      'btn.saving': 'Saving…',
      'btn.try': 'Try',
      'btn.trying': 'Improving…',
      'msg.saved': 'Saved — the next optimization uses it',
      'msg.reset': 'Defaults restored',
      'msg.failed': 'Failed: ',
      'msg.loadFailed': 'Could not read settings: ',
      'msg.testEmpty': 'Type a draft to improve first',
      'msg.testResult': 'Result (not written to the composer)',
      'msg.testFailed': 'Try failed: ',
      'msg.overridden': 'Using saved overrides from this page',
      'sec.history': 'History and tuning',
      'f.historyEnabled': 'Record optimization history',
      'f.historyRecordText': 'Record full input and output text',
      'f.historyKeep': 'Entries to keep',
      'h.total': 'Total ',
      'h.times': '',
      'h.ok': 'ok ',
      'h.failed': 'failed ',
      'h.avg': 'avg ',
      'h.adoption': 'write-back ',
      'h.triggers': 'Triggers: ',
      'h.models': 'Models: ',
      'h.list': 'Recent runs',
      'h.empty': 'No history yet — optimize a draft a few times.',
      'h.off': 'History recording is off; no new entries are added.',
      'h.loadFailed': 'Could not read history: ',
      'h.detail': 'Run detail',
      'h.analysis': 'Tuning suggestions',
      'btn.refresh': 'Refresh',
      'btn.export': 'Export JSONL',
      'btn.clear': 'Clear history',
      'btn.analyze': 'Analyze and suggest',
      'btn.analyzing': 'Analyzing…',
      'msg.cleared': 'History cleared',
      'msg.analyzed': 'Suggestions generated from recent runs (advisory only)',
      'msg.analyzeFailed': 'Analysis failed: ',
      'msg.noHistory': 'Nothing to analyze yet',
      'msg.confirmClear': 'Clear the whole optimization history? This cannot be undone.',
      'trigger.button': 'button',
      'trigger.selection': 'selection',
      'outcome.applied': 'written back',
      'outcome.aborted': 'abandoned',
      'outcome.rejected': 'failed',
      'outcome.none': 'no outcome',
      'msg.path': 'Settings file: ',
      'field.customHint': 'Fill both provider and model',
      'test.placeholder': 'Type a draft…',
    }

    const CSS = `
.po-wrap { position: relative; display: inline-flex; align-items: center; gap: 6px; flex: none; }
.po-button {
  box-sizing: border-box; flex: none;
  width: 28px; height: 28px; padding: 0;
  display: grid; place-items: center;
  border: 0; border-radius: 999px; corner-shape: round;
  background: transparent; color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
@media (hover: hover) {
  .po-button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
}
.po-button:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); }
.po-button:disabled { color: var(--dsw-alias-label-dimmed); cursor: default; }
.po-button svg { width: 14px; height: 14px; display: block; }
.po-button--busy svg { animation: po-flash .85s ease-in-out infinite; }
@keyframes po-flash { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .25; transform: scale(.9); } }
.po-button--ok { color: var(--dsw-alias-state-business-primary); }
.po-button--error { color: var(--dsw-alias-state-business-primary); }
/* 状态就地内联显示：忙碌是图标旁的秒数，成功/失败是短标签，不用浮窗 */
.po-status { min-width: 22px; font-family: var(--dsw-font-family); font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); white-space: nowrap; font-variant-numeric: tabular-nums; text-align: left; }
.po-status--action { border: 0; background: transparent; padding: 0; cursor: pointer; color: var(--dsw-alias-label-secondary); font-family: inherit; }
.po-status--action:hover { color: var(--dsw-alias-label-primary); text-decoration: underline; }
.po-status--action:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.po-settings { width: 100%; max-width: 720px; display: flex; flex-direction: column; gap: 14px; color: var(--dsw-alias-label-primary); }
.po-head { display: flex; align-items: flex-start; gap: 12px; }
.po-headIcon { flex: none; width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; color: var(--dsw-alias-state-business-primary); background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l2); }
.po-headText { min-width: 0; display: flex; flex-direction: column; gap: 3px; padding-top: 1px; }
.po-headTitle { font-size: 15px; font-weight: 600; line-height: 21px; }
.po-headSub { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.po-secTitle { margin: 2px 0 -6px; padding: 0 2px; font-size: 12px; font-weight: 600; line-height: 18px; color: var(--dsw-alias-label-secondary); letter-spacing: .02em; }
.po-card { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-3); border-radius: 10px; overflow: hidden; }
.po-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 10px 14px; min-height: 46px; box-sizing: border-box; }
.po-row + .po-row { border-top: 1px solid var(--dsw-alias-border-l2); }
.po-rowText { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.po-rowLabel { font-size: 13px; font-weight: 600; line-height: 20px; }
.po-rowValue { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.po-hint { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }
.po-feedback { font-size: 12px; line-height: 18px; min-height: 18px; color: var(--dsw-alias-label-tertiary); }
.po-feedback.ok { color: var(--dsw-alias-state-business-primary); }
.po-switch { flex: none; position: relative; width: 34px; height: 20px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); cursor: pointer; padding: 0; transition: background .15s ease; }
.po-switch.on { background: var(--dsw-alias-state-business-primary); border-color: var(--dsw-alias-state-business-primary); }
.po-switch:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
/* 圆点用固定白色：轨道在明暗主题下都取品牌色，用 token 会在深色下失去对比 */
.po-knob { position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: #fff; transition: left .15s ease; }
.po-switch.on .po-knob { left: 16px; }
.po-input, .po-select, .po-textarea { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 5px 8px; font-size: 13px; font-family: inherit; }
.po-input { width: 200px; }
.po-inputSmall { width: 96px; }
.po-select { min-width: 140px; }
.po-textarea { width: 100%; min-height: 120px; padding: 8px 10px; line-height: 20px; resize: vertical; box-sizing: border-box; }
.po-btnRow { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.po-btn { border: 1px solid var(--dsw-alias-border-l2); background: transparent; color: var(--dsw-alias-label-primary); border-radius: 8px; padding: 5px 12px; font-size: 13px; cursor: pointer; font-family: inherit; }
.po-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.po-btn:disabled { opacity: .45; cursor: default; }
.po-btnPrimary { background: var(--dsw-alias-state-business-primary); border-color: var(--dsw-alias-state-business-primary); color: #fff; }
.po-histRow { display: flex; align-items: center; gap: 10px; width: 100%; box-sizing: border-box; padding: 8px 14px; border: 0; border-top: 1px solid var(--dsw-alias-border-l2); background: transparent; color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 12px; line-height: 18px; text-align: left; cursor: pointer; }
.po-histRow:first-child { border-top: 0; }
.po-histRow:hover { background: var(--dsw-alias-interactive-bg-hover); }
.po-histRow[aria-current="true"] { background: var(--dsw-alias-bg-layer-1); }
.po-histTime { flex: none; width: 120px; color: var(--dsw-alias-label-tertiary); }
.po-histMeta { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary); }
.po-histBadge { flex: none; color: var(--dsw-alias-label-tertiary); }
.po-histBadge.ok { color: var(--dsw-alias-state-business-primary); }
.po-statsLine { font-size: 12px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
.po-result { margin: 0; padding: 10px 14px; font-size: 12px; line-height: 18px; white-space: pre-wrap; word-break: break-word; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1); border-top: 1px solid var(--dsw-alias-border-l2); max-height: 260px; overflow: auto; }
.po-stack { display: flex; flex-direction: column; gap: 12px; padding: 12px 14px; }
.po-field { display: flex; flex-direction: column; gap: 6px; }
.po-fieldLabel { font-size: 12px; font-weight: 600; color: var(--dsw-alias-label-secondary); line-height: 18px; }
.po-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
`

    /** 运行时配置：由 Host 的 config 路由下发；拿不到就按全开处理。 */
    const settings = {
      enabled: true,
      button: true,
      selectionOnly: true,
      timeoutMs: 90000,
    }

    /** 当前 composer 的实时句柄：槽组件写入，按钮与写回共用同一条路径。 */
    const composer = { sessionId: undefined, actions: undefined, input: undefined }

    /** 兜底：标准 props 没到位时，改从 conversation.input.shell(sessionId) 取同一个面。 */
    let shellResolver = () => undefined

    const ensureComposer = () => {
      if (composer.actions !== undefined && composer.input !== undefined) return true
      const shell = shellResolver(composer.sessionId)
      if (shell === undefined || shell === null) return false
      if (composer.actions === undefined) composer.actions = shell.actions
      if (composer.input === undefined) composer.input = shell.snapshot
      return composer.actions !== undefined
    }

    const createStatusStore = () => {
      let value = { kind: 'idle', text: '' }
      const listeners = new Set()
      return {
        get: () => value,
        set: (next) => {
          value = next
          for (const listener of listeners) listener(next)
        },
        subscribe: (listener) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
      }
    }

    const statusStore = createStatusStore()
    let clearTimer = null

    const setStatus = (next) => {
      if (clearTimer !== null) {
        clearTimeout(clearTimer)
        clearTimer = null
      }
      statusStore.set(next)
      if (next.kind === 'ok' || next.kind === 'error') {
        clearTimer = setTimeout(() => {
          clearTimer = null
          statusStore.set({ kind: 'idle', text: '' })
        }, next.kind === 'error' ? 4200 : 2400)
      }
    }

    const useStatus = () => {
      const [value, setValue] = React.useState(statusStore.get())
      React.useEffect(() => statusStore.subscribe(setValue), [])
      return value
    }

    /** 仅当焦点/选区在 composer 的 contenteditable 内才返回选中文本。 */
    const readSelection = () => {
      const selection = window.getSelection()
      if (selection === null || selection.rangeCount === 0 || selection.isCollapsed) return ''
      const text = selection.toString()
      if (text.trim() === '') return ''
      const anchor = selection.anchorNode
      const element = anchor === null ? null : anchor.nodeType === 1 ? anchor : anchor.parentElement
      if (element === null || typeof element.closest !== 'function') return ''
      if (element.closest('[contenteditable="true"]') === null) return ''
      return text
    }

    const frozen = (phase) => phase === 'adjudicating' || phase === 'submitting' || phase === 'sending'

    /** 错误对象转一句可展示文本，与 host 侧同名工具保持同样口径。 */
    const messageOf = (error) => {
      const text = error instanceof Error ? error.message : String(error)
      return text.length > 500 ? text.slice(0, 500) + '…' : text
    }

    /** 翻译入口；宿主 locale 就绪后由 apply 换成绑定字典的实现。 */
    let translate = (key) => ZH[key] ?? key

    /** 请求 Host 优化一段文本，成功返回 { text, id }（id 用于回填写回结果）；按设置里的超时 + 5s 兜底。 */
    const requestOptimize = async (text, modeIn, trigger) => {
      const hardTimeout = (typeof settings.timeoutMs === 'number' && settings.timeoutMs > 0 ? settings.timeoutMs : 90000) + 5000
      const controller = typeof AbortController === 'function' ? new AbortController() : undefined
      const timer = controller === undefined ? undefined : setTimeout(() => controller.abort(), hardTimeout)
      let response
      try {
        response = await fetch(OPTIMIZE_ROUTE, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            sessionId: composer.sessionId,
            draft: text,
            mode: modeIn === 'selection' ? 'selection' : 'draft',
            trigger: typeof trigger === 'string' && trigger !== '' ? trigger : 'button',
          }),
          ...(controller === undefined ? {} : { signal: controller.signal }),
        })
      } finally {
        if (timer !== undefined) clearTimeout(timer)
      }
      let payload = null
      try {
        payload = await response.json()
      } catch {
        payload = null
      }
      if (payload === null) throw new Error('HTTP ' + response.status)
      if (payload.ok !== true || typeof payload.text !== 'string') throw new Error(payload.error || 'HTTP ' + response.status)
      return { text: payload.text, id: typeof payload.id === 'string' ? payload.id : '' }
    }

    /** 回填一次写回结果（applied/aborted/rejected），失败不打扰用户。 */
    const reportOutcome = (id, outcome) => {
      if (typeof id !== 'string' || id === '') return
      try {
        fetch(HISTORY_OUTCOME_ROUTE, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id, outcome }),
        }).catch(() => undefined)
      } catch {
        // 历史回填是尽力而为，不影响主流程。
      }
    }

    /** 调 Host 优化文本并写回：选区替换或整稿替换。 */
    const optimizeInto = async (source, modeIn, trigger) => {
      const sessionId = composer.sessionId
      if (sessionId === undefined) {
        setStatus({ kind: 'error', text: translate('hint.noSession') })
        return false
      }
      if (!ensureComposer()) {
        setStatus({ kind: 'error', text: translate('hint.noSession') })
        return false
      }
      if (source.trim() === '') {
        setStatus({ kind: 'error', text: translate('hint.empty') })
        return false
      }
      const before = composer.input
      const draftRev = before === undefined ? undefined : before.draftRev
      // 选区 span 必须在发请求前取：await 之后用户的选区可能已经变化。
      const selectionSpan =
        modeIn === 'selection' && composer.actions.captureInsertion !== undefined ? composer.actions.captureInsertion() : null
      if (modeIn === 'selection' && selectionSpan === null) {
        setStatus({ kind: 'error', text: translate('hint.changed') })
        return false
      }
      setStatus({ kind: 'busy', text: translate('button.busy') })
      let historyId = ''
      let settled = false
      try {
        let next
        try {
          const result = await requestOptimize(source, modeIn, trigger)
          next = result.text
          historyId = result.id
        } catch (error) {
          const detail = error instanceof Error ? error.message : String(error)
          setStatus({ kind: 'error', text: translate('button.error') + '：' + detail })
          return false
        }
        const actions = composer.actions
        // 等待期间切了会话就不再写回，避免把 A 会话结果写进 B 会话。
        if (actions === undefined || composer.sessionId !== sessionId) {
          reportOutcome(historyId, 'aborted')
          setStatus({ kind: 'error', text: translate('hint.noSession') })
          return false
        }
        const after = composer.input
        if (after !== undefined && frozen(after.phase)) {
          reportOutcome(historyId, 'aborted')
          setStatus({ kind: 'error', text: translate('hint.frozen') })
          return false
        }
        if (draftRev !== undefined && after !== undefined && after.draftRev !== draftRev) {
          reportOutcome(historyId, 'aborted')
          setStatus({ kind: 'error', text: translate('hint.changed') })
          return false
        }
        if (selectionSpan !== null) {
          // 选区替换失败（draftRev 已变）就不再整稿覆盖，避免把片段写满整个输入框。
          if (actions.insertText !== undefined && actions.insertText(next, selectionSpan)) {
            reportOutcome(historyId, 'applied')
            settled = true
            setStatus({ kind: 'ok', text: translate('button.done') })
            return true
          }
          reportOutcome(historyId, 'aborted')
          setStatus({ kind: 'error', text: translate('hint.changed') })
          return false
        }
        actions.setDraft(next)
        reportOutcome(historyId, 'applied')
        settled = true
        setStatus({ kind: 'ok', text: translate('button.done') })
        return true
      } catch (error) {
        // 写回阶段抛错也必须收回 busy 状态，否则按钮会永久置灰。
        if (!settled) reportOutcome(historyId, 'rejected')
        const detail = error instanceof Error ? error.message : String(error)
        setStatus({ kind: 'error', text: translate('button.error') + '：' + detail })
        return false
      }
    }

    /** 按钮入口：有选区就只优化选区，否则优化整稿。 */
    const runFromButton = (trigger) => {
      if (statusStore.get().kind === 'busy') return
      ensureComposer()
      if (composer.input !== undefined && frozen(composer.input.phase)) {
        setStatus({ kind: 'error', text: translate('hint.frozen') })
        return
      }
      const selectionText = settings.selectionOnly ? readSelection() : ''
      const modeIn = selectionText === '' ? 'draft' : 'selection'
      const source = selectionText === '' ? (composer.input === undefined ? '' : composer.input.draft) : selectionText
      void optimizeInto(source, modeIn, typeof trigger === 'string' ? trigger : 'button')
    }

    const SparkleIcon = () =>
      h(
        'svg',
        { viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', {
          d: 'M8 1.6l1.5 3.4 3.4 1.5-3.4 1.5L8 11.4 6.5 8 3.1 6.5 6.5 5z',
          fill: 'currentColor',
        }),
        h('path', { d: 'M12.2 10.3l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z', fill: 'currentColor', opacity: '.55' }),
      )

    const CheckIcon = () =>
      h(
        'svg',
        { viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M3.2 8.4l3.1 3.1 6.5-6.8', stroke: 'currentColor', strokeWidth: '1.8', strokeLinecap: 'round', strokeLinejoin: 'round' }),
      )

    const AlertIcon = () =>
      h(
        'svg',
        { viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M8 2.4l5.6 10.2H2.4z', stroke: 'currentColor', strokeWidth: '1.6', strokeLinejoin: 'round' }),
        h('path', { d: 'M8 6.4v2.6', stroke: 'currentColor', strokeWidth: '1.6', strokeLinecap: 'round' }),
        h('circle', { cx: 8, cy: 11, r: 0.9, fill: 'currentColor' }),
      )

    /** 按状态取图标：忙碌/成功/失败/空闲。 */
    const StatusIcon = (props) => {
      const kind = props.kind
      if (kind === 'ok') return h(CheckIcon, null)
      if (kind === 'error') return h(AlertIcon, null)
      return h(SparkleIcon, null)
    }

    const OptimizeButton = (props) => {
      const { useInput, inputActions, sessionId } = props
      const tr = typeof props.t === 'function' ? props.t : translate
      const input = useInput((state) => state)
      const status = useStatus()
      const [elapsed, setElapsed] = React.useState(0)

      // 忙碌时每秒刷新已用时间，避免长时间只有图标在闪。
      React.useEffect(() => {
        if (status.kind !== 'busy') {
          setElapsed(0)
          return undefined
        }
        const startedAt = Date.now()
        const timer = setInterval(() => setElapsed(Math.round((Date.now() - startedAt) / 1000)), 1000)
        return () => clearInterval(timer)
      }, [status.kind])

      React.useEffect(() => {
        composer.sessionId = sessionId
        composer.actions = inputActions
        composer.input = input
        return () => {
          if (composer.sessionId === sessionId) {
            composer.sessionId = undefined
            composer.actions = undefined
            composer.input = undefined
          }
        }
      })

      if (!settings.enabled) return null

      const editable = input !== undefined && !frozen(input.phase)
      const empty = input === undefined || typeof input.draft !== 'string' || input.draft.trim() === ''
      const busy = status.kind === 'busy'
      const label = busy ? tr('button.busy') : tr('button.label')
      const title = status.kind === 'error' ? status.text : label
      // 状态一律就地内联：忙碌时图标在原位闪烁，右侧紧跟已用秒数；成功/失败是短标签。
      const statusLabel =
        busy ? elapsed + 's' : status.kind === 'ok' ? tr('button.ok.short') : status.kind === 'error' ? tr('button.retry.short') : ''
      const statusNode =
        statusLabel === ''
          ? null
          : status.kind === 'error'
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'po-status po-status--action',
                  title: status.text,
                  'aria-label': tr('retry.title'),
                  onMouseDown: (event) => event.preventDefault(),
                  onClick: runFromButton,
                },
                statusLabel,
              )
            : h('span', { className: 'po-status', role: 'status', 'aria-hidden': busy ? 'true' : undefined }, statusLabel)

      // 按钮被关掉时不渲染按钮，但保留内联状态：失败与重试仍需反馈面。
      if (!settings.button) {
        if (statusNode === null) return null
        return h('span', { className: 'po-wrap' }, statusNode)
      }

      return h(
        'span',
        { className: 'po-wrap' },
        h(
          'button',
          {
            type: 'button',
            className:
              'po-button' + (busy ? ' po-button--busy' : '') + (status.kind === 'ok' ? ' po-button--ok' : '') + (status.kind === 'error' ? ' po-button--error' : ''),
            'aria-label': label,
            title,
            disabled: busy || empty || !editable,
            onMouseDown: (event) => event.preventDefault(),
            onClick: runFromButton,
          },
          h(StatusIcon, { kind: status.kind }),
        ),
        statusNode,
      )
    }

    /** 把设置页保存的值同步给 composer 侧开关，无需刷新页面。 */
    const syncRuntimeSettings = (values) => {
      if (values === null || typeof values !== 'object') return
      settings.enabled = values.enabled !== false
      settings.button = values.buttonEnabled !== false
      settings.selectionOnly = values.selectionOnly !== false
      if (typeof values.timeoutMs === 'number' && values.timeoutMs > 0) settings.timeoutMs = values.timeoutMs
      statusStore.set({ ...statusStore.get() })
    }

    /** 读取 Host 的触发开关与超时配置；拿不到就保持默认。 */
    const loadSettings = async () => {
      try {
        const response = await fetch(CONFIG_ROUTE, { headers: { accept: 'application/json' } })
        const payload = await response.json()
        if (payload !== null && typeof payload === 'object' && payload.ok === true) {
          settings.enabled = payload.enabled !== false
          const trigger = payload.trigger === undefined || payload.trigger === null ? {} : payload.trigger
          settings.button = trigger.button !== false
          settings.selectionOnly = trigger.selectionOnly !== false
          if (typeof payload.timeoutMs === 'number' && payload.timeoutMs > 0) settings.timeoutMs = payload.timeoutMs
        }
      } catch {
        // 路由不可用时保持默认，按全开行为工作。
      }
    }

    /** 设置页字段控件：一行开关。 */
    const SettingsSwitch = (props) =>
      h('div', { className: 'po-row' }, [
        h('div', { className: 'po-rowText' }, [h('div', { className: 'po-rowLabel' }, props.label)]),
        h(
          'button',
          {
            type: 'button',
            role: 'switch',
            'aria-checked': props.checked ? 'true' : 'false',
            'aria-label': props.label,
            className: 'po-switch' + (props.checked ? ' on' : ''),
            onClick: () => props.onChange(!props.checked),
          },
          h('span', { className: 'po-knob' }),
        ),
      ])

    /** 设置页字段控件：一行数字输入（保留本地文本，允许中间态）。 */
    const SettingsNumber = (props) => {
      const [text, setText] = React.useState(String(props.value ?? ''))
      React.useEffect(() => {
        setText(String(props.value ?? ''))
      }, [props.value])
      return h('div', { className: 'po-row' }, [
        h('div', { className: 'po-rowText' }, [h('div', { className: 'po-rowLabel' }, props.label)]),
        h('input', {
          type: 'number',
          className: 'po-input po-inputSmall',
          value: text,
          min: props.min,
          max: props.max,
          step: props.step ?? 1,
          'aria-label': props.label,
          onChange: (event) => {
            const raw = event.currentTarget.value
            setText(raw)
            if (raw.trim() !== '' && Number.isFinite(Number(raw))) props.onChange(raw)
          },
        }),
      ])
    }

    /** 设置页字段控件：一行文本输入。 */
    const SettingsText = (props) =>
      h('div', { className: 'po-field' }, [
        h('div', { className: 'po-fieldLabel' }, props.label),
        h('input', {
          type: 'text',
          className: 'po-input',
          value: props.value ?? '',
          placeholder: props.placeholder ?? '',
          'aria-label': props.label,
          onChange: (event) => props.onChange(event.currentTarget.value),
        }),
      ])

    const SettingsIcon = () =>
      h(
        'svg',
        { viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M8 1.6l1.5 3.4 3.4 1.5-3.4 1.5L8 11.4 6.5 8 3.1 6.5 6.5 5z', fill: 'currentColor' }),
        h('path', { d: 'M12.2 10.3l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z', fill: 'currentColor', opacity: '.55' }),
      )

    /** 设置页：读取插件配置、就地编辑、保存即生效，并带一处「试优化」。 */
    const PromptOptimizerSettings = (props) => {
      const tr = typeof props.t === 'function' ? props.t : translate
      const [state, setState] = React.useState({ values: null, overridden: false, path: '' })
      const [mode, setMode] = React.useState('follow')
      const [feedback, setFeedback] = React.useState({ text: '', ok: false })
      const [saving, setSaving] = React.useState(false)
      const [testing, setTesting] = React.useState(false)
      const [testDraft, setTestDraft] = React.useState('')
      const [testResult, setTestResult] = React.useState('')

      const applyPayload = (payload) => {
        if (payload !== null && typeof payload === 'object' && payload.ok === true) {
          const values = payload.values
          setState({
            values,
            overridden: payload.overridden === true,
            path: typeof payload.path === 'string' ? payload.path : '',
          })
          setMode(values.provider === '' && values.model === '' ? 'follow' : 'custom')
          return
        }
        const detail = payload !== null && typeof payload === 'object' && typeof payload.error === 'string' ? payload.error : ''
        setFeedback({ text: tr('msg.failed') + detail, ok: false })
      }

      React.useEffect(() => {
        let alive = true
        fetch(SETTINGS_ROUTE)
          .then((response) => response.json())
          .then((payload) => {
            if (alive) applyPayload(payload)
          })
          .catch((error) => {
            if (alive) setFeedback({ text: tr('msg.loadFailed') + (error instanceof Error ? error.message : String(error)), ok: false })
          })
        return () => {
          alive = false
        }
      }, [])

      const values = state.values
      const update = (key, value) => {
        setState((prev) => ({ ...prev, values: { ...prev.values, [key]: value } }))
      }
      const updateNumber = (key, raw) => {
        const numeric = Number(raw)
        if (Number.isFinite(numeric)) update(key, numeric)
      }

      /** 保存到插件配置文件；设置页的触发开关会同步给 composer 按钮。 */
      const save = async () => {
        if (values === null || saving) return
        const provider = mode === 'follow' ? '' : values.provider
        const model = mode === 'follow' ? '' : values.model
        if ((provider === '') !== (model === '')) {
          setFeedback({ text: tr('field.customHint'), ok: false })
          return
        }
        setSaving(true)
        try {
          const response = await fetch(SETTINGS_ROUTE, {
            method: 'PUT',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ values: { ...values, provider, model } }),
          })
          const payload = await response.json()
          if (payload.ok !== true) throw new Error(payload.error || 'HTTP ' + response.status)
          applyPayload(payload)
          syncRuntimeSettings(payload.values)
          setFeedback({ text: tr('msg.saved'), ok: true })
        } catch (error) {
          setFeedback({ text: tr('msg.failed') + (error instanceof Error ? error.message : String(error)), ok: false })
        } finally {
          setSaving(false)
        }
      }

      /** 清除覆盖，回到 patch 里的默认值。 */
      const reset = async () => {
        setSaving(true)
        try {
          const response = await fetch(SETTINGS_ROUTE, { method: 'DELETE' })
          const payload = await response.json()
          if (payload.ok !== true) throw new Error(payload.error || 'HTTP ' + response.status)
          applyPayload(payload)
          syncRuntimeSettings(payload.values)
          setFeedback({ text: tr('msg.reset'), ok: true })
        } catch (error) {
          setFeedback({ text: tr('msg.failed') + (error instanceof Error ? error.message : String(error)), ok: false })
        } finally {
          setSaving(false)
        }
      }


      const [history, setHistory] = React.useState({ items: [], stats: null, total: 0, enabled: true })
      const [historyDetail, setHistoryDetail] = React.useState(null)
      const [historyAnalysis, setHistoryAnalysis] = React.useState('')
      const [historyBusy, setHistoryBusy] = React.useState('')

      /** 读取历史列表与统计。 */
      const loadHistory = async () => {
        setHistoryBusy('load')
        try {
          const response = await fetch(HISTORY_ROUTE + '?limit=20')
          const payload = await response.json()
          if (payload.ok !== true) throw new Error(payload.error || 'HTTP ' + response.status)
          setHistory({
            items: Array.isArray(payload.items) ? payload.items : [],
            stats: payload.stats === undefined ? null : payload.stats,
            total: Number(payload.total) || 0,
            enabled: payload.enabled !== false,
          })
        } catch (error) {
          setFeedback({ text: tr('h.loadFailed') + (error instanceof Error ? error.message : String(error)), ok: false })
        } finally {
          setHistoryBusy('')
        }
      }

      /** 打开单条记录全文。 */
      const openHistoryItem = async (id) => {
        try {
          const response = await fetch(HISTORY_ITEM_ROUTE + '?id=' + encodeURIComponent(id))
          const payload = await response.json()
          if (payload.ok !== true) throw new Error(payload.error || 'HTTP ' + response.status)
          setHistoryDetail(payload.run)
        } catch (error) {
          setFeedback({ text: tr('h.loadFailed') + (error instanceof Error ? error.message : String(error)), ok: false })
        }
      }

      /** 让模型读最近记录给调参建议（只展示，不自动改配置）。 */
      const analyzeHistory = async () => {
        setHistoryBusy('analyze')
        setHistoryAnalysis('')
        try {
          const response = await fetch(HISTORY_ANALYZE_ROUTE, { method: 'POST' })
          const payload = await response.json()
          if (payload.ok !== true) throw new Error(payload.error || 'HTTP ' + response.status)
          setHistoryAnalysis(payload.text)
          setFeedback({ text: tr('msg.analyzed'), ok: true })
        } catch (error) {
          setFeedback({ text: tr('msg.analyzeFailed') + (error instanceof Error ? error.message : String(error)), ok: false })
        } finally {
          setHistoryBusy('')
        }
      }

      /** 清空历史文件。 */
      const clearHistoryFile = async () => {
        if (typeof window.confirm === 'function' && !window.confirm(tr('msg.confirmClear'))) return
        setHistoryBusy('clear')
        try {
          const response = await fetch(HISTORY_ROUTE, { method: 'DELETE' })
          const payload = await response.json()
          if (payload.ok !== true) throw new Error(payload.error || 'HTTP ' + response.status)
          setHistoryDetail(null)
          setHistoryAnalysis('')
          await loadHistory()
          setFeedback({ text: tr('msg.cleared'), ok: true })
        } catch (error) {
          setFeedback({ text: tr('msg.failed') + (error instanceof Error ? error.message : String(error)), ok: false })
        } finally {
          setHistoryBusy('')
        }
      }

      /** 导出 JSONL：用隐藏链接触发浏览器下载。 */
      const exportHistoryFile = () => {
        try {
          const anchor = document.createElement('a')
          anchor.href = HISTORY_EXPORT_ROUTE
          anchor.download = 'prompt-optimizer-history.jsonl'
          anchor.click()
        } catch (error) {
          setFeedback({ text: tr('msg.failed') + (error instanceof Error ? error.message : String(error)), ok: false })
        }
      }

      const triggerLabel = (trigger) => tr('trigger.' + (typeof trigger === 'string' && trigger !== '' ? trigger : 'button'))
      const outcomeLabel = (outcome) => tr('outcome.' + (typeof outcome === 'string' && outcome !== '' ? outcome : 'none'))

      React.useEffect(() => {
        void loadHistory()
      }, [])

      /** 用已保存的配置试跑一次，结果只展示、不写回输入框。 */
      const runTest = async () => {
        if (testDraft.trim() === '') {
          setFeedback({ text: tr('msg.testEmpty'), ok: false })
          return
        }
        setTesting(true)
        setTestResult('')
        try {
          const response = await fetch(OPTIMIZE_ROUTE, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ draft: testDraft, mode: 'draft', trigger: 'test' }),
          })
          const payload = await response.json()
          if (payload.ok !== true || typeof payload.text !== 'string') throw new Error(payload.error || 'HTTP ' + response.status)
          setTestResult(payload.text)
          setFeedback({ text: tr('msg.testResult'), ok: true })
        } catch (error) {
          setFeedback({ text: tr('msg.testFailed') + (error instanceof Error ? error.message : String(error)), ok: false })
        } finally {
          setTesting(false)
        }
      }

      if (values === null) {
        return h('div', { className: 'po-settings' }, [
          h('div', { className: 'po-head' }, [
            h('span', { className: 'po-headIcon' }, h(SettingsIcon, null)),
            h('div', { className: 'po-headText' }, [h('div', { className: 'po-headTitle' }, tr('nav')), h('p', { className: 'po-headSub' }, tr('blurb'))]),
          ]),
          h('div', { className: 'po-card' }, [h('div', { className: 'po-stack' }, [h('div', { className: 'po-hint' }, feedback.text || '…')])]),
        ])
      }

      const custom = mode === 'custom'
      const customIncomplete = custom && (values.provider === '' || values.model === '')
      const fieldGrid = (children) => h('div', { className: 'po-stack' }, [h('div', { className: 'po-grid' }, children)])

      return h('div', { className: 'po-settings' }, [
        h('div', { className: 'po-head' }, [
          h('span', { className: 'po-headIcon' }, h(SettingsIcon, null)),
          h('div', { className: 'po-headText' }, [h('div', { className: 'po-headTitle' }, tr('nav')), h('p', { className: 'po-headSub' }, tr('blurb'))]),
        ]),

        h('div', { className: 'po-secTitle' }, tr('sec.basic')),
        h('div', { className: 'po-card' }, [
          h(SettingsSwitch, { label: tr('f.enabled'), checked: values.enabled, onChange: (next) => update('enabled', next) }),
          h(SettingsSwitch, { label: tr('f.buttonEnabled'), checked: values.buttonEnabled, onChange: (next) => update('buttonEnabled', next) }),
          h(SettingsSwitch, { label: tr('f.selectionOnly'), checked: values.selectionOnly, onChange: (next) => update('selectionOnly', next) }),
          h(SettingsSwitch, { label: tr('f.historyEnabled'), checked: values.historyEnabled, onChange: (next) => update('historyEnabled', next) }),
          h(SettingsSwitch, { label: tr('f.historyRecordText'), checked: values.historyRecordText, onChange: (next) => update('historyRecordText', next) }),
        ]),

        h('div', { className: 'po-secTitle' }, tr('sec.model')),
        h('div', { className: 'po-card' }, [
          h('div', { className: 'po-row' }, [
            h('div', { className: 'po-rowText' }, [h('div', { className: 'po-rowLabel' }, tr('sec.model'))]),
            h(
              'select',
              {
                className: 'po-select',
                value: custom ? 'custom' : 'follow',
                'aria-label': tr('sec.model'),
                onChange: (event) => {
                  const next = event.currentTarget.value
                  setMode(next === 'custom' ? 'custom' : 'follow')
                  if (next !== 'custom') {
                    update('provider', '')
                    update('model', '')
                  }
                },
              },
              [h('option', { value: 'follow' }, tr('f.modeFollow')), h('option', { value: 'custom' }, tr('f.modeCustom'))],
            ),
          ]),
          custom
            ? fieldGrid([
                h(SettingsText, { label: tr('f.provider'), value: values.provider, placeholder: 'provider-id', onChange: (next) => update('provider', next) }),
                h(SettingsText, { label: tr('f.model'), value: values.model, placeholder: 'model-id', onChange: (next) => update('model', next) }),
                h(SettingsText, { label: tr('f.reasoningEffort'), value: values.reasoningEffort, placeholder: 'high', onChange: (next) => update('reasoningEffort', next) }),
              ])
            : null,
          customIncomplete ? h('div', { className: 'po-stack' }, [h('div', { className: 'po-hint' }, tr('field.customHint'))]) : null,
          h(SettingsNumber, { label: tr('f.maxTokens'), value: values.maxTokens, min: 64, max: 8192, step: 64, onChange: (raw) => updateNumber('maxTokens', raw) }),
          h(SettingsNumber, { label: tr('f.temperature'), value: values.temperature, min: 0, max: 2, step: 0.1, onChange: (raw) => updateNumber('temperature', raw) }),
          h(SettingsNumber, { label: tr('f.timeoutMs'), value: values.timeoutMs, min: 5000, max: 600000, step: 1000, onChange: (raw) => updateNumber('timeoutMs', raw) }),
        ]),

        h('div', { className: 'po-secTitle' }, tr('sec.context')),
        h('div', { className: 'po-card' }, [
          h(SettingsNumber, { label: tr('f.contextTurns'), value: values.contextTurns, min: 0, max: 50, onChange: (raw) => updateNumber('contextTurns', raw) }),
          h(SettingsNumber, { label: tr('f.maxInputChars'), value: values.maxInputChars, min: 200, max: 200000, step: 100, onChange: (raw) => updateNumber('maxInputChars', raw) }),
          h(SettingsNumber, { label: tr('f.maxContextChars'), value: values.maxContextChars, min: 0, max: 200000, step: 100, onChange: (raw) => updateNumber('maxContextChars', raw) }),
          h(SettingsSwitch, { label: tr('f.includeSystemPrompt'), checked: values.includeSystemPrompt, onChange: (next) => update('includeSystemPrompt', next) }),
          h(SettingsSwitch, { label: tr('f.includeProjectInfo'), checked: values.includeProjectInfo, onChange: (next) => update('includeProjectInfo', next) }),
        ]),

        h('div', { className: 'po-secTitle' }, tr('sec.prompt')),
        h('div', { className: 'po-card' }, [
          h('div', { className: 'po-stack' }, [
            h('div', { className: 'po-field' }, [
              h('div', { className: 'po-fieldLabel' }, tr('f.systemPrompt')),
              h('textarea', {
                className: 'po-textarea',
                value: values.systemPrompt,
                placeholder: tr('f.systemPromptHint'),
                'aria-label': tr('f.systemPrompt'),
                onChange: (event) => update('systemPrompt', event.currentTarget.value),
              }),
            ]),
            h('div', { className: 'po-hint' }, tr('f.systemPromptHint')),
          ]),
        ]),

        h('div', { className: 'po-secTitle' }, tr('sec.test')),
        h('div', { className: 'po-card' }, [
          h('div', { className: 'po-stack' }, [
            h('textarea', {
              className: 'po-textarea',
              value: testDraft,
              placeholder: tr('test.placeholder'),
              'aria-label': tr('test.placeholder'),
              onChange: (event) => setTestDraft(event.currentTarget.value),
            }),
            h('div', { className: 'po-btnRow' }, [
              h('button', { type: 'button', className: 'po-btn', disabled: testing, onClick: runTest }, testing ? tr('btn.trying') : tr('btn.try')),
            ]),
          ]),
          testResult === '' ? null : h('pre', { className: 'po-result' }, testResult),
        ]),


        h('div', { className: 'po-secTitle' }, tr('sec.history')),
        h('div', { className: 'po-card' }, [
          h('div', { className: 'po-stack' }, [
            history.enabled ? null : h('div', { className: 'po-hint' }, tr('h.off')),
            history.stats === null
              ? h('div', { className: 'po-hint' }, '…')
              : h('div', { className: 'po-statsLine' }, [
                  tr('h.total') + history.stats.total + tr('h.times'),
                  ' · ' + tr('h.ok') + history.stats.ok,
                  ' · ' + tr('h.failed') + history.stats.failed,
                  history.stats.avgElapsedMs === null ? '' : ' · ' + tr('h.avg') + (history.stats.avgElapsedMs / 1000).toFixed(1) + 's',
                  history.stats.adoptionRate === null ? '' : ' · ' + tr('h.adoption') + history.stats.adoptionRate + '%',
                  ' · ' + (history.stats.avgInputChars ?? 0) + '→' + (history.stats.avgOutputChars ?? 0) + ' 字',
                ].join('')),
            history.stats === null
              ? null
              : h('div', { className: 'po-hint' }, [
                  tr('h.triggers') + Object.entries(history.stats.triggers ?? {}).map(([key, count]) => triggerLabel(key) + ' ' + count).join(' / '),
                  Object.keys(history.stats.models ?? {}).length === 0
                    ? ''
                    : ' · ' + tr('h.models') + Object.entries(history.stats.models).map(([key, count]) => key + ' ' + count).join(' / '),
                ].join('')),
          ]),
          h(SettingsNumber, { label: tr('f.historyKeep'), value: values.historyKeep, min: 50, max: 10000, step: 50, onChange: (raw) => updateNumber('historyKeep', raw) }),
          h('div', { className: 'po-stack' }, [
            h('div', { className: 'po-btnRow' }, [
              h('button', { type: 'button', className: 'po-btn po-btnPrimary', disabled: historyBusy !== '' || history.total === 0, onClick: analyzeHistory }, historyBusy === 'analyze' ? tr('btn.analyzing') : tr('btn.analyze')),
              h('button', { type: 'button', className: 'po-btn', disabled: historyBusy !== '', onClick: loadHistory }, tr('btn.refresh')),
              h('button', { type: 'button', className: 'po-btn', disabled: historyBusy !== '' || history.total === 0, onClick: exportHistoryFile }, tr('btn.export')),
              h('button', { type: 'button', className: 'po-btn', disabled: historyBusy !== '' || history.total === 0, onClick: clearHistoryFile }, tr('btn.clear')),
            ]),
          ]),
          history.items.length === 0
            ? h('div', { className: 'po-histRow', style: { cursor: 'default' } }, tr('h.empty'))
            : history.items.map((item) =>
                h(
                  'button',
                  {
                    key: item.id,
                    type: 'button',
                    className: 'po-histRow',
                    'aria-current': historyDetail !== null && historyDetail.id === item.id ? 'true' : 'false',
                    onClick: () => void openHistoryItem(item.id),
                  },
                  h('span', { className: 'po-histTime' }, String(item.at).replace('T', ' ').slice(0, 19)),
                  h('span', { className: 'po-histMeta' }, [triggerLabel(item.trigger), item.model || '?', Number.isFinite(item.elapsedMs) ? (item.elapsedMs / 1000).toFixed(1) + 's' : '—', item.inputChars + '→' + item.outputChars + ' 字', item.inputPreview].join(' · ')),
                  h('span', { className: 'po-histBadge' + (item.ok ? ' ok' : '') }, item.ok ? outcomeLabel(item.outcome) : tr('outcome.rejected')),
                ),
              ),
          historyDetail === null
            ? null
            : h('pre', { className: 'po-result' }, [tr('h.detail') + '：' + String(historyDetail.at), historyDetail.input === undefined ? '' : String(historyDetail.input.text), historyDetail.output === undefined ? '' : String(historyDetail.output.text)].filter(Boolean).join('\n\n')),
          historyAnalysis === ''
            ? null
            : h('pre', { className: 'po-result' }, tr('h.analysis') + '\n\n' + historyAnalysis),
        ]),

        h('div', { className: 'po-btnRow' }, [
          h('button', { type: 'button', className: 'po-btn po-btnPrimary', disabled: saving, onClick: save }, saving ? tr('btn.saving') : tr('btn.save')),
          h('button', { type: 'button', className: 'po-btn', disabled: saving, onClick: reset }, tr('btn.resetDefault')),
        ]),
        h('div', { className: 'po-feedback' + (feedback.ok ? ' ok' : '') }, feedback.text),
        state.overridden ? h('div', { className: 'po-hint' }, tr('msg.overridden')) : null,
        state.path === '' ? null : h('div', { className: 'po-hint' }, tr('msg.path') + state.path),
      ])
    }

    const apply = (ctx) => {
      const boundTranslate = () => ctx.locale.bind(NS)
      translate = (key) => {
        try {
          return boundTranslate()(key)
        } catch {
          return ZH[key] ?? key
        }
      }

      // 样式与页面生命周期无关，可同步挂载；locale 必须等属于它的服务就绪后再注册，
      // 否则在 boot 期提前调 ctx.locale.register 会抛出并中断整个 apply。
      ctx.effect(() => {
        const style = document.createElement('style')
        style.dataset.dshPlugin = 'prompt-optimizer'
        style.textContent = CSS
        document.head.appendChild(style)
        return () => style.remove()
      }, 'prompt-optimizer: styles')

      ctx.inject(['locale'], (scope) => {
        scope.effect(() => scope.locale.register(NS, { zh: ZH, en: EN }), 'prompt-optimizer: locale')
      })

      shellResolver = (sessionId) => {
        if (typeof sessionId !== 'string' || sessionId === '') return undefined
        try {
          const conversation = ctx.get('conversation')
          const input = conversation === undefined || conversation === null ? undefined : conversation.input
          if (input === undefined || input === null || typeof input.shell !== 'function') return undefined
          return input.shell(sessionId)
        } catch {
          return undefined
        }
      }

      void loadSettings()

      // 槽位注册全部包一层 try/catch：任一槽位在本宿主版本上缺失或注册签名不符，
      // 都只丢这一个挂载点，不能把整个 client 插件打成未激活。
      const registerSlot = (slotName, entry, component) => {
        try {
          ctx.slots.inject(slotName, () => ctx.slots.register(entry, component))
        } catch (error) {
          console.warn('[prompt-optimizer] slot unavailable: ' + slotName + ' — ' + messageOf(error))
        }
      }

      registerSlot(
        'conversation.input.right',
        {
          name: 'conversation.input.right',
          id: 'prompt-optimizer',
          order: 10,
          label: () => translate('button.label'),
          locale: NS,
        },
        OptimizeButton,
      )

      registerSlot(
        'settings.section',
        {
          name: 'settings.section',
          id: 'prompt-optimizer',
          order: 55,
          label: () => translate('nav'),
          locale: NS,
          inject: () => ({ t: (key) => translate(key) }),
        },
        PromptOptimizerSettings,
      )
    }

    return { inject: ['slots', 'locale', 'conversation'], apply }
  },
})
