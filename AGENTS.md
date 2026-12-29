# Eagle

Herdr machine/Space overview: Vite/React + CF Worker/DO (`apps/web`), `@nocoo/eagle-agent` (`packages/agent`), SwiftUI app (`apps/macos`), isolated Bots (`apps/bots`, `apps/bots-macos`), and Superagent (`apps/superagent`, `apps/superagent-macos`).
Docs: [README](README.md) · [Deployment](docs/DEPLOYMENT.md) · [Agent](docs/AGENT.md) · [Realtime](docs/REALTIME.md) · [Cost Cut](docs/COST-CUT.md) · [Bots Plan](docs/bots/PLAN.md) · [Retrospective](Retrospective.md)

## Commands & Pitfalls

- Official Node 24+ (no Homebrew dylibs) required for gates/hooks: `device-runtime` bundles `process.execPath`. Root `S1`/`S2` run Bun 1.5.0 (`bun run typecheck`, `bun run lint`, `bun run format`, `bun run check`); `L1` unit tests stay on `c8 node --test`.
- Run `npm run dev` (`:7053`, `eagle.dev.hexly.ai`) for combined frontend + Worker via `cf dev`, or `npm run dev:api` (`:37053`) for standalone Worker API.
- Secrets in ignored `apps/web/.dev.vars` (`0600`: `AGENT_SIGNING_KEY` >=32 chars, `LOCAL_DEV="true"`); restart `cf dev` on edit.
- Isolated daemons (own locks): `npm --prefix apps/bots run check` (or `eval`), `npm --prefix apps/superagent run check`.
- `npm run test:devices` needs `apps/bots` install + agent build; live collection needs Herdr (doc checks skip Agent).
- Swift tests, `swift format`, 90% coverage (`Scripts/coverage.sh`) need Xcode (`DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer`).
- Design gate: `npm run check:design && npm run test:design`; `swift run SnapshotRenderer` writes PNGs to `.local/`.

## Invariants

- Work on `main` (integrator writes; Herdr reviewers read-only); TDD, 15-min checkpoints on long runs (see Deployment).
- Web UI: Vite, Bun 1.5 (`bunfig.toml`), TS 7, `@nocoo/basalt`; never add a second component or color system.
- Tokens stay in secure config only (never payloads, URLs, source, browser storage, screenshots, CLI args); auth fails closed.
- Preserve idempotency, order, session IDs, freshness, provenance; badges never certify completion; missing data stays unknown.
- Bump only shipped surface: root, `packages/agent` (`dist`+`bin`), or `apps/macos/Support/Version.json`.
- macOS builds are ad-hoc signed, un-notarized; follow [apps/macos/README.md](apps/macos/README.md), never `spctl --master-disable`.
- `apps/macos` builds with CLT (no `@State`/`@Observable`/`#Preview`/XCTest; use `ObservableObject` + `LocalState`); tests need Xcode.
- Enforce style via `npm run check:design` ([DESIGN.md](apps/macos/DESIGN.md)); end edits running `swift run "Eagle Dev"` in a right pane.
- Bots/Superagent stay decoupled and outside root workspaces/`bunfig.toml`; Swift deps flow one-way `macos` -> `bots-macos`.
- Update Bots docs with code; [PROTOCOL](docs/bots/PROTOCOL.md) v1 is additive, `fixtures/bots-protocol/` normative, new features flagged.
- Bots crossings log layer + `trace`; only innermost failure logs `error`, asserted by tests ([OBSERVABILITY](docs/bots/OBSERVABILITY.md)).
- Drive Bots evals via `eagle-dev` (`~/.config/eagle-dev/token`) after trigger/tool edits; keep permission tests in `apps/bots/test`.
- CD ([pipeline.yml](.github/workflows/pipeline.yml)) deploys Worker on `main` after `Z1` reusing `B1` `cf-output` (`cf deploy --prebuilt`) + `/api/live`. Both `eagle` and `eagle-devices` `/api/live` follow `system1-live` B4 (DO binding presence only, zero DO stub calls, `!env.<DO>` -> 503 `down` + `checks.bindings`, `application/json; charset=utf-8`, `no-store`, `nosniff`, `noindex`).

## Quality Exceptions

Follows `system1-quality` ([quality-slots.yml](.github/workflows/quality-slots.yml), `quality / Z1: Gate` required on `main`).

- `L2 Runtime`: `N/A` (Miniflare DO + Agent packing run in `L1`); `P1 Package` runs `cf deploy --prebuilt --dry-run`; `c8` >=80% on `packages/contracts/src/**`; Swift >=90%.
- `S1`/`S2` use `base-ci` `bun-check`/`bun-lint-fmt` (`bunfig.toml` omits Biome CSS/HTML/Tailwind lint rules, `performance/noDelete`, and `security/noSecrets` — secrets stay on `gitleaks`). `S1` keeps `setup-js` (`npm`, `install-deps: false`) because `bun.lock` still resolves `@cloudflare/config@1.0.0` (circular `defineWorker` bug fixed in `package-lock.json`'s `1.2.0`). `typescript` + `package-lock.json` remain because `packages/agent` builds with `tsc` (`prepack`, Node 24+ `engines`) and `assemble-device-runtime.ts` / macOS CI depend on `package-lock.json` + `npm`. `L1: Unit` stays on `c8 node --test` because Miniflare (`api`/`device-api`/`device-worker`) hits `ECONNRESET`/404, `agent-network` relies on Node `NODE_USE_ENV_PROXY=0`, `device-runtime-package` needs Node's `npm-cli.js`, and Bun LCOV lacks `BRF/BRH`.
- `L3 (macOS)` reuses `B1` `eagle-cli`; `L4` reuses `B1` `apps/web/.cloudflare/output`; `test:focus` is CI-only. Hooks (`.githooks/`) never bypassed.

## Skills

- `eagle-cli-eval` ([SKILL.md](.agents/skills/eagle-cli-eval/SKILL.md)): Bots CLI evals, three-round checks, dev App checks.
- `eagle-report` ([SKILL.md](skills/eagle-report/SKILL.md)): shipped onboarding skill; sync with `@nocoo/eagle-agent` / report API.

## Resources & Isolation

| Lane | Endpoint / State | Boundary |
| --- | --- | --- |
| Web dev | `eagle.dev.hexly.ai` -> `:7053` (or `:37053` API) | Daily state; never seed prod or copy secrets |
| Web test | Browser `:27053` (`apps/web/.cloudflare/output`); API `:17053` | Local Miniflare; own fixtures; pause clock |
| Prod | `eagle.hexly.ai` (UI), `eagle-ingest.hexly.ai` | Authorized ops only; read-only checks |

macOS locks (`~/Library/Application Support/ai.hexly.eagle`; `{BOTS,SUPERAGENT,EAGLE}_{ROOT,PORT}` win):
`Eagle` (`eagle`): `eagle-bots:43117`, `eagle-superagent:43128`, `ai.hexly.bots` · `Eagle Dev` (`eagle-dev`): `eagle-bots-dev:43119`, `eagle-superagent-dev:43127`, `<dev>/client` · Candidate: `<daily>-device-candidate:43118`, `:43128`.
