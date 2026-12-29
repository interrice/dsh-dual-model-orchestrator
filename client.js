window.__ModuleLoader__.load({
  id: '@interrice/dsh-dual-model-orchestrator',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'dual-model-orchestrator';
    const PANE_KEY = 'dual-model-orchestrator';
    const STATUS_ID = 'dual-model-status';
    const STATE_URL = '/api/__dual-model/state';
    const SAVE_URL = '/api/__dual-model/save';
    const EVENTS_URL = '/api/__dual-model/events';
    const SEP = '::';
    const DESC_ID = 'dmo-desc';

    const ZH = {
      entry: '双模型协作',
      title: '双模型协作',
      stateOn: '已开启',
      stateOff: '未开启',
      desc: '主导模型规划、委派、审核并最终交付；执行模型通过 subagent 负责具体执行。',
      scopeNote: '仅对当前会话生效：每个会话独立保存开关与模型对，互不影响。新会话默认关闭。',
      enableLabel: '在本会话启用双模型协作',
      commanderLabel: '主导模型（高级模型）',
      commanderHint: '当前会话模型：{current}。保存并启用后，本会话主循环严格锁定为上方所选主导模型（不看历史状态或全局默认）。',
      lockHint: '开启期间底部模型菜单的手动切换会被自动回正；更换主导模型请直接在本面板选择并保存。',
      workerLabel: '执行模型（高性价比）',
      workerHint: '通过 subagent 子智能体调用；仅列出「设置 → 子智能体 → 模型选择」允许的模型。',
      advanced: '高级选项（{rounds} 轮 · {strictness} · {mode}）',
      roundsLabel: '最多返工轮数',
      strictnessLabel: '审核严格度',
      relaxed: '宽松',
      standard: '标准',
      strict: '严格',
      modeLabel: '运行方式',
      automatic: '自动执行',
      confirmPlan: '确认方案后执行',
      chooseModel: '请选择模型',
      unavailableSuffix: '（不可用）',
      save: '保存配置',
      saveAndEnable: '保存并启用',
      saving: '正在保存…',
      loading: '正在加载模型目录…',
      loadFailed: '加载失败：{message}',
      retry: '重试',
      saveFailed: '保存失败：{message}',
      savedDisabled: '已保存并关闭：本会话已退出双模型模式（其他会话不受影响）。',
      savedDisabledRestored: '已保存并关闭：本会话已退出双模型模式并恢复开启前模型（其他会话不受影响）。',
      savedEnabled: '已保存并启用：本会话主导模型已锁定为 {model}（其他会话不受影响）。',
      externalSynced: '已同步本会话在其他窗口保存的最新配置。',
      externalUpdated: '提示：本会话的配置刚在其他窗口有更新；你当前有未保存修改，点保存将以你的修改为准。',
      menuOnTitle: '本会话双模型已开启：主导 {commander}，执行 {worker}。点击配置。',
      menuOffTitle: '本会话未开启双模型（每个会话独立配置，互不影响）。点击配置。',
      barOnLabel: '双模型',
      barCommander: '主导 {model}',
      barWorker: '执行 {model}',
      barLocked: '主导模型运行中',
      barSwitching: '锁定中（当前 {model}）',
      barTitle: '本会话双模型已开启。修改配置：底部模型菜单 → 双模型协作',
      noCatalog: '当前没有可用的模型目录。',
      catalogError: '模型目录异常：{message}',
      subagentDisabled: '子智能体模型选择未启用。请到「设置 → 子智能体 → 模型选择」开启「允许 Agent 为子智能体选择模型」，并勾选执行模型。',
      subagentUnavailable: '未检测到子智能体模型选择服务，委派到指定执行模型可能不可用。',
      subagentError: '读取子智能体模型选择设置失败：{message}',
      workerNoneAllowed: '子智能体允许列表中当前没有可用模型，请先在设置中勾选执行模型。',
      errMissingCommander: '请先选择主导模型。',
      errMissingWorker: '请先选择执行模型。',
      errCatalogUnavailable: '模型目录服务不可用，无法校验所选模型。',
      errCommanderUnavailable: '主导模型 {provider}/{model} 当前不可用，请重新选择。',
      errWorkerUnavailable: '执行模型 {provider}/{model} 当前不可用，请重新选择。',
      errSubagentDisabled: '子智能体模型选择未启用：请先到「设置 → 子智能体 → 模型选择」开启「允许 Agent 为子智能体选择模型」，并把执行模型加入允许列表。',
      errSubagentError: '读取子智能体模型选择设置失败：{message}',
      errWorkerNotAllowed: '执行模型 {provider}/{model} 不在「子智能体 → 模型选择」的允许列表中。请先在设置中勾选该模型，或改选允许列表中的模型。',
    };

    const EN = {
      entry: 'Dual-model workflow',
      title: 'Dual-model workflow',
      stateOn: 'On',
      stateOff: 'Off',
      desc: 'The commander plans, delegates, reviews and delivers; the worker executes via subagent.',
      scopeNote: 'Applies to this session only: each session saves its own switch and model pair independently.',
      enableLabel: 'Enable dual-model workflow for this session',
      commanderLabel: 'Commander model (premium)',
      commanderHint: 'Current session model: {current}. Saving enabled locks this session\'s loop to the chosen commander (ignoring prior state or global default).',
      lockHint: 'While enabled, manual picks in the bottom model menu are snapped back. Change the commander here and save.',
      workerLabel: 'Worker model (cost-effective)',
      workerHint: 'Invoked through subagent; only models allowed in Settings → Subagent → Model selection are listed.',
      advanced: 'Advanced options ({rounds} rounds · {strictness} · {mode})',
      roundsLabel: 'Max review rounds',
      strictnessLabel: 'Review strictness',
      relaxed: 'Relaxed',
      standard: 'Standard',
      strict: 'Strict',
      modeLabel: 'Run mode',
      automatic: 'Automatic',
      confirmPlan: 'Confirm plan first',
      chooseModel: 'Choose a model',
      unavailableSuffix: ' (unavailable)',
      save: 'Save configuration',
      saveAndEnable: 'Save and enable',
      saving: 'Saving…',
      loading: 'Loading model catalog…',
      loadFailed: 'Load failed: {message}',
      retry: 'Retry',
      saveFailed: 'Save failed: {message}',
      savedDisabled: 'Saved and off for this session. Other sessions are unaffected.',
      savedDisabledRestored: 'Saved and off for this session; previous model restored. Other sessions are unaffected.',
      savedEnabled: 'Saved and enabled: commander locked to {model} for this session only.',
      externalSynced: 'Synced latest settings saved for this session in another window.',
      externalUpdated: 'This session\'s settings were just changed in another window; saving here will apply your edits.',
      menuOnTitle: 'Dual-model ON for this session. Commander: {commander}; Worker: {worker}.',
      menuOffTitle: 'Dual-model is OFF for this session (independent per session).',
      barOnLabel: 'Dual-model',
      barCommander: 'Commander {model}',
      barWorker: 'Worker {model}',
      barLocked: 'Commander active',
      barSwitching: 'Locking (now {model})',
      barTitle: 'Dual-model is on for this session. Edit via model menu → Dual-model workflow',
      noCatalog: 'No model catalog is available.',
      catalogError: 'Model catalog issue: {message}',
      subagentDisabled: 'Subagent model selection is off. Turn it on in Settings → Subagent → Model selection and include the worker model.',
      subagentUnavailable: 'Subagent model-selection service unavailable; worker routing may be unavailable.',
      subagentError: 'Failed to read subagent model-selection settings: {message}',
      workerNoneAllowed: 'No model in the subagent allowlist is currently available.',
      errMissingCommander: 'Choose a commander model first.',
      errMissingWorker: 'Choose a worker model first.',
      errCatalogUnavailable: 'Model catalog is unavailable.',
      errCommanderUnavailable: 'Commander {provider}/{model} is unavailable.',
      errWorkerUnavailable: 'Worker {provider}/{model} is unavailable.',
      errSubagentDisabled: 'Subagent model selection is disabled in Settings.',
      errSubagentError: 'Failed to read subagent settings: {message}',
      errWorkerNotAllowed: 'Worker {provider}/{model} is not in the subagent allowlist.',
    };

    const ERROR_KEYS = {
      'missing-commander': 'errMissingCommander',
      'missing-worker': 'errMissingWorker',
      'catalog-unavailable': 'errCatalogUnavailable',
      'commander-unavailable': 'errCommanderUnavailable',
      'worker-unavailable': 'errWorkerUnavailable',
      'subagent-disabled': 'errSubagentDisabled',
      'subagent-error': 'errSubagentError',
      'worker-not-allowed': 'errWorkerNotAllowed',
    };

    const CSS = `
.dmo-entry{box-sizing:border-box;display:flex;align-items:center;gap:6px;width:100%;min-height:34px;padding:0 8px;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;text-align:start;cursor:pointer}
.dmo-entry:disabled{opacity:.5;cursor:default}
.dmo-entry:focus-visible{outline:none;background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2))}
@media (hover:hover){.dmo-entry:not(:disabled):hover{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2))}}
.dmo-mark{display:inline-flex;align-items:center;justify-content:center;flex:none;min-width:22px;height:20px;padding:0 4px;border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:10px;font-weight:700;line-height:1}
.dmo-entry-label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dmo-entry-state{flex:none;color:var(--dsw-alias-label-secondary);font-size:12px}
.dmo-entry-state.is-on{color:var(--dsw-alias-brand-primary);font-weight:600}
.dmo-entry-chevron{flex:none;color:var(--dsw-alias-label-secondary);font-size:16px;line-height:1}
.dmo-pane{box-sizing:border-box;display:flex;flex-direction:column;gap:8px;min-width:0;width:100%;padding:2px 8px 8px;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px}
.dmo-pane *{box-sizing:border-box}
.dmo-desc{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dmo-scope{margin:0;padding:5px 7px;border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-size:12px;line-height:17px;overflow-wrap:anywhere}
.dmo-switch{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:34px;padding:0;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;text-align:start;cursor:pointer}
.dmo-switch:disabled{opacity:.55;cursor:default}
.dmo-switch:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:2px}
.dmo-track{position:relative;flex:none;width:36px;height:20px;border-radius:999px;background:var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));transition:background .12s ease}
.dmo-switch[aria-checked=true] .dmo-track{background:var(--dsw-alias-brand-primary)}
.dmo-thumb{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-switch-thumb,var(--dsw-alias-label-secondary));transition:transform .12s ease,background .12s ease}
.dmo-switch[aria-checked=true] .dmo-thumb{transform:translateX(16px);background:var(--dsw-alias-label-primary-foreground,#fff)}
.dmo-field{display:flex;flex-direction:column;gap:4px;min-width:0}
.dmo-label{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:16px}
.dmo-select,.dmo-number{box-sizing:border-box;width:100%;min-height:32px;padding:4px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:20px}
.dmo-select:focus-visible,.dmo-number:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px}
.dmo-select:disabled,.dmo-number:disabled{opacity:.55;cursor:default}
.dmo-hint{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:17px;overflow-wrap:anywhere}
.dmo-note{margin:0;padding:6px 8px;border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:17px;overflow-wrap:anywhere}
.dmo-note.warn{color:var(--dsw-alias-state-warn-primary)}
.dmo-note.error{color:var(--dsw-alias-state-error-primary)}
.dmo-advanced{min-width:0}
.dmo-summary{cursor:pointer;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;padding:4px 0;overflow-wrap:anywhere}
.dmo-summary:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px}
.dmo-advanced-body{display:flex;flex-direction:column;gap:8px;padding-top:6px}
.dmo-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;min-width:0}
.dmo-footer{position:sticky;bottom:0;z-index:2;display:flex;flex-direction:column;gap:6px;margin:0 -8px -8px;padding:8px;background:var(--dsw-alias-menu-group-header-fill,var(--dsw-alias-bg-overlay))}
.dmo-save{width:100%;min-height:34px;padding:6px 12px;border:0;border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-foreground,#fff);font:inherit;font-size:13px;font-weight:600;line-height:20px;cursor:pointer}
.dmo-save:disabled,.dmo-save[aria-disabled=true]{opacity:.55;cursor:default}
.dmo-save:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:2px}
.dmo-feedback{margin:0;font-size:12px;line-height:17px;overflow-wrap:anywhere;color:var(--dsw-alias-label-secondary)}
.dmo-feedback.ok{color:var(--dsw-alias-state-success-primary)}
.dmo-feedback.warn{color:var(--dsw-alias-state-warn-primary)}
.dmo-feedback.error{color:var(--dsw-alias-state-error-primary)}
.dmo-status{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dmo-retry{margin-left:6px;border:0;padding:0;background:transparent;color:var(--dsw-alias-brand-primary);font:inherit;font-size:12px;text-decoration:underline;cursor:pointer}
.dmo-statusbar{box-sizing:border-box;display:inline-flex;align-items:center;flex-wrap:wrap;gap:6px;max-width:100%;padding:2px 8px;border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:18px}
.dmo-statusbar-mark{display:inline-flex;align-items:center;justify-content:center;padding:0 4px;border-radius:4px;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-foreground,#fff);font-size:10px;font-weight:700;line-height:15px}
.dmo-statusbar-title{color:var(--dsw-alias-label-primary);font-weight:600}
.dmo-statusbar-model{color:var(--dsw-alias-label-primary)}
.dmo-statusbar-sep{color:var(--dsw-alias-label-secondary);opacity:.6}
.dmo-statusbar-state.is-ok{color:var(--dsw-alias-state-success-primary,var(--dsw-alias-brand-primary))}
.dmo-statusbar-state.is-warn{color:var(--dsw-alias-state-warn-primary,var(--dsw-alias-brand-primary))}
    `;

    const fallbackZh = typeof navigator !== 'undefined' && String(navigator.language || '').toLowerCase().startsWith('zh');
    const fallbackT = key => (fallbackZh ? ZH : EN)[key] || key;

    function errorMessage(error) {
      return error && error.message ? String(error.message) : String(error);
    }

    function describeServerError(t, body, fallback) {
      if (body && typeof body.code === 'string' && ERROR_KEYS[body.code]) {
        // Prefer server message when it carries specific detail (e.g. underlying cause).
        if (body.code === 'commander-unavailable' || body.code === 'worker-unavailable' || body.code === 'subagent-error') {
          if (typeof body.error === 'string' && body.error) return body.error;
        }
        return t(ERROR_KEYS[body.code], body.params && typeof body.params === 'object' ? body.params : {});
      }
      if (body && typeof body.error === 'string' && body.error) return body.error;
      return fallback;
    }

    function routeKey(provider, model) {
      return provider && model ? provider + SEP + model : '';
    }

    function parseRouteKey(key) {
      const index = typeof key === 'string' ? key.indexOf(SEP) : -1;
      if (index < 0) return { provider: '', model: '' };
      return { provider: key.slice(0, index), model: key.slice(index + SEP.length) };
    }

    function normalizeRounds(value) {
      const number = Number(value);
      if (!Number.isFinite(number)) return 2;
      return Math.min(8, Math.max(1, Math.round(number)));
    }

    function cloneGroups(rawGroups) {
      const out = [];
      if (!Array.isArray(rawGroups)) return out;
      for (const group of rawGroups) {
        if (!group || typeof group.id !== 'string') continue;
        const models = [];
        for (const model of Array.isArray(group.models) ? group.models : []) {
          if (!model || typeof model.id !== 'string') continue;
          models.push({ id: model.id, name: typeof model.name === 'string' && model.name ? model.name : model.id });
        }
        if (models.length) out.push({ id: group.id, name: typeof group.name === 'string' && group.name ? group.name : group.id, models });
      }
      return out;
    }

    function normalizeSubagent(raw) {
      const allowed = ['ready', 'disabled', 'unavailable', 'error'];
      if (!raw || typeof raw !== 'object') return { status: 'unavailable', routes: [], message: '' };
      const routes = Array.isArray(raw.routes)
        ? raw.routes.filter(route => route && typeof route.provider === 'string' && typeof route.model === 'string')
          .map(route => ({ provider: route.provider, model: route.model }))
        : [];
      return {
        status: allowed.includes(raw.status) ? raw.status : 'unavailable',
        routes,
        message: typeof raw.message === 'string' ? raw.message : '',
      };
    }

    function filterWorkerGroups(groups, subagent) {
      if (subagent.status !== 'ready') return groups;
      const allowed = new Set(subagent.routes.map(route => routeKey(route.provider, route.model)));
      const out = [];
      for (const group of groups) {
        const models = group.models.filter(model => allowed.has(routeKey(group.id, model.id)));
        if (models.length) out.push({ id: group.id, name: group.name, models });
      }
      return out;
    }

    function describeRoute(groups, provider, model) {
      if (!provider || !model) return '—';
      for (const group of groups) {
        if (group.id !== provider) continue;
        for (const item of group.models) {
          if (item.id === model) return group.name + ' · ' + item.name;
        }
        return group.name + ' · ' + model;
      }
      return provider + '/' + model;
    }

    function buildDraft(config, groups, subagent) {
      const source = config && typeof config === 'object' ? config : {};
      const workerGroups = filterWorkerGroups(groups, subagent);
      let workerProvider = typeof source.workerProvider === 'string' ? source.workerProvider : '';
      let workerModel = typeof source.workerModel === 'string' ? source.workerModel : '';
      if ((!workerProvider || !workerModel) && subagent.status === 'ready') {
        for (const group of workerGroups) {
          if (group.models.length) {
            workerProvider = group.id;
            workerModel = group.models[0].id;
            break;
          }
        }
      }
      return {
        enabled: source.enabled === true,
        commanderProvider: typeof source.commanderProvider === 'string' ? source.commanderProvider : '',
        commanderModel: typeof source.commanderModel === 'string' ? source.commanderModel : '',
        workerProvider,
        workerModel,
        maxReviewRounds: normalizeRounds(source.maxReviewRounds),
        reviewStrictness: ['relaxed', 'standard', 'strict'].includes(source.reviewStrictness) ? source.reviewStrictness : 'standard',
        executionMode: ['automatic', 'confirm-plan'].includes(source.executionMode) ? source.executionMode : 'automatic',
      };
    }

    function focusableControls(root) {
      if (!root || typeof root.querySelectorAll !== 'function') return [];
      const selector = 'button:not([disabled]), select:not([disabled]), input:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
      return Array.from(root.querySelectorAll(selector)).filter(element => {
        if (typeof element.closest === 'function') {
          const details = element.closest('details');
          if (details && details.open !== true && element.tagName !== 'SUMMARY') return false;
        }
        return typeof element.getClientRects !== 'function' || element.getClientRects().length > 0;
      });
    }

    function onPaneKeyDown(event) {
      const key = event.key;
      if (event.nativeEvent && event.nativeEvent.isComposing) return;
      const target = event.target;
      const tag = target && target.tagName ? String(target.tagName).toUpperCase() : '';
      if (key === 'Tab') {
        event.preventDefault();
        event.stopPropagation();
        const items = focusableControls(event.currentTarget);
        if (items.length === 0) return;
        const active = typeof document !== 'undefined' ? document.activeElement : null;
        let index = items.indexOf(active);
        if (index < 0) index = event.shiftKey ? 0 : -1;
        const step = event.shiftKey ? -1 : 1;
        index = (index + step + items.length) % items.length;
        items[index].focus();
        return;
      }
      if ((key === 'ArrowUp' || key === 'ArrowDown') && (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA')) {
        event.stopPropagation();
      }
    }

    function ModelSelect(props) {
      const { label, value, groups, disabled, onChange, t } = props;
      let found = false;
      const children = [];
      if (value) {
        for (const group of groups) {
          for (const model of group.models) {
            if (routeKey(group.id, model.id) === value) { found = true; break; }
          }
          if (found) break;
        }
      }
      if (!value) {
        children.push(h('option', { key: '__placeholder', value: '' }, t('chooseModel')));
      } else if (!found) {
        const route = parseRouteKey(value);
        children.push(h('option', { key: '__missing', value }, route.provider + '/' + route.model + t('unavailableSuffix')));
      }
      for (const group of groups) {
        children.push(h('optgroup', { key: 'group:' + group.id, label: group.name },
          group.models.map(model => h('option', {
            key: routeKey(group.id, model.id),
            value: routeKey(group.id, model.id),
          }, model.name))
        ));
      }
      return h('label', { className: 'dmo-field' },
        h('span', { className: 'dmo-label' }, label),
        h('select', {
          className: 'dmo-select',
          value,
          disabled,
          onChange: event => onChange(parseRouteKey(event.target.value)),
        }, children)
      );
    }

    /** Per-window reactive cache synced via NDJSON push stream and hydrated via /state. */
    function createSessionStore() {
      const records = new Map();
      const listeners = new Map();
      const reconnectListeners = new Set();
      let ctrl = null;
      let retryTimer = null;
      let stopped = false;
      let running = false;

      function notify(sessionId) {
        const set = listeners.get(sessionId);
        if (set) for (const fn of [...set]) {
          try { fn(); } catch { /* isolate component listeners */ }
        }
      }

      function set(sessionId, config) {
        if (!sessionId) return;
        const prev = records.get(sessionId);
        const next = config && typeof config === 'object' ? config : null;
        if (prev === next) return;
        if (prev && next && prev.updatedAt === next.updatedAt && JSON.stringify(prev) === JSON.stringify(next)) return;
        records.set(sessionId, next);
        notify(sessionId);
      }

      function get(sessionId) {
        return records.get(sessionId) || null;
      }

      function subscribe(sessionId, fn) {
        let set = listeners.get(sessionId);
        if (!set) { set = new Set(); listeners.set(sessionId, set); }
        set.add(fn);
        return () => {
          set.delete(fn);
          if (!set.size) listeners.delete(sessionId);
        };
      }

      function onReconnect(fn) {
        reconnectListeners.add(fn);
        return () => reconnectListeners.delete(fn);
      }

      async function streamLoop() {
        if (running) return;
        running = true;
        let connectedOnce = false;
        while (!stopped) {
          try {
            ctrl = new AbortController();
            const res = await fetch(EVENTS_URL, { cache: 'no-store', signal: ctrl.signal });
            if (!res.ok || !res.body) throw new Error('HTTP ' + res.status);
            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            for (;;) {
              const { value, done } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              let nl = buffer.indexOf('\n');
              while (nl >= 0) {
                const line = buffer.slice(0, nl).trim();
                buffer = buffer.slice(nl + 1);
                nl = buffer.indexOf('\n');
                if (!line) continue;
                let msg = null;
                try { msg = JSON.parse(line); } catch { msg = null; }
                if (!msg || typeof msg !== 'object') continue;
                if (msg.type === 'changed' && typeof msg.sessionId === 'string') {
                  set(msg.sessionId, msg.config || null);
                } else if (msg.type === 'ready') {
                  if (connectedOnce) {
                    for (const fn of [...reconnectListeners]) {
                      try { fn(); } catch { /* ignore */ }
                    }
                  }
                  connectedOnce = true;
                }
              }
            }
          } catch (error) {
            if (stopped) break;
          }
          if (stopped) break;
          await new Promise(resolve => { retryTimer = setTimeout(resolve, 1500); });
          retryTimer = null;
        }
        running = false;
      }

      return {
        get,
        set,
        subscribe,
        onReconnect,
        start() {
          stopped = false;
          if (!running) void streamLoop();
        },
        stop() {
          stopped = true;
          if (ctrl) { try { ctrl.abort(); } catch { /* ignore */ } }
          if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
          listeners.clear();
          reconnectListeners.clear();
        },
      };
    }

    function fetchSessionState(sessionId) {
      return fetch(`${STATE_URL}?sessionId=${encodeURIComponent(sessionId || '')}`, { cache: 'no-store' }).then(async response => {
        let body = null;
        try { body = await response.json(); } catch (_) { body = null; }
        if (!response.ok || !body || body.ok !== true) {
          throw new Error(body && body.error ? String(body.error) : 'HTTP ' + response.status);
        }
        return body;
      });
    }

    function useSessionConfig(store, sessionId) {
      const [value, setValue] = React.useState(() => store.get(sessionId));
      React.useEffect(() => {
        setValue(store.get(sessionId));
        return store.subscribe(sessionId, () => setValue(store.get(sessionId)));
      }, [store, sessionId]);
      return value;
    }

    function createComponents(store) {
      function useIsChild(props) {
        const addressedChild = props.useSession(snapshot => snapshot.subagent !== null);
        const listedChild = props.useSessions(state => state.byId[props.sessionId] && state.byId[props.sessionId].origin === 'subagent');
        return addressedChild === true || listedChild === true;
      }

      function MenuEntry(props) {
        const t = typeof props.t === 'function' ? props.t : fallbackT;
        const isChild = useIsChild(props);
        const record = useSessionConfig(store, props.sessionId);

        React.useEffect(() => {
          if (isChild || !props.sessionId) return () => {};
          let alive = true;
          fetchSessionState(props.sessionId).then(body => {
            if (alive) store.set(props.sessionId, body.config);
          }).catch(() => {});
          return () => { alive = false; };
        }, [isChild, props.sessionId, store]);

        if (isChild) return null;
        const on = Boolean(record && record.enabled);
        const title = on
          ? t('menuOnTitle', { commander: `${record.commanderProvider}/${record.commanderModel}`, worker: `${record.workerProvider}/${record.workerModel}` })
          : t('menuOffTitle');
        return h('button', {
          type: 'button',
          role: 'menuitem',
          className: 'dmo-entry',
          title,
          'data-model-menu-pane': PANE_KEY,
          disabled: props.locked === true,
          onClick: () => props.openPane({ key: PANE_KEY, title: t('title') }),
        },
          h('style', null, CSS),
          h('span', { className: 'dmo-mark', 'aria-hidden': true }, '2×'),
          h('span', { className: 'dmo-entry-label' }, t('entry')),
          h('span', { className: 'dmo-entry-state' + (on ? ' is-on' : '') }, on ? t('stateOn') : t('stateOff')),
          h('span', { className: 'dmo-entry-chevron', 'aria-hidden': true }, '›')
        );
      }

      function Pane(props) {
        const t = typeof props.t === 'function' ? props.t : fallbackT;
        const locked = props.locked === true;
        const sessionId = props.sessionId;
        const isChild = useIsChild(props);
        const record = useSessionConfig(store, sessionId);

        const [phase, setPhase] = React.useState('loading');
        const [loadError, setLoadError] = React.useState('');
        const [reloadKey, setReloadKey] = React.useState(0);
        const [catalog, setCatalog] = React.useState({ groups: [], default: null });
        const [catalogError, setCatalogError] = React.useState('');
        const [subagent, setSubagent] = React.useState({ status: 'unavailable', routes: [], message: '' });
        const [draft, setDraft] = React.useState(null);
        const [busy, setBusy] = React.useState(false);
        const [feedback, setFeedback] = React.useState(null);
        const [warning, setWarning] = React.useState('');

        const dirtyRef = React.useRef(false);
        const lastSyncedRecordRef = React.useRef(null);
        const lastUpdatedAtRef = React.useRef(0);
        const draftRef = React.useRef(null);
        draftRef.current = draft;

        const projection = typeof props.useProjection === 'function' ? props.useProjection('modelSelection') : undefined;
        const sessionSelection = projection ? (projection.next || projection.lastUsed) : null;

        React.useEffect(() => {
          if (isChild || !sessionId) return () => {};
          let alive = true;
          dirtyRef.current = false;
          lastSyncedRecordRef.current = null;
          setPhase('loading');
          setLoadError('');
          setFeedback(null);
          setWarning('');
          fetchSessionState(sessionId).then(async body => {
            if (!alive) return;
            const groups = cloneGroups(body.catalog && body.catalog.groups);
            const subagentInfo = normalizeSubagent(body.subagent);
            const issues = [];
            if (typeof body.catalogError === 'string' && body.catalogError) issues.push(body.catalogError);
            if (body.catalog && Array.isArray(body.catalog.failures)) {
              for (const failure of body.catalog.failures) {
                if (failure && failure.message) issues.push((failure.name || failure.id || '') + ': ' + failure.message);
              }
            }
            setCatalog({
              groups,
              default: body.catalog && body.catalog.default && typeof body.catalog.default.provider === 'string' && typeof body.catalog.default.model === 'string'
                ? { provider: body.catalog.default.provider, model: body.catalog.default.model }
                : null,
            });
            setSubagent(subagentInfo);
            setCatalogError(issues.join('; '));
            setDraft(buildDraft(body.config, groups, subagentInfo));
            lastUpdatedAtRef.current = Number(body.config && body.config.updatedAt) || 0;
            lastSyncedRecordRef.current = body.config || null;
            store.set(sessionId, body.config || null);
            dirtyRef.current = false;
            setPhase('ready');
          }).catch(error => {
            if (!alive) return;
            setLoadError(errorMessage(error));
            setPhase('error');
          });
          return () => { alive = false; };
        }, [reloadKey, isChild, sessionId, store]);

        // External updates (e.g. another window saving this same session) sync into draft
        // unless the user has unsaved local edits.
        React.useEffect(() => {
          if (phase !== 'ready' || isChild || !record || busy) return;
          if (record === lastSyncedRecordRef.current) return;
          const nextDraft = buildDraft(record, catalog.groups, subagent);
          if (!dirtyRef.current) {
            const changed = draftRef.current && JSON.stringify(nextDraft) !== JSON.stringify(draftRef.current);
            lastSyncedRecordRef.current = record;
            lastUpdatedAtRef.current = Number(record.updatedAt) || 0;
            dirtyRef.current = false;
            setDraft(nextDraft);
            setWarning('');
            if (changed) setFeedback({ kind: 'ok', text: t('externalSynced') });
          } else if ((Number(record.updatedAt) || 0) !== lastUpdatedAtRef.current) {
            setWarning(t('externalUpdated'));
          }
        }, [record, phase, busy, isChild, catalog.groups, subagent, t]);

        React.useEffect(() => {
          if (phase !== 'ready' || !draft || draft.commanderProvider || dirtyRef.current) return;
          const preferred = sessionSelection && sessionSelection.provider && sessionSelection.model
            ? sessionSelection
            : catalog.default;
          if (!preferred || !preferred.provider || !preferred.model) return;
          setDraft(previous => (previous && !previous.commanderProvider
            ? { ...previous, commanderProvider: preferred.provider, commanderModel: preferred.model }
            : previous));
        }, [phase, draft, sessionSelection, catalog]);

        if (isChild) return null;

        const style = h('style', null, CSS);
        const dataAttr = { 'data-dual-model-pane': PANE_KEY, onKeyDown: onPaneKeyDown };

        if (phase === 'loading') {
          return h('div', Object.assign({ className: 'dmo-pane' }, dataAttr), style,
            h('p', { className: 'dmo-status', role: 'status' }, t('loading')));
        }
        if (phase === 'error') {
          return h('div', Object.assign({ className: 'dmo-pane' }, dataAttr), style,
            h('p', { className: 'dmo-note error', role: 'alert' }, t('loadFailed', { message: loadError }),
              h('button', { type: 'button', className: 'dmo-retry', autoFocus: true, onClick: () => setReloadKey(n => n + 1) }, t('retry'))));
        }
        if (!draft) {
          return h('div', Object.assign({ className: 'dmo-pane' }, dataAttr), style,
            h('p', { className: 'dmo-status' }, t('noCatalog')));
        }

        const disabled = busy || locked;
        const subagentBlocks = subagent.status === 'disabled' || subagent.status === 'error';
        const workerGroups = filterWorkerGroups(catalog.groups, subagent);
        const update = patch => {
          dirtyRef.current = true;
          setDraft(previous => (previous ? { ...previous, ...patch } : previous));
        };

        const save = async () => {
          if (busy || locked || !draft || (subagentBlocks && draft.enabled)) return;
          setBusy(true);
          setFeedback(null);
          setWarning('');
          const payload = { ...draft, sessionId, maxReviewRounds: normalizeRounds(draft.maxReviewRounds) };
          try {
            const response = await fetch(SAVE_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            });
            let body = null;
            try { body = await response.json(); } catch (_) { body = null; }
            if (!response.ok || !body || body.ok !== true) {
              throw new Error(describeServerError(t, body, 'HTTP ' + response.status));
            }
            const savedCfg = body.config || payload;
            lastSyncedRecordRef.current = savedCfg;
            lastUpdatedAtRef.current = Number(savedCfg.updatedAt) || 0;
            dirtyRef.current = false;
            store.set(sessionId, savedCfg);
            setDraft(buildDraft(savedCfg, catalog.groups, subagent));
            if (savedCfg.enabled) {
              setFeedback({ kind: body.warning ? 'warn' : 'ok', text: t('savedEnabled', { model: savedCfg.commanderModel }) });
              if (body.warning) setWarning(body.warning);
            } else {
              setFeedback({ kind: 'ok', text: body.restored ? t('savedDisabledRestored') : t('savedDisabled') });
            }
          } catch (error) {
            setFeedback({ kind: 'error', text: t('saveFailed', { message: errorMessage(error) }) });
          } finally {
            setBusy(false);
          }
        };

        const notes = [];
        if (catalogError) {
          notes.push(h('p', { key: 'catalog-error', className: 'dmo-note warn', role: 'status' }, t('catalogError', { message: catalogError })));
        }
        if (catalog.groups.length === 0) {
          notes.push(h('p', { key: 'no-catalog', className: 'dmo-note warn', role: 'status' }, t('noCatalog')));
        }
        if (subagent.status === 'disabled') {
          notes.push(h('p', { key: 'subagent-disabled', className: 'dmo-note warn', role: 'status' }, t('subagentDisabled')));
        } else if (subagent.status === 'unavailable') {
          notes.push(h('p', { key: 'subagent-unavailable', className: 'dmo-note warn', role: 'status' }, t('subagentUnavailable')));
        } else if (subagent.status === 'error') {
          notes.push(h('p', { key: 'subagent-error', className: 'dmo-note error', role: 'status' }, t('subagentError', { message: subagent.message })));
        } else if (workerGroups.length === 0) {
          notes.push(h('p', { key: 'worker-none', className: 'dmo-note warn', role: 'status' }, t('workerNoneAllowed')));
        }

        const currentText = sessionSelection
          ? describeRoute(catalog.groups, sessionSelection.provider, sessionSelection.model)
          : '—';
        const roundsText = draft.maxReviewRounds === '' ? '?' : draft.maxReviewRounds;
        const saveDisabled = locked || (subagentBlocks && draft.enabled);
        const modeKey = draft.executionMode === 'automatic' ? 'automatic' : 'confirmPlan';
        const strictnessKey = ['relaxed', 'standard', 'strict'].includes(draft.reviewStrictness) ? draft.reviewStrictness : 'standard';

        return h('div', Object.assign({ className: 'dmo-pane' }, dataAttr), style,
          h('p', { className: 'dmo-desc', id: DESC_ID }, t('desc')),
          h('p', { className: 'dmo-scope' }, t('scopeNote')),
          h('button', {
            type: 'button',
            role: 'switch',
            'aria-checked': draft.enabled,
            'aria-describedby': DESC_ID,
            className: 'dmo-switch',
            disabled,
            autoFocus: true,
            onClick: () => update({ enabled: !draft.enabled }),
          },
            h('span', null, t('enableLabel')),
            h('span', { className: 'dmo-track', 'aria-hidden': true }, h('span', { className: 'dmo-thumb' }))
          ),
          notes,
          h(ModelSelect, {
            label: t('commanderLabel'),
            value: routeKey(draft.commanderProvider, draft.commanderModel),
            groups: catalog.groups,
            disabled,
            onChange: value => update({ commanderProvider: value.provider, commanderModel: value.model }),
            t,
          }),
          h('p', { className: 'dmo-hint' }, t('commanderHint', { current: currentText })),
          draft.enabled ? h('p', { className: 'dmo-hint' }, t('lockHint')) : null,
          h(ModelSelect, {
            label: t('workerLabel'),
            value: routeKey(draft.workerProvider, draft.workerModel),
            groups: workerGroups,
            disabled: disabled || subagentBlocks,
            onChange: value => update({ workerProvider: value.provider, workerModel: value.model }),
            t,
          }),
          h('p', { className: 'dmo-hint' }, t('workerHint')),
          h('details', { className: 'dmo-advanced' },
            h('summary', { className: 'dmo-summary' }, t('advanced', {
              rounds: roundsText,
              strictness: t(strictnessKey),
              mode: t(modeKey),
            })),
            h('div', { className: 'dmo-advanced-body' },
              h('div', { className: 'dmo-row' },
                h('label', { className: 'dmo-field' },
                  h('span', { className: 'dmo-label' }, t('roundsLabel')),
                  h('input', {
                    className: 'dmo-number',
                    type: 'number',
                    inputMode: 'numeric',
                    min: 1,
                    max: 8,
                    step: 1,
                    value: draft.maxReviewRounds,
                    disabled,
                    onChange: event => {
                      const raw = event.target.value;
                      if (raw === '') { update({ maxReviewRounds: '' }); return; }
                      const value = Number(raw);
                      if (Number.isFinite(value)) update({ maxReviewRounds: value });
                    },
                    onBlur: () => update({ maxReviewRounds: normalizeRounds(draft.maxReviewRounds) }),
                  })
                ),
                h('label', { className: 'dmo-field' },
                  h('span', { className: 'dmo-label' }, t('strictnessLabel')),
                  h('select', {
                    className: 'dmo-select',
                    value: draft.reviewStrictness,
                    disabled,
                    onChange: event => update({ reviewStrictness: event.target.value }),
                  },
                    h('option', { value: 'relaxed' }, t('relaxed')),
                    h('option', { value: 'standard' }, t('standard')),
                    h('option', { value: 'strict' }, t('strict'))
                  )
                )
              ),
              h('label', { className: 'dmo-field' },
                h('span', { className: 'dmo-label' }, t('modeLabel')),
                h('select', {
                  className: 'dmo-select',
                  value: draft.executionMode,
                  disabled,
                  onChange: event => update({ executionMode: event.target.value }),
                },
                  h('option', { value: 'automatic' }, t('automatic')),
                  h('option', { value: 'confirm-plan' }, t('confirmPlan'))
                )
              )
            )
          ),
          h('div', { className: 'dmo-footer' },
            h('button', {
              type: 'button',
              className: 'dmo-save',
              disabled: saveDisabled,
              'aria-disabled': busy ? 'true' : undefined,
              'aria-busy': busy ? 'true' : undefined,
              onClick: save,
            }, busy ? t('saving') : (draft.enabled ? t('saveAndEnable') : t('save'))),
            warning ? h('p', { className: 'dmo-feedback warn', role: 'status' }, warning) : null,
            feedback ? h('p', {
              className: 'dmo-feedback ' + feedback.kind,
              role: feedback.kind === 'error' ? 'alert' : 'status',
            }, feedback.text) : null
          )
        );
      }

      function ComposerStatus(props) {
        const t = typeof props.t === 'function' ? props.t : fallbackT;
        const isChild = useIsChild(props);
        const sessionId = props.sessionId;
        const record = useSessionConfig(store, sessionId);
        const projection = typeof props.useProjection === 'function' ? props.useProjection('modelSelection') : undefined;
        const sessionSelection = projection ? (projection.next || projection.lastUsed) : null;

        React.useEffect(() => {
          if (isChild || !sessionId) return () => {};
          let alive = true;
          const refresh = () => {
            fetchSessionState(sessionId).then(body => {
              if (alive) store.set(sessionId, body.config);
            }).catch(() => {});
          };
          refresh();
          const offReconnect = store.onReconnect(refresh);
          return () => { alive = false; offReconnect(); };
        }, [isChild, sessionId, store]);

        if (isChild || !record || !record.enabled) return null;

        const locked = Boolean(
          sessionSelection &&
          sessionSelection.provider === record.commanderProvider &&
          sessionSelection.model === record.commanderModel
        );
        return h('div', { className: 'dmo-statusbar', title: t('barTitle'), 'data-dual-model-status': 'on' },
          h('style', null, CSS),
          h('span', { className: 'dmo-statusbar-mark' }, '2×'),
          h('span', { className: 'dmo-statusbar-title' }, t('barOnLabel')),
          h('span', { className: 'dmo-statusbar-sep', 'aria-hidden': true }, '·'),
          h('span', { className: 'dmo-statusbar-model' }, t('barCommander', { model: record.commanderModel })),
          h('span', { className: 'dmo-statusbar-sep', 'aria-hidden': true }, '→'),
          h('span', { className: 'dmo-statusbar-model' }, t('barWorker', { model: record.workerModel })),
          h('span', { className: 'dmo-statusbar-sep', 'aria-hidden': true }, '·'),
          locked
            ? h('span', { className: 'dmo-statusbar-state is-ok' }, '✓ ' + t('barLocked'))
            : h('span', { className: 'dmo-statusbar-state is-warn' },
                t('barSwitching', { model: sessionSelection && sessionSelection.model ? sessionSelection.model : '?' }))
        );
      }

      return { MenuEntry, Pane, ComposerStatus };
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN }), 'dual-model-orchestrator: locale');

        const store = createSessionStore();
        ctx.effect(() => {
          store.start();
          return () => store.stop();
        }, 'dual-model-orchestrator: per-session config event stream');

        const { MenuEntry, Pane, ComposerStatus } = createComponents(store);

        ctx.effect(() => ctx.slots.inject('conversation.input.model.options', () => ctx.slots.register({
          name: 'conversation.input.model.options',
          id: PANE_KEY,
          order: 30,
          locale: NS,
        }, MenuEntry)), 'dual-model-orchestrator: menu entry');

        ctx.effect(() => ctx.slots.inject('conversation.input.model.pane', () => ctx.slots.register({
          name: 'conversation.input.model.pane',
          key: PANE_KEY,
          locale: NS,
        }, Pane)), 'dual-model-orchestrator: settings pane');

        ctx.effect(() => ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: STATUS_ID,
          order: 2,
          locale: NS,
        }, ComposerStatus)), 'dual-model-orchestrator: composer status badge');
      },
    };
  },
});
