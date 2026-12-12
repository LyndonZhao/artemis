# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

ARTEMIS is an autonomous multimodal Android agent and testing framework. It drives real
phones (via ADB / UIAutomator2 / an on-device Accessibility Helper) from a natural-language
goal, and reports a structured test outcome. It reaches 99%+ on Google's AndroidWorld
benchmark.

Three front ends sit on one runtime: a CLI, an MCP server (for Claude Code / Codex /
Antigravity / Cursor), and a web console (Angular UI + FastAPI admin server). A separate
zero-dependency `artemis-client` package is the remote SDK for driving a device host from
another machine.

## Commands

Requires Python 3.12+ and [uv](https://docs.astral.sh/uv/).

```bash
uv sync --dev                # install deps (creates .venv)
make setup                   # install + build UI + install pre-commit hooks
```

```bash
make test                    # deterministic suite, no device/credentials needed
make test-integration        # cross-component tests; may need model credentials
make test-device             # android + e2e tests; needs an attached, authorized device
make test-all                # every test tree; needs a fully provisioned environment
make lint                    # ruff format --check + ruff check + quality ratchet
make format                  # ruff format + ruff check --fix
make typecheck               # pyright over the protected core module list
make precommit-install       # install git hooks
```

Single test / subset (the default `addopts` excludes `integration`, `e2e`, `cloud`,
`manual`, and `android` markers, so a device test needs an explicit override):

```bash
uv run pytest tests/unit/graph/test_graph.py::test_ratchet_baseline_survives_consecutive_small_edits -v
uv run pytest tests/unit -k "operator"
uv run pytest tests/integration -m "integration and not android"   # integration layer
uv run pytest tests/e2e -m "e2e"                                   # device layer
```

Frontend (Angular 22, in `apps/showcase_ui`):

```bash
npm ci && npm run build          # or: make build-ui
npm test -- --watch=false --browsers=ChromeHeadless
```

Running the agent itself:

```bash
uv run artemis run "Open Settings, find Battery and tell me current level" --profile flash
uv run artemis run "<goal>" --profile pro --verification-level checkpoints
uv run artemis ui                # web console at http://localhost:8000
uv run artemis mcp --install all # write MCP config into your IDE
uv run artemis doctor            # prerequisites, device, credentials diagnostics
uv run artemis helper status     # on-device Accessibility Helper
uv run artemis init              # interactive quickstart wizard (API keys + device)
uv run artemis batch             # run a batch of automation tasks
uv run artemis trace list|view   # inspect and query execution traces
uv run artemis server web        # Cloud Run proxy / web dashboard server
uv run artemis restart|stop|status  # manage the local web console + server
uv run artemis-admin             # FastAPI admin server alone (apps.admin_console.server:main)
```

`uv run artemis run` and `uv run artemis batch` accept `--profile flash|pro`,
`--verification-level off|final|checkpoints|strict`,
`--explorer-pro-mode flash|pro|ultra`, and `--explorer-flash-mode flash|pro|ultra`.

## Architecture

### The two execution profiles

This is the single most important concept in the repo. Every entry point dispatches on
`profile`:

- **Flash** (`--profile flash`) — `artemis/agents/flash/runner.py`. A plain reactive
  observe-think-act loop: one model, the live screenshot, the element list, action tools.
  No plan, no notes, no ADB shell, no safety net, no checker. ~3–5 s per step. History is
  compressed rather than capped (`agent.flash.max_turns`, 0 = unlimited).
- **Pro** (`--profile pro`, the default) — a LangGraph multi-agent graph, ~15–40 s per
  step. Planner → Operator → Validator → Summarizer, with a Checker for verification.

Dispatch happens in `third_party/mobile_use/sdk/agent.py`: `profile == "flash"` runs
`FlashRunner`; otherwise it compiles and streams `artemis/graph/graph.py:get_graph(ctx)`.

### The Pro graph

`artemis/graph/graph.py` builds the `StateGraph`. Topology:

```
START → planner ─────────────────────────→ CONVERGENCE
                                                 │  gate
   ┌─────────────────────────────────────────────┤
   │  continue                                   │
   ↓                                             │
perception → operator → execution_check ─────────┤
                     │                  ▲        │
       has decisions?│ no              │        │
              yes ───┴──→ validator → summarizer ─┘
                        │
                 exit_settlement → END
```

`execution_check` is conditional: with structured decisions it runs
`validator → summarizer`, otherwise it returns straight to the convergence node.
The convergence gate (`convergence_gate`) picks `continue` / `exit_settlement` / `end`.

- **planner** maintains a living Markdown task plan (notes file) with milestones and
  `verify` / `assert` check items. Plan milestone edits get an *advisory* review — the
  plan is never rolled back; the concern is fed back to the Operator.
- **operator** executes the plan and writes structured decisions.
- **validator** runs the Operator's actions against the device, with a pre-execution
  safety net (XML hierarchy first, pixel/OCR fallback). A blocked action opens an
  *execution incident* that stays in the Operator's context until a later action
  succeeds — recovery is the Operator's own decision, there is no separate repair agent.
- **execution_check** records the turn in the DataEngine, awaits the async planner
  validation, and spawns queued checkpoints.
- **summarizer** compresses step history.
- **exit_settlement** is a two-phase exit: settle every in-flight checkpoint, then run
  the final review against the *original goal*. Unmet `verify` criteria route back into
  the loop (bounded by `final_check_max_attempts`); `assert` failures never do.

`CONVERGENCE_NODE` is a routing fan-in: whichever branch finishes, the convergence gate
decides `continue` (→ perception) / `exit_settlement` / `end`.

### Graph state

`artemis/graph/state.py` defines `State` as a Pydantic model with `extra="forbid"` — an
undeclared write fails loudly rather than becoming a silent ghost key. Every field carries
an `Annotated` reducer (`take_last`, `sticky_or`). Undeclared *reads* are policed by the
node visibility manifest in `artemis/graph/visibility.py` (`strict_state(state, node)`).

### Agent roles

`artemis/agents/` holds one package per role: `planner`, `operator`, `validator`,
`summarizer`, `checker` (read-only verifier), `outputter` (report writer), `explorer`
(element grounding, tiers `flash`/`pro`/`ultra`), `object_detector` (bounding boxes),
`diagnoser`, `log_analyzer`, `history_analyzer`, `video_analyzer`, `image_processor`,
`flash`. The Explorer tier is a *user* setting (`agent.pro.explorer.mode` in
`config/artemis.jsonc`) — never chosen by the agent itself.

### Two SDKs and two MCP layers

These names collide; they are not interchangeable.

**SDKs**

- `artemis/sdk/` — the *agent* SDK. `Agent` drives a task; it wraps
  `third_party.mobile_use.sdk.agent.AgentBase` and returns a `RunOutcome`
  (`run_outcome.py`). Also `builders/` and `types/`.
- `artemis/interfaces/sdk/` — the *in-process client* SDK (`client.py`, `task.py`).
  `Task.profile` defaults to `pro`.
- `packages/artemis-client/` — the *remote* SDK (zero-dependency, HTTP transport) for
  driving a device host from another machine. `ArtemisClient(default_profile=...)`
  defaults to `flash`.

**MCP**

- `artemis/mcp/` — in-process MCP servers mounted *inside* the agent runtime:
  `adb_mcp` (`FastMCP("Android_ADB_Controller")`: tap / swipe / launch_app /
  screenshot / hierarchy) and `xml_mcp` (`FastMCP("Android_XML_Fuzzy_Search")`).
  This package also holds the **unified action layer** the Operator's actions resolve
  through — `action_specs.py`, `action_manifest.py`, `action_session.py`,
  `actuators/{adb,mock}.py` — not the standalone server.
- `mcp_server/` — the *standalone* MCP server an IDE connects to. `artemis mcp` mounts
  `mcp_server.base.mcp` together with `artemis.mcp.adb_server.mcp` and serves them
  over stdio. Its tools are `mobile_run_task`, `mobile_manage_task`,
  `mobile_get_device_state`, `mobile_inspect_trace`, `mobile_diagnose`.

### Layering

| Path | Role |
|---|---|
| `artemis/interfaces/` | Front ends: `cli/` (Typer), `sdk/` (in-process client). |
| `artemis/sdk/` | The public agent SDK: `Agent`, `builders/`, `types/`, `run_outcome.py`. See "Two SDKs" above. |
| `artemis/graph/`, `artemis/agents/` | Orchestration and agent roles. |
| `artemis/tools/` | Tool wrappers the agents call (`scratchpad`, `command_tool`, `explorer_tool`, `diagnostic_tool`, `video_tool`, `history/`, `mobile/`). Wrapped into LangChain tools by `artemis/tools/index.py`. |
| `artemis/mcp/` | In-process unified-action MCP: action specs/manifest, `action_session`, actuators (`AdbActuator` default). `artemis/mcp/action_names.py` is the single place the Operator-internal verb split (`tap` → `click`) is resolved. |
| `artemis/controllers/` | `UnifiedMobileController` (extends `third_party.mobile_use.controllers.unified_controller.UnifiedMobileControllerBase`) — the device-facing façade above the drivers. Built via `controller_factory.create_device_controller(ctx)`. |
| `artemis/clients/` | Accessibility-helper client + `screen_client_factory` — selects the UI-hierarchy backend (see Gotchas). |
| `artemis/drivers/` | Device abstraction. `base.py` is `BaseDeviceDriver`; `android/`, `cloud/`, `mock/` implement it. `factory.py` picks cloud → mock → Android. |
| `artemis/runtime/` | Process/device supervision: device pool, per-device execution lock, ADB endpoint, daemon client, server lifecycle. |
| `artemis/data_engine/` | Session/step persistence and trace events (SQLite + files). |
| `artemis/memory/` | Step memory, transcript ledger, chunking, context policy. |
| `artemis/llm/` | Multi-provider model routing (`router.py` — `ModelFactory`), structured output (`structured.py`, `parser.py`, `schemas.py`), reliability (`reliability.py`), Google provider (`google/`). |
| `artemis/telemetry/` | Tracer, replay, and storage backends for run telemetry. |
| `artemis/toolchain/` | `descriptors.py` / `resolver.py` — locates external toolchain binaries (adb, ffmpeg, …). |
| `artemis/platform/` | OS-specific behavior: `darwin.py`, `linux.py`, `windows.py`. |
| `artemis/services/` | `llm.py` — the runtime LLM service layer: `get_google_llm`, `RobustChatModelWrapper`, provider-retry telemetry, pause/resume. `token_meter.py` — usage accounting. |
| `artemis/utils/` | Cross-cutting helpers: coordinate math, image diff/hash, OCR fusion, `notes.py`, `plan_grammar.py`, `task_tree.py`. |
| `artemis/config/` | Settings, agent config models, cascading config engine. |
| `artemis/resources/` | Runtime assets bundled into the wheel: `config/artemis.jsonc` and the built `showcase_ui/` dist. |
| `artemis/context.py` | `ArtemisContext` — the per-run object shared by agents, tools, and drivers. |
| `apps/admin_console/` | FastAPI server: sessions, steps, traces, media, replay, task queue. |
| `apps/showcase_ui/` | Angular 22 web console. |
| `mcp_server/` | Standalone MCP server exposing `mobile_run_task`, `mobile_manage_task`, `mobile_get_device_state`, `mobile_inspect_trace`, `mobile_diagnose`. |
| `packages/artemis-client/` | Zero-dependency remote SDK (distribution `artemis-client`, import `artemis_client`). |
| `packages/artemis-accessibility-helper/` | The on-device Accessibility Helper Android app (APK + Gradle sources). |
| `third_party/mobile_use/` | Vendored upstream (`minitap-ai/mobile-use`), Apache 2.0. Own `LICENSE` + `METADATA`. |
| `playground/` | Docker/Nginx deployment scaffolding for the hosted console. |

### Configuration

`artemis/config/core/engine.py` implements a cascading merge, later tiers winning:

1. Global user config — `$CONFIG_DIR/artemis.jsonc`
2. Workspace config — `config/artemis.jsonc` (JSONC; comments stripped, `${VAR}` interpolation applied)
3. CLI overrides

Environment variables come from `.env` (workspace `.env` overrides the global one).
`.env.example` documents the useful ones; `artemis/config/settings.py` is the single
`Settings` entry point and owns credential lookup/validation.

**There are two `artemis.jsonc` files.** `config/artemis.jsonc` is the *workspace*
config the engine loads; `artemis/resources/config/artemis.jsonc` is the *bundled
default* shipped inside the wheel (`artemis.resources.get_bundled_config_path`).
They are kept byte-identical — if you edit one, edit the other, or CI's wheel
smoke-test and local runs will disagree. The engine also falls back to a root-level
`artemis.jsonc` if `config/artemis.jsonc` is absent.

### Third-party boundary and legacy imports

Code moved out of `artemis/` into `third_party/mobile_use/` is still importable under its
old path. `artemis/_legacy_imports.py` installs a `MetaPathFinder` that resolves the old
module names to the new ones (same module object, so `isinstance` and
`patch("old.path.x")` still work) and emits a `DeprecationWarning`. New code must import
from `third_party.mobile_use.*`; `tests/unit/test_third_party_boundary.py` enforces the
boundary.

## Conventions

- **Apache 2.0 headers.** Every source file starts with the Google LLC copyright +
  license header. Match it exactly when adding files.
- **Absolute imports only.** Ruff's `flake8-tidy-imports` is set to
  `ban-relative-imports = "all"`. Never write `from .x import y`.
- **Formatting.** Ruff, line length 100, double quotes, `target-version = "py312"`.
  `make format` before committing.
- **Quality ratchet.** `scripts/quality_ratchet.py` fails CI when the count of broad
  exception handlers or `# type: ignore` comments exceeds `.quality-baseline.json`. When
  you *remove* debt, lower the baseline in the same change — the ratchet only ever fails
  on increases.
- **Type checking is scoped.** `pyright-core.json` covers a curated list of core modules
  (graph state/visibility, runtime, MCP action types, data engine models, Explorer
  runner, the client package). Do not widen it casually; the rest of the tree is not
  currently pyright-clean.
- **Coverage floor** is 60% (`[tool.coverage.report] fail_under = 60`). CI's coverage
  step measures `artemis`, `mcp_server`, `apps/admin_console`, and `third_party`
  together.

### What CI actually enforces

`.github/workflows/ci.yml` runs on every push and PR, but the **pytest step is gated
behind `if: github.event_name == 'workflow_dispatch'`** — the hermetic suite only runs
on a manual dispatch, not on ordinary pushes. On push/PR, CI runs:

- `ruff format --check .` and `ruff check .`
- `scripts/quality_ratchet.py`
- `pyright --project pyright-core.json`
- `scripts/check_dependency_sources.py` — runs *before* `uv sync` and rejects any
  `uv.lock` / `package-lock.json` entry that is not the public PyPI or npm registry.
  Run it locally before adding a dependency.
- frontend tests + production build (Node 22)
- wheel build + clean-env smoke test of the installed `artemis` and `artemis-client`

The manual-dispatch pytest step adds `--cov=artemis --cov=mcp_server
--cov=apps/admin_console --cov=third_party --cov-fail-under=60` over
`tests/unit tests/tools packages/artemis-client/tests`.

`pyproject.toml` sets `pythonpath = [".", "apps", "apps/admin_console"]`, which is what
makes `apps.admin_console` importable as a package from the repo root.

## Gotchas

- **The UI-hierarchy backend is a three-way switch**, not a binary one. `ARTEMIS_HIERARCHY_BACKEND`
  (env or `.env`) selects `auto` (default — Accessibility Helper, with UIAutomator2 as a
  per-call fallback), `helper` (helper only; use it in CI to prove the helper is really
  serving the hierarchy), or `uiautomator` (the pre-helper path). Resolution lives in
  `artemis/clients/screen_client_factory.py`; every entrypoint that used to build a
  `UIAutomatorClient` directly now goes through `create_screen_client`, so the switch
  applies everywhere.
- **Runtime output locations live in `artemis/config/paths.py`**, not in one obvious
  place. In a *source checkout* the app dir is the repo root, so traces go to
  `<repo>/traces/`, the DataEngine SQLite DB to `<repo>/traces/data_engine.db`, and the
  IPC/server-info files to `<repo>/.artemis_ipc_port` / `<repo>/.artemis_server.json`.
  In an *installed wheel* (not a source checkout), the same state moves to the
  OS-standard user data dir. Overrides: `ARTEMIS_APP_DIR`, `ARTEMIS_TRACES_DIR`.
- `nodes.hopper` in `config/artemis.jsonc` refers to the **third-party** hopper agent
  (`third_party/mobile_use/agents/hopper/`), not an `artemis/agents/hopper` package —
  there is none. `artemis.agents.hopper` only resolves through the legacy import shim.
- `pytest` `addopts` already excludes `integration`, `e2e`, `cloud`, `manual`, and
  `android` markers, so `uv run pytest` collects only the hermetic suite. The
  `testpaths` are `tests/unit`, `tests/tools`, and `packages/artemis-client/tests` — a
  new test file outside those trees is silently not collected by default.
- `tests/conftest.py` attaches `integration` / `e2e` markers based on the *directory*
  name, so marker placement depends on where the file lives.
- Device-dependent code paths must stay collectable without a device. Use the
  `MockDeviceDriver` (`artemis/drivers/mock/mock_driver.py`) rather than skipping.
- Profile defaults differ by surface: the CLI `--profile` defaults to `pro` and
  `Task.profile` (`artemis/interfaces/sdk/task.py`) defaults to `pro`, but the remote
  `ArtemisClient(default_profile=...)` defaults to `flash`. `ARTEMIS_DEFAULT_PROFILE` is
  declared in `Settings` (code default `pro`) and shipped as `flash` in `.env.example`,
  but it is not read as a fallback on these paths — pass `--profile` explicitly.
- The Explorer / object detector need a Gemini **ER (Embodied Reasoning)** model for
  accurate coordinates; a standard multimodal model will not localize reliably. See the
  comment in `config/artemis.jsonc` under `nodes.object_detector`.
- `artemis/mcp/action_manifest.py` defines `REQUIRED_ACTIONS` / `OPTIONAL_ACTIONS`; a
  custom actuator installed via `ctx.actuator` must satisfy the required set or it
  raises `ActuatorContractError`.
- `mcp_server/rules.md` is the "mobile testing mindset" mounted into AI IDEs. It is a
  product artifact, not internal documentation — edit it only when the intended
  behavior changes.
