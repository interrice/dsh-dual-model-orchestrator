# Dual-model workflow (per-session edition)

Each **main session** independently chooses whether to enable dual-model collaboration and which commander and worker models to use:

- **Commander**: understands the goal, plans, decomposes work, defines acceptance criteria, reviews results, requests revisions and owns final delivery.
- **Worker**: runs inside `subagent` subagents to perform research, writing, coding, organization and testing, iterating on commander feedback.

## Core rules

1. **Per-session isolation**: the switch, model pair and advanced options are stored per `sessionId` in DSH's official domain storage (`storages/dual_model_sessions/sessions/<sessionId>.json`). Saving in one conversation never changes any other conversation or a profile-wide switch.
2. **Off by default**: new sessions and never-configured sessions start with dual-model off.
3. **Strict commander model lock**: while enabled for a session, the main agent loop model is locked to the chosen `commander` model regardless of prior session model state, global default model changes or manual bottom-menu model picks. It uses the official `agent.model.select()` API and never overwrites the profile's global default model.
4. **Restore on disable**: turning dual-model off for a session retires only that session's prompt section and restores the model the session used before enabling (when recorded).

## Usage

1. In the target conversation, open the bottom **model menu** and click **Dual-model workflow** (`On` / `Off` reflects this session only).
2. Toggle **Enable dual-model workflow for this session**, choose commander and worker, and optionally set review rounds, strictness and run mode.
3. Click **Save and enable**: the model is locked immediately and takes effect on the next model step. A compact status bar below the composer shows `Commander … → Worker …` and whether the commander model is currently active.

## Token-saving rules

- **Anti-stall rule (end turn after delegating)**: after background delegation, if nothing independent and immediately useful remains, end the reply right away and let subagent completion notifications start the next turn. Never wait inside a single model response with long thinking, repeated `wait_agent` calls, polling or `sleep`.
- **No `subagent_fork`, fewer and capped workers**: always use `subagent` with explicit worker `provider`/`model`; do tasks needing ≤3 read-only tool calls directly and run at most 2 subagents concurrently.
- **Compact briefs and summaries, no duplicate reading**: briefs use paths/line ranges and short acceptance criteria; workers return a ≤300-character summary, `file:line` refs, one-line verification and risks; the commander reviews from summaries and concise diffs with targeted `offset/limit` reads only when needed.
- **Lower review cap and minimal rework notes**: default **2** review rounds; style/preference nits never trigger rework; rework notes contain only failing item, evidence location and expected result.

## Requirements and limits

- The worker model must be in **Settings → Subagent → Model selection**'s allowlist with "Allow agents to choose models for Subagents" enabled.
- Worker delegation uses only `subagent` with explicit `provider` and `model`; `subagent_fork` always inherits the commander model and is not used for worker routing.
- Subagent sessions themselves never receive the orchestration prompt or commander model lock.
- If a locked commander model later becomes unavailable, requests fail visibly rather than silently falling back to another model.
- Session title generation and other auxiliary LLM calls use their own auxiliary model routes.
