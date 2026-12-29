/**
 * Host half of the Dual-Model Orchestrator plugin (per-session edition).
 *
 * - Stores an independent configuration per main sessionId in ctx.storageDomain
 *   (never writes profile cordis.patch.yml and never touches global default model).
 * - Injects the orchestration prompt section ONLY into sessions whose own
 *   configuration has enabled=true (and never into subagent sessions).
 * - Hard-locks the main agent loop model of an enabled session to its configured
 *   commanderProvider/commanderModel via agent.model.select(), drift relock and
 *   a pre-step guard — independent of prior session state or global defaults.
 * - Serves per-session state/save endpoints and an NDJSON event stream to push
 *   config changes to every open Web window.
 */

export const name = 'dual-model-orchestrator'

/** The prompt section registry is the only hard dependency. */
export const inject = ['systemPrompt']

const STATE_PATH = '/api/__dual-model/state'
const SAVE_PATH = '/api/__dual-model/save'
const EVENTS_PATH = '/api/__dual-model/events'

const DOMAIN_NAME = 'dual_model_sessions'
const TABLE_NAME = 'sessions'
const STREAM_HEARTBEAT_MS = 25000

const REVIEW_LEVELS = new Set(['relaxed', 'standard', 'strict'])
const EXECUTION_MODES = new Set(['automatic', 'confirm-plan'])

const STRICTNESS = {
  relaxed: '只要结果覆盖核心目标且没有影响使用的明显错误，即可通过；不为措辞或小瑕疵返工。',
  standard: '对照关键验收标准核查关键证据，重要错误必须返工；措辞、排版与锦上添花项一律不返工。',
  strict: '核查关键边界、证据充分性与残余风险；仍只针对实质缺陷返工，纯风格与主观偏好不返工。',
}

/** An input-level failure whose message is safe to show to the user. */
class UserFacingError extends Error {
  constructor(code, message, params) {
    super(message)
    this.code = code
    this.params = params && typeof params === 'object' ? params : undefined
  }
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

function normalizeBaseConfig(input) {
  const source = input && typeof input === 'object' ? input : {}
  const rounds = Number(source.maxReviewRounds)
  return {
    enabled: source.enabled === true,
    commanderProvider: cleanText(source.commanderProvider),
    commanderModel: cleanText(source.commanderModel),
    workerProvider: cleanText(source.workerProvider),
    workerModel: cleanText(source.workerModel),
    maxReviewRounds: Number.isFinite(rounds) ? Math.min(8, Math.max(1, Math.round(rounds))) : 2,
    reviewStrictness: REVIEW_LEVELS.has(source.reviewStrictness) ? source.reviewStrictness : 'standard',
    executionMode: EXECUTION_MODES.has(source.executionMode) ? source.executionMode : 'automatic',
  }
}

function normalizeStoredRecord(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('dual-model session record must be a plain object')
  }
  const base = normalizeBaseConfig(input)
  const updatedAt = Number(input.updatedAt)
  return {
    ...base,
    restoreProvider: cleanText(input.restoreProvider),
    restoreModel: cleanText(input.restoreModel),
    restoreEffort: cleanText(input.restoreEffort),
    updatedAt: Number.isFinite(updatedAt) ? updatedAt : 0,
  }
}

/** Duck-typed schema accepted by storage-domain (calls .parse only). */
const sessionRecordSchema = { parse: normalizeStoredRecord }

function isReady(config) {
  return Boolean(
    config && config.enabled &&
    config.commanderProvider && config.commanderModel &&
    config.workerProvider && config.workerModel
  )
}

function withReady(config) {
  return { ...config, ready: isReady(config) }
}

function publicConfig(record) {
  const base = normalizeBaseConfig(record)
  const updatedAt = Number(record && record.updatedAt)
  return withReady({ ...base, updatedAt: Number.isFinite(updatedAt) ? updatedAt : 0 })
}

function isSubagentHeader(header) {
  if (!header) return false
  return header.origin === 'subagent' || (typeof header.delegationDepth === 'number' && header.delegationDepth > 0)
}

function sameRoute(a, b) {
  return Boolean(a && b && a.provider === b.provider && a.model === b.model)
}

function instruction(config) {
  const confirmPlan = config.executionMode === 'confirm-plan'
    ? '先向用户展示精炼方案（≤400字）与验收标准，得到明确确认后再委派执行。'
    : '方案明确后可以直接进入委派执行；仅在需求存在关键歧义或需要额外授权时询问用户。'
  const strictness = STRICTNESS[config.reviewStrictness] || STRICTNESS.standard
  return [
    '## 双模型协作模式（仅当前会话生效）',
    '',
    `你是本会话的【主导模型 Commander】，本会话主循环模型已由系统强制锁定为 ${config.commanderProvider}/${config.commanderModel}（即当前执行主循环的模型就是你，用户对双模型参数的选择直接决定了这一模型，不依赖历史状态或全局默认模型）。你对最终结果负全责。`,
    `执行模型（Worker）为：${config.workerProvider}/${config.workerModel}，它只通过子智能体运行。`,
    '',
    '### 防呆铁律：委派后先结束回合，等通知再干（最优先遵守）',
    '后台委派子代理后，若没有“不依赖子代理结果、当下就能独立推进”的具体工作，立即结束本轮回复，用一两句话告知用户已委派哪些子任务、正在等什么；等 DSH 的子代理完成通知自动开启新回合后，再审核、整合或决定下一步。',
    '严禁为了“等子代理”而在单条模型响应里长时间思考或空转，也不要反复调用 wait_agent、list_agents、轮询命令或 sleep 去“陪等”。长时间把一条模型响应挂在生成状态里既白烧推理 Token，又容易触发连接断流。',
    '',
    '### 省 Token 执行规则',
    `1. 检索、撰写、编码、整理、测试等细节执行工作，只通过 subagent 工具委派给执行模型：每次必须同时显式指定 provider="${config.workerProvider}" 和 model="${config.workerModel}"（用户明确要求其他模型时除外）。`,
    '   - 不要使用 subagent_fork：它不支持指定 provider/model 会强制继承你的模型，还会把你的全部历史与工具结果复制给执行者，极耗 Token。',
    '2. 少派、合并派、限并发：预计你自己 3 次以内只读工具调用即可完成的小查询/小改动直接自己做。相邻小检索合并成一个子任务；同时运行的子代理最多 2 个。',
    '3. 任务简报自包含且精简：只写目标、相关文件路径与行号、边界、2–4 条可验证验收标准、可写范围和返回格式，不粘贴无关历史或大段原文。',
    '4. 约束执行者返回格式：在简报中要求执行者优先精准检索、遇卡点及时汇报，最后只返回「结论摘要(≤300字) + 改动/证据位置(文件:行号) + 验证结果一句话 + 遗留风险(无则写无)」，不要回传大段源码或日志原文。',
    '5. 主模型不重复读原文：不重复读取执行者已核查的同一批文件。审核优先看其摘要、文件:行号定位和精简 diff；只有关键验收项存疑时才用带 offset/limit 的定点小范围读取核实，不全文重读被改文件或回放长测试日志。',
    '',
    '### 审核与交付',
    `6. ${confirmPlan}`,
    `7. 审核严格度：${config.reviewStrictness}（${strictness}）只审核关键验收点，不逐行全文复读。确需返工时，用 send_message 发极简修改单（仅写：未通过项 + 文件/行号证据 + 期望结果），不重贴原任务或背景；同一执行项最多返工 ${config.maxReviewRounds} 轮。`,
    '8. 避免在膨胀上下文里死磕：同一问题返工 1 次仍未通过时，小改由你直接定点修正；若执行者上下文已被大量失败尝试污染，改用新的 subagent（非 fork）附精简问题清单重做，不无限续聊。',
    '9. 达到返工上限仍不合格时不得假装通过：向用户说明残余风险与需要用户决定的事项。收齐必要结果后做最小必要整合与针对性检查再交付，交付摘要保持精炼，不堆叠执行者原始报告。',
    '10. 用户要求停止、调整方案或更换模型时立即服从；安全规则、权限和用户确认要求始终优先。',
    '',
    '本规程只约束当前会话，与其他会话互不影响。',
  ].join('\n')
}

function readSubagentSelection(ctx) {
  const service = ctx.get('subagentModelSelection')
  if (!service || typeof service.allowedRoutes !== 'function') {
    return { status: 'unavailable', routes: [], message: '' }
  }
  try {
    const routes = service.allowedRoutes()
    if (routes === undefined || routes === null) {
      return { status: 'disabled', routes: [], message: '' }
    }
    return {
      status: 'ready',
      routes: routes.map(route => ({ provider: String(route.provider), model: String(route.model) })),
      message: '',
    }
  } catch (error) {
    return { status: 'error', routes: [], message: errorMessage(error) }
  }
}

async function readCatalog(ctx) {
  const controller = ctx.get('modelController')
  if (!controller || typeof controller.catalog !== 'function') {
    return { catalog: { groups: [], default: null, failures: [] }, catalogError: '模型目录服务不可用' }
  }
  try {
    const catalog = await controller.catalog()
    const groups = Array.isArray(catalog && catalog.groups) ? catalog.groups : []
    const failures = Array.isArray(catalog && catalog.failures) ? catalog.failures : []
    return {
      catalog: {
        groups: groups.map(group => ({
          id: String(group.id),
          name: String(group.name || group.id),
          models: (Array.isArray(group.models) ? group.models : []).map(model => ({
            id: String(model.id),
            name: String(model.name || model.id),
          })),
        })),
        default: catalog && catalog.default && typeof catalog.default === 'object'
          ? {
              provider: String(catalog.default.provider || ''),
              model: String(catalog.default.model || ''),
            }
          : null,
        failures: failures.map(failure => ({
          id: String(failure && failure.id || ''),
          name: String(failure && failure.name || ''),
          message: String(failure && failure.message || ''),
        })),
      },
      catalogError: '',
    }
  } catch (error) {
    return { catalog: { groups: [], default: null, failures: [] }, catalogError: errorMessage(error) }
  }
}

async function validateForSave(ctx, next) {
  if (!next.enabled) return
  if (!next.commanderProvider || !next.commanderModel) {
    throw new UserFacingError('missing-commander', '请先选择主导模型。')
  }
  if (!next.workerProvider || !next.workerModel) {
    throw new UserFacingError('missing-worker', '请先选择执行模型。')
  }
  const llm = ctx.get('llm') || ctx.llm
  if (!llm || typeof llm.resolveCallConfig !== 'function') {
    throw new UserFacingError('catalog-unavailable', '模型路由服务不可用，无法校验所选模型。')
  }
  try {
    await llm.resolveCallConfig({ provider: next.commanderProvider, model: next.commanderModel })
  } catch (error) {
    throw new UserFacingError(
      'commander-unavailable',
      `主导模型 ${next.commanderProvider}/${next.commanderModel} 当前不可调用：${errorMessage(error)}`,
      { provider: next.commanderProvider, model: next.commanderModel },
    )
  }
  try {
    await llm.resolveCallConfig({ provider: next.workerProvider, model: next.workerModel })
  } catch (error) {
    throw new UserFacingError(
      'worker-unavailable',
      `执行模型 ${next.workerProvider}/${next.workerModel} 当前不可调用：${errorMessage(error)}`,
      { provider: next.workerProvider, model: next.workerModel },
    )
  }

  const subagent = readSubagentSelection(ctx)
  if (subagent.status === 'disabled') {
    throw new UserFacingError('subagent-disabled', '子智能体模型选择未启用：请先到「设置 → 子智能体 → 模型选择」开启「允许 Agent 为子智能体选择模型」，并把执行模型加入允许列表。')
  }
  if (subagent.status === 'error') {
    throw new UserFacingError('subagent-error', `读取子智能体模型选择设置失败：${subagent.message}`, { message: subagent.message })
  }
  if (subagent.status === 'ready') {
    const allowed = subagent.routes.some(route =>
      route.provider === next.workerProvider && route.model === next.workerModel)
    if (!allowed) {
      throw new UserFacingError(
        'worker-not-allowed',
        `执行模型 ${next.workerProvider}/${next.workerModel} 不在「子智能体 → 模型选择」的允许列表中。请先在设置中勾选该模型，或改选允许列表中的模型。`,
        { provider: next.workerProvider, model: next.workerModel },
      )
    }
  }
}

const json = (payload, status = 200) => new Response(JSON.stringify(payload), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
})

const NDJSON_HEADERS = {
  'Content-Type': 'application/x-ndjson; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  'X-Accel-Buffering': 'no',
}

async function readJson(request) {
  let body
  try {
    body = await request.json()
  } catch {
    throw new UserFacingError('invalid-json', '请求内容不是有效的 JSON。')
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new UserFacingError('invalid-body', '无效的配置数据。')
  }
  return body
}

const DOMAIN_SPEC = {
  name: DOMAIN_NAME,
  version: 1,
  layout: 'per-record',
  invalidRecords: 'backup-and-skip',
  tables: { sessions: { valueSchema: sessionRecordSchema } },
}

/**
 * @param {any} ctx Cordis plugin context
 * @param {Record<string, unknown>} rawConfig row config from the bundle patch (used ONLY as prefill defaults, never as enabled)
 */
export function apply(ctx, rawConfig) {
  // Legacy rawConfig.enabled is intentionally ignored: dual-model is strictly per session.
  const template = { ...normalizeBaseConfig(rawConfig), enabled: false, updatedAt: 0 }

  ctx.inject(['storageDomain', 'agents', 'sessions', 'llm', 'connection'], scope => {
    let domain = null
    let table = null
    let closed = false
    let saveQueue = Promise.resolve()
    const pendingRelocks = new Set()
    /** @type {Set<{ send: (obj: unknown) => void, close: () => void }>} */
    const streamClients = new Set()

    function getStoredRecord(sessionId) {
      if (closed || !sessionId || !table) return undefined
      try {
        return table.get(sessionId)
      } catch {
        return undefined
      }
    }

    function getDisplayConfig(sessionId) {
      const record = getStoredRecord(sessionId)
      return record ? publicConfig(record) : publicConfig(template)
    }

    function activeLockConfig(sessionId, header) {
      if (closed || !sessionId || isSubagentHeader(header)) return undefined
      const record = getStoredRecord(sessionId)
      return isReady(record) ? record : undefined
    }

    function lockSelectionOf(cfg) {
      // Deliberately omit reasoningEffort so commander uses its own adapter default,
      // never inheriting an effort belonging to a previous session model.
      return { provider: cfg.commanderProvider, model: cfg.commanderModel }
    }

    function applyLockToAgent(agent, cfg) {
      if (!agent || !agent.model || typeof agent.model.select !== 'function') return false
      try {
        agent.model.select(lockSelectionOf(cfg))
        return true
      } catch (error) {
        scope.logger.warn(`dual-model: failed to lock model for ${String(agent.id)}: ${errorMessage(error)}`)
        return false
      }
    }

    function reconcileOnlineAgents() {
      try {
        for (const agent of scope.agents.list()) {
          const session = agent && agent.session
          const cfg = activeLockConfig(session && session.id ? session.id : agent && agent.id, session && session.header)
          if (cfg) applyLockToAgent(agent, cfg)
        }
      } catch (error) {
        scope.logger.warn(`dual-model: online agent reconcile failed: ${errorMessage(error)}`)
      }
    }

    function broadcast(payload) {
      for (const client of [...streamClients]) {
        try {
          client.send(payload)
        } catch {
          client.close()
        }
      }
    }

    function enqueueSave(job) {
      const run = saveQueue.then(job, job)
      saveQueue = run.then(() => undefined, () => undefined)
      return run
    }

    function currentSelectionBeforeLock(sessionId) {
      const agent = scope.agents.get(sessionId)
      if (agent && agent.model && typeof agent.model.current === 'function') {
        try {
          const cur = agent.model.current()
          if (cur && cur.provider && cur.model) {
            return { provider: cleanText(cur.provider), model: cleanText(cur.model), reasoningEffort: cleanText(cur.reasoningEffort) }
          }
        } catch { /* fall through */ }
      }
      const session = scope.sessions.get(sessionId)
      if (session && typeof session.requestContext === 'function') {
        const rc = session.requestContext()
        if (rc && rc.provider && rc.model) return { provider: cleanText(rc.provider), model: cleanText(rc.model), reasoningEffort: '' }
      }
      if (session && typeof session.requestHeader === 'function') {
        const rh = session.requestHeader()
        if (rh && rh.config && rh.config.provider && rh.config.model) {
          return { provider: cleanText(rh.config.provider), model: cleanText(rh.config.model), reasoningEffort: cleanText(rh.config.reasoningEffort) }
        }
      }
      return { provider: '', model: '', reasoningEffort: '' }
    }

    // 1. Storage lifecycle (opened asynchronously inside a synchronous effect;
    //    domain.close() is awaited by Cordis on plugin unload/reload).
    scope.effect(() => {
      let disposedLocally = false
      const openDomain = async () => {
        for (let attempt = 0; attempt < 50; attempt++) {
          if (disposedLocally || closed) return
          try {
            const opened = await scope.storageDomain.open(DOMAIN_SPEC)
            if (disposedLocally || closed) {
              await opened.close()
              return
            }
            domain = opened
            table = opened.table(TABLE_NAME)
            reconcileOnlineAgents()
            return
          } catch (error) {
            const msg = errorMessage(error)
            const code = error && error.code
            const alreadyOpen = code === 'already-open' || msg.includes('already-open') || msg.includes('already open')
            if (alreadyOpen && attempt < 49) {
              await new Promise(resolve => setTimeout(resolve, 100))
              continue
            }
            scope.logger.error(`dual-model: failed to open per-session storage: ${msg}`)
            return
          }
        }
      }
      void openDomain()
      return async () => {
        disposedLocally = true
        closed = true
        const current = domain
        domain = null
        table = null
        if (current) {
          try {
            await current.close()
          } catch (error) {
            scope.logger.warn(`dual-model: failed to close storage domain: ${errorMessage(error)}`)
          }
        }
      }
    }, 'dual-model-orchestrator: per-session storage domain')

    // 2. Per-session prompt section: registered once globally, rendered per sessionId.
    scope.effect(() => ctx.systemPrompt.section({
      name: 'dual-model-orchestrator',
      order: 68,
      interpolate: false,
      text: context => {
        try {
          const session = context && context.session
          if (!session || isSubagentHeader(session.header)) return ''
          const cfg = activeLockConfig(session.id, session.header)
          return cfg ? instruction(cfg) : ''
        } catch {
          return ''
        }
      },
    }), 'dual-model-orchestrator: per-session prompt section')

    // 3a. Lock on every agent creation/resume, BEFORE any step can run.
    scope.on('agent/created', ({ agent } = {}) => {
      try {
        const session = agent && agent.session
        const cfg = activeLockConfig(session && session.id ? session.id : agent && agent.id, session && session.header)
        if (cfg) applyLockToAgent(agent, cfg)
      } catch (error) {
        scope.logger.warn(`dual-model: agent/created lock error: ${errorMessage(error)}`)
      }
      return undefined
    })

    // 3b. Re-lock asynchronously after external model/selection drift (e.g. bottom menu).
    //     Never append inside session/event synchronously (SessionStore reentry guard).
    scope.on('session/event', (session, event) => {
      try {
        if (!event || event.type !== 'model/selection' || !session) return
        const id = session.id
        const cfg = activeLockConfig(id, session.header)
        if (!cfg || sameRoute(event.data, lockSelectionOf(cfg))) return
        if (pendingRelocks.has(id)) return
        pendingRelocks.add(id)
        queueMicrotask(() => {
          pendingRelocks.delete(id)
          try {
            if (closed) return
            const latest = activeLockConfig(id, session.header)
            if (!latest) return
            const agent = scope.agents.get(id)
            if (agent) applyLockToAgent(agent, latest)
          } catch (error) {
            scope.logger.warn(`dual-model: deferred relock error: ${errorMessage(error)}`)
          }
        })
      } catch {
        /* never disturb session event publication */
      }
    })

    // 3c. Final pre-step guard: ensures even a race after microtasks cannot send this step to another model.
    scope.on('agent/pre-step', (payload, next) => {
      try {
        const agent = payload && payload.agent
        const modelSelection = payload && payload.modelSelection
        const session = agent && agent.session
        const cfg = activeLockConfig(session && session.id ? session.id : agent && agent.id, session && session.header)
        if (cfg) {
          const target = lockSelectionOf(cfg)
          if (!modelSelection || modelSelection.provider !== target.provider || modelSelection.model !== target.model) {
            applyLockToAgent(agent, cfg)
            if (modelSelection && typeof modelSelection === 'object' && !Object.isFrozen(modelSelection)) {
              try {
                modelSelection.provider = target.provider
                modelSelection.model = target.model
                delete modelSelection.reasoningEffort
              } catch { /* preselected lock already applied for subsequent steps */ }
            }
          }
        }
      } catch (error) {
        scope.logger.warn(`dual-model: pre-step guard error: ${errorMessage(error)}`)
      }
      return next()
    }, { prepend: true })

    // 4. HTTP endpoints (state, save, and NDJSON change stream).
    scope.effect(() => {
      const offState = scope.connection.fetch.register({
        path: STATE_PATH,
        methods: ['GET'],
        requestBody: 'buffered',
        async fetch(request) {
          try {
            const url = new URL(request.url || '/', 'http://dsh.internal')
            const sessionId = cleanText(url.searchParams.get('sessionId'))
            const [catalogResult] = await Promise.all([readCatalog(ctx)])
            return json({
              ok: true,
              sessionId,
              saved: Boolean(getStoredRecord(sessionId)),
              config: getDisplayConfig(sessionId),
              catalog: catalogResult.catalog,
              catalogError: catalogResult.catalogError,
              subagent: readSubagentSelection(ctx),
            })
          } catch (error) {
            return json({ ok: false, code: 'state-failed', error: errorMessage(error) }, 500)
          }
        },
      })

      const offSave = scope.connection.fetch.register({
        path: SAVE_PATH,
        methods: ['POST'],
        requestBody: 'buffered',
        async fetch(request) {
          try {
            const body = await readJson(request)
            const sessionId = cleanText(body.sessionId)
            if (!sessionId) {
              throw new UserFacingError('missing-session', '缺少会话 ID，无法按会话保存配置。')
            }
            const liveSession = scope.sessions.get(sessionId)
            if (liveSession && isSubagentHeader(liveSession.header)) {
              throw new UserFacingError('subagent-session', '子智能体会话不支持开启双模型协作，请在主会话中配置。')
            }

            const next = normalizeBaseConfig(body)
            await validateForSave(scope, next)

            const result = await enqueueSave(async () => {
              if (closed || !table) {
                throw new UserFacingError('storage-unavailable', '按会话配置存储尚未就绪，请稍后重试。')
              }
              const prev = getStoredRecord(sessionId)
              let restoreProvider = prev ? prev.restoreProvider : ''
              let restoreModel = prev ? prev.restoreModel : ''
              let restoreEffort = prev ? prev.restoreEffort : ''

              if (next.enabled && !(prev && prev.enabled)) {
                const cur = currentSelectionBeforeLock(sessionId)
                restoreProvider = cur.provider
                restoreModel = cur.model
                restoreEffort = cur.reasoningEffort
              }

              const record = normalizeStoredRecord({
                ...next,
                restoreProvider: next.enabled ? restoreProvider : '',
                restoreModel: next.enabled ? restoreModel : '',
                restoreEffort: next.enabled ? restoreEffort : '',
                updatedAt: Date.now(),
              })

              // Persist to durable storage FIRST (domain commits memory after disk write),
              // so every lock hook immediately observes the new configuration.
              await table.put(sessionId, record)

              let lockApplied = false
              let restoreApplied = false
              let warning = ''

              if (next.enabled) {
                let agent = scope.agents.get(sessionId)
                if (!agent) {
                  const controller = scope.get('sessionController')
                  if (controller && typeof controller.resolveAgent === 'function') {
                    try {
                      const resolved = await controller.resolveAgent(sessionId)
                      if (resolved && resolved.agent) agent = resolved.agent
                      else if (resolved && resolved.error) warning = `会话模型稍后自动锁定（${resolved.error.message || resolved.error.code || 'resolve pending'}）。`
                    } catch (error) {
                      warning = `会话模型稍后自动锁定（${errorMessage(error)}）。`
                    }
                  }
                }
                if (agent) {
                  lockApplied = applyLockToAgent(agent, record)
                  if (lockApplied && agent.session) {
                    try { await scope.sessions.flush(agent.session) } catch { /* durable via normal persistence path */ }
                  }
                }
                if (!lockApplied) {
                  warning = warning || '配置已保存，当前会话可能正忙；下一次模型请求前会自动锁定为主导模型。'
                }
              } else if (prev && prev.enabled && restoreProvider && restoreModel) {
                const agent = scope.agents.get(sessionId)
                if (agent) {
                  try {
                    agent.model.select({
                      provider: restoreProvider,
                      model: restoreModel,
                      ...(restoreEffort ? { reasoningEffort: restoreEffort } : {}),
                    })
                    restoreApplied = true
                    try { await scope.sessions.flush(agent.session) } catch { /* best effort */ }
                  } catch (error) {
                    scope.logger.warn(`dual-model: failed to restore model for ${sessionId}: ${errorMessage(error)}`)
                  }
                }
              }

              broadcast({ type: 'changed', sessionId, config: publicConfig(record) })
              return { record: publicConfig(record), lockApplied, restoreApplied, warning }
            })

            return json({
              ok: true,
              sessionId,
              saved: true,
              config: result.record,
              lockApplied: result.lockApplied,
              restored: result.restoreApplied,
              warning: result.warning,
            })
          } catch (error) {
            const status = error instanceof UserFacingError ? 400 : 500
            return json({
              ok: false,
              code: error instanceof UserFacingError ? error.code : 'save-failed',
              error: errorMessage(error),
              ...(error instanceof UserFacingError && error.params ? { params: error.params } : {}),
            }, status)
          }
        },
      })

      const offEvents = scope.connection.fetch.register({
        path: EVENTS_PATH,
        methods: ['GET'],
        requestBody: 'buffered',
        fetch(request) {
          const encoder = new TextEncoder()
          let cleanupStream = () => {}
          const stream = new ReadableStream({
            start(controller) {
              let active = true
              let entry = null
              const cleanup = () => {
                if (!active) return
                active = false
                if (entry) streamClients.delete(entry)
              }
              const send = obj => {
                if (!active || closed) return
                try {
                  controller.enqueue(encoder.encode(`${JSON.stringify(obj)}\n`))
                } catch {
                  cleanup()
                }
              }
              entry = {
                send,
                close: () => {
                  cleanup()
                  try { controller.close() } catch { /* already closed */ }
                },
              }
              streamClients.add(entry)
              cleanupStream = cleanup
              if (request.signal) {
                if (request.signal.aborted) {
                  entry.close()
                  return
                }
                request.signal.addEventListener('abort', () => cleanup(), { once: true })
              }
              send({ type: 'ready', time: Date.now() })
            },
            cancel() {
              cleanupStream()
            },
          })
          return new Response(stream, { status: 200, headers: NDJSON_HEADERS })
        },
      })

      const heartbeat = setInterval(() => {
        broadcast({ type: 'ping', time: Date.now() })
      }, STREAM_HEARTBEAT_MS)

      return () => {
        clearInterval(heartbeat)
        closed = true
        for (const client of [...streamClients]) {
          try { client.close() } catch { /* best effort */ }
        }
        streamClients.clear()
        for (const off of [offState, offSave, offEvents]) {
          try {
            const pending = off && off()
            if (pending && typeof pending.catch === 'function') pending.catch(() => {})
          } catch {
            /* route removal is best effort during unload */
          }
        }
      }
    }, 'dual-model-orchestrator: per-session HTTP routes')
  })
}
