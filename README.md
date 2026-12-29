# dsh-dual-model-orchestrator

[中文说明](README.zh-CN.md)

A per-session dual-model collaboration plugin for DeepSeek Harness (DSH). Each main conversation can independently pair a **commander model** (planning, delegation, review, final delivery) with a **cost-effective worker model** (execution via the `subagent` tool). New sessions are off by default and never affect each other.

## What it does

- **Per-session isolation**: the switch, commander/worker model pair, review rounds, strictness and run mode are stored per `sessionId` in DSH's official storage domain (`storages/dual_model_sessions/sessions/<sessionId>.json`). Saving in one chat never changes another chat or the profile's global default model.
- **Off by default**: new sessions and never-configured sessions start with dual-model off.
- **Strict commander model lock**: while enabled for a session, its main agent loop is locked to the chosen commander model through the official `agent.model.select()` API, plus drift relock and a pre-step guard. Picking another model in the bottom model menu snaps back to the commander. The profile's global default model is never modified.
- **Restore on disable**: turning dual-model off for a session removes its orchestration prompt section and restores the model that session used before enabling (when recorded).
- **Worker delegation via `subagent` only**: workers run in `subagent` child agents with explicit `provider`/`model` (never `subagent_fork`, which would inherit the commander). Subagent sessions themselves never receive the orchestration prompt or model lock.
- **Token-saving orchestration prompt**: end turn after background delegation instead of busy-waiting, compact self-contained briefs, short worker summaries with `file:line` references, capped review rounds (default 2, max configurable 1–8), and concurrency capped at 2 workers.
- **Cross-window sync**: configuration changes push to every open window through an NDJSON event stream.

## How to use

1. In a main conversation, open the **bottom model menu** and click **双模型协作** / **Dual-model workflow** (`已开启` / `未开启` reflects this session only).
2. Toggle **Enable dual-model workflow for this session**, choose a commander model and a worker model, and optionally adjust review rounds, review strictness (`relaxed` / `standard` / `strict`) and run mode (`automatic` / `confirm-plan`).
3. Click **Save and enable**. The model locks immediately (the currently streaming response is not interrupted; the new model applies from the next model step). A compact status bar below the composer shows `Commander … → Worker …` and whether the commander is currently active.
4. To turn it off for this conversation, return to the same pane, switch it off and click **Save configuration**.

## Requirements

- **DSH `^0.4.0-rc.1`** (declared in `engines.dsh`; verified on DSH `0.4.0-rc.1` Desktop).
- Both the commander model and the worker model must already be configured and routable in your DSH profile (checked via `llm.resolveCallConfig` when saving).
- The worker model must be allowed for subagents: open **Settings → Subagent → Model selection** (设置 → 子智能体 → 模型选择), turn on **Allow agents to choose models for Subagents** and add the worker model to the allowlist. Saving refuses with a clear message if this is not set up.
- Pure JavaScript ESM with zero runtime npm dependencies and no build scripts; native modules are not used.

## Install

### Option A: Prebuilt Release tarball (recommended, no build)

Installs directly from the prebuilt package attached to the latest GitHub Release — no git clone and no build-script approval needed:

```sh
# DSH Desktop (profile name is usually desktop):
dsh plugin --profile desktop add https://github.com/interrice/dsh-dual-model-orchestrator/releases/latest/download/dsh-dual-model-orchestrator.tgz

# Or plain dsh web (profile name web, or your custom profile name):
dsh plugin --profile web add https://github.com/interrice/dsh-dual-model-orchestrator/releases/latest/download/dsh-dual-model-orchestrator.tgz
```

In **DSH Desktop** you can also open **Plugins → Add plugin**, paste the tarball URL above, and click **Install**, then **Enable now**. Restart DSH if it prompts you to.

> Desktop note: on DSH Desktop, prefer **Plugins → Add plugin** (or pass `--profile desktop` explicitly on the CLI). Running `dsh plugin --profile web add ...` installs into the `web` profile rather than the profile used by the Desktop window.

### Option B: From GitHub source

In **DSH Desktop → Plugins → Add plugin**, enter:

```text
github:interrice/dsh-dual-model-orchestrator
```

Or via CLI (replace `desktop` with your actual profile name):

```sh
dsh plugin --profile desktop add github:interrice/dsh-dual-model-orchestrator
```

### Option C: Plugin Market (`dshmarket`)

Once the listing in [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) merges and the catalog refreshes, open **Plugins → Plugin Market**, search for `dual-model-orchestrator` or `interrice/dsh-dual-model-orchestrator`, and install with one click.

## Notes and limits

- Changing commander model while dual-model is on should be done inside the plugin pane (manual bottom-menu model picks are treated as drift and reverted).
- If the locked commander model's credential expires, its provider is disabled or the model is removed, requests fail visibly rather than silently falling back to another model.
- Session title generation and other auxiliary LLM calls use their own auxiliary model routes and are not locked.
- Host endpoints are registered through DSH's official `ctx.connection.fetch.register` under `/api/__dual-model/state` (GET), `/api/__dual-model/save` (POST) and `/api/__dual-model/events` (GET, NDJSON). The plugin makes no outbound network requests of its own and never reads or stores API keys.

## License

MIT, see [LICENSE](LICENSE).
