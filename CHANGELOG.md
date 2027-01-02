# Changelog

## v0.15.6 — 2027-01-02

- Upgrade `@nocoo/basalt` to `^3.10.5` (`3.10.5` in `package-lock.json` and `bun.lock`), add `viewport-fit=cover` and light/dark L0 `theme-color` (`#f2f2f2` / `#131313`), and align root `html`/`body`/`#root` sizing (`min-height: 100%`, `html` L0 background, `100dvh` on `.access-gate`).
- Align `AppShell`, `Sidebar` (`hidden md:flex`), persistent `SidebarDrawer`, `AppHeaderMenuButton` (`md:hidden`), direct-child `ContentIsland`, and `SheetBody` (current-tasks sheet) with Basalt 3.10.5 responsive mobile Safari defaults; harden responsive CSS grids (`minmax(0, 1fr)`, `min-width: 0`), apply `--basalt-safe-bottom` on sheet/workspace scrollers, and strip redundant `Button` `shrink-0`/`whitespace-nowrap` overrides in `Connect`.

## v0.15.5 — 2026-12-29

- Align `/api/live` on `eagle` and `eagle-devices` Workers with `system1-live` B4 (Durable Object binding presence check without invoking DO stubs, `503` `status: "down"` with `checks: { bindings }` and `console.error` on missing bindings, `application/json; charset=utf-8`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `X-Robots-Tag: noindex`).

## v0.15.4 — 2026-12-20

- Upgrade `@nocoo/basalt` to `^3.7.0`, remove the `[data-slot="sheet-close"]` CSS hide hack, add `count` to `SidebarPartition`, and migrate sidebar rows to structured `SidebarItem` with built-in status dots.
- Install Bun in the CI design unit job.

## v0.15.3 — 2026-12-19

- Migrate root linting, formatting, and typechecking from Biome to Bun 1.5.0 (`bunfig.toml`, `packageManager`, scripts, and hooks), removing `biome.json` and `@biomejs/biome`, and fix resulting lint and formatting issues across source and test files.
- Bump `nocoo/base-ci` pins in `.github/workflows/pipeline.yml` and `.github/workflows/quality-slots.yml` to `v2026.28` (`75d55d94`), switching `S1` to `bun-check` (keeping `setup-js` npm for `@cloudflare/config` 1.2.0) and `S2` to `bun-lint-fmt`.
- Run `gitleaks` on staged files and verify `bun.lock` parity in `.githooks/pre-commit`.

## v0.15.2 — 2026-12-18

- Bump `nocoo/base-ci` pin to `v2026.27` (`a8a3184`) and CI Node.js to `26.15.1` (CVE-2026-143945).

## v0.15.1 — 2026-11-18

- Upgrade the web dashboard to Basalt 3.5.1, use the package CSS contract, icons,
  Sidebar chrome, card shadows and chart palette, and remove the redundant direct
  UI dependencies while retaining Eagle's machine navigation, counters and live status.
- Add a documented dev-only picomatch OSV waiver through 2026-12-18 and update the
  isolated Superagent test-tool lock to fixed glob and minimatch versions.

- Reduce Durable Objects cost to the three kept capabilities: state reporting, a live
  connection and sending input. Removed the AI daily reports (cron, settings page,
  `daily_jobs`, `hourly_facts`), the resource-sample history stream, the
  semantic-manager residue, credential leak scanning with its AI-key lookup, the
  paused D1 snapshot history, and the paused machine-history API. One report upload
  now reads about three indexed rows instead of scanning 2,800, and
  `MachineDirectory` is no longer touched on the ingestion path. See
  [docs/COST-CUT.md](docs/COST-CUT.md).

- Finish the removal: drop the four AI dependencies and their lock entries, the D1
  migration files, the generated D1/AI bindings, the `history` assertions in
  `scripts/verify-connect.ts` and `scripts/verify-live.ts`, the leftover resource
  mocks in browser tests, the dead resource-history CSS, and the production
  `AI_ENCRYPTION_KEY` secret. `Env` now declares the deploy-time variables the
  generated types cannot see.

- Find `hc` where a person's shell finds it. A daemon the App spawns inherits launchd's PATH,
  which has no user bin, so every `hc_start` failed with `hc could not start: hc` on a machine
  where the Herdr page said it was installed. The client now looks in `~/.local/bin`, the
  inherited PATH, then the usual install roots — the order the page already uses — and
  `BOTS_HC_BIN` names one explicitly.

- Make `hc` the Bot's `bash` for a terminal. The four tools that start, write into or end one
(`hc_start`, `hc_send`, `hc_keys`, `hc_close`) are native device operations now: with the
App's device service injected they pass the same policy (`paused` refuses, `always-ask` raises
one approval), carry a durable operation id and return the device receipt, and a daemon
without a device socket still gets them unguarded. `hc_list`, `hc_wait` and `hc_read` stay
observation. The Herdr page's switch states the surface the daemon reports, so it no longer
claims less, or more, than the Bot really has.

## Agent v1.2.0 — 2026-11-14

- Report without the removed server features: no credential scan needs an AI key,
  and the agent no longer strips retired config keys — unknown keys in an existing
  secure config are ignored instead, so an older configuration still starts.
- Ping the realtime bridge every 60 seconds instead of every 10, and heartbeat the
  device relay on the same cadence; the server accepts the older cadence, so an
  unupgraded agent keeps working against the same Worker.
- Renew a device session over the socket that authenticated it instead of opening a
  new registration, and query an uncertain retry by its original operation ID rather
  than running it twice.
- Manage peer policies through the App's private device control, ask before a device
  nobody decided about acts, and preserve the operation journal across identity
  changes, relay changes and restarts.
- Assemble the device service bindings from explicit configuration; the App bundles
  this runtime.

## macOS v0.25.0 — 2026-11-09

- Let a Bot in the App start, write into and close its own terminals. `hc` is the Bot's `bash`
  for a terminal: `hc_start`, `hc_send`, `hc_keys` and `hc_close` are native device operations
  that pass this Mac's policy (`paused` refuses, `always-ask` raises one approval) and return
  the device receipt, while `hc_list`, `hc_wait` and `hc_read` stay observation. The Herdr
  page's switch reports exactly that surface, so the App can finally run the workflow the page
  teaches: hand a requirement to `steering`, wait, read, close.

## macOS v0.24.1 — 2026-11-09

- Fix the upgrade 0.24.0 broke. A Bot's own tool-group selection lives in the catalog, and
  the reader refused the `herdr` name that 0.24.0 removed: the daemon exited on start with
  `core.catalog.load.fail`, so an existing installation came up with no Bot service at all.
  A stored selection is now read through today's names — an unknown group is dropped and
  `herdr` reads as `hc` — and the next write records the migrated list. A save that names an
  unknown group is still refused; only data an older daemon wrote is translated.

## macOS v0.24.0 — 2026-11-09

- Give the Bot a terminal collaborator that is not yours. A new **Herdr** settings page holds
  two cards: `hc · herdr-core`, the CLI the Bot drives in terminals it owns, and `herdr`, the
  terminal you use, which stays read-only for the App. Seven tools replace the old eight:
  `hc_start` (a role, a task), `hc_list`, `hc_send`, `hc_wait`, `hc_read`, `hc_keys`,
  `hc_close`. Ownership is a `bots=<bot id>` label plus a `bots-<prefix>-` name prefix,
  checked on every addressed call, so your sessions and another Bot's are never listed, read,
  typed into or closed; the space object, its state file and the adoption rules are gone.
- Three roles, three models, saved as one block. The page stores `steering` / `coding` /
  `reviewing` (`group/steering` · high, `group/coding` · high, `group/reviewing` · xhigh by
  default) and `hc_start` reads it on every call, so a save lands on the next tool call
  without reopening a conversation; the model never supplies the child's argv.
- `hc` takes the slot the removed `herdr` group held in the default tool groups, in the
  daemon and in the App. An older settings file gains the group on its next read (file
  version 4) and a stored `herdr` name is filtered out as unknown, so an upgrade keeps the
  collaborator instead of silently losing it.
- The page reports and installs both tools: each shows its version or 未安装 with one install
  button, and the `hc` switch stays disabled until `hc` exists.
- Prove the wires that shipped unproven: the Bots client suite is now a CI and pre-push gate,
  the `hc` settings block has decode, fallback and save assertions, and the two-send race test
  waits long enough not to report a missing steer on a loaded machine.

## macOS v0.23.1 — 2026-11-08

- Reach the last three surfaces that only had a wire contract from the shipped CLI:
  `chat send --file` declares a file, uploads its raw bytes and sends the complete id with
  the message; `skills list` and `skills set --stdin` read and install the selection a Bot is
  told about, while the App keeps owning the folders and the scan; `peers list|show` reads
  what two Bots said to each other and starts nothing. `--skill` documents all three.
- Make the Super Bot's root lock exact. The owner now names its own ephemeral loopback port
  in `<root>/lock.json`, so two different roots can never collide and refuse each other, and
  a lock left by a crash is replaced. A lock file another account can read is refused.
- Give the CLI settings copy button's feedback one home: its duration is a motion token, and
  the control takes it as a parameter, so its timing is stated once instead of twice.

## macOS v0.23.0 — 2026-11-08

- Give the shipped CLI a trigger surface: `triggers list`, `triggers enable|disable` and
  `triggers fire` for a webhook delivery. Creation stays the Bot's own decision — its
  `trigger_create` tool — and a hand-fired delivery presents the trigger's own token, never
  the CLI credential. This is the same switch the inspector offers, reachable from a
  terminal and from an agent.
- State plainly what the Super Bot can see. Its instructions no longer claim there is no
  observation at all: they say the model itself cannot read worker state and works from what
  the person relays, which is what the App's read-only observation section beside the
  conversation does not change.
- Accept the same surfaces through one command line: the App's acceptance suite now drives
  the Super Bot, the coding tool group and a webhook trigger through `eagle-dev` against a
  real service, instead of proving them over the wire.

## macOS v0.22.2 — 2026-11-08

- Keep the Super Bot's 模型 tab to the two rows a Bot has. 0.22.1 added a 密钥 row (inherit or
  clear); it is gone, so the inspector again carries no control a Bot's inspector lacks.
  Inheritance happens on first use and from the unconfigured notice's action, and the Bot's
  own 模型 settings remain the one place a credential is entered or replaced.

## macOS v0.22.1 — 2026-11-08

- Let the Super Bot continue the Bot's model account instead of asking for it twice. First use
  copies the Bot gateway's address, model and level **and its key** — the key is read once
  from the daemon's private gateway file, because the API reports only that a key exists — so
  the first conversation answers without a second paste. Nothing chosen on the Super Bot's own
  side is overwritten, and the 模型 tab gained a 密钥 row that takes the Bot's key again or
  clears it.
- Run that adoption when the Super Bot's socket is usable and again when the Bot service
  becomes ready, so a launch, a re-selection and a daemon that starts late all end configured;
  0.22.0 adopted only if the Bot service happened to answer first, which is why an installed
  App kept saying it had no model.
- Point the unconfigured notice at the inspector's 模型 tab, since the Settings page it named
  was removed when the Super Bot gained a Bot's inspector.

## macOS v0.22.0 — 2026-11-08

- Add the Super Bot: an independent service the App starts and stops on its own, with its own
  process, root, identity, credential, model configuration and durable conversation, so a
  worker catalog that is missing, full or failing cannot take the main conversation away.
  It sits in a permanent system row above the sidebar groups and cannot be renamed, moved,
  hidden, pinned or deleted. Its model and thinking level are the inspector's 模型 tab,
  filled from a first-use copy of the Bot settings and then its own; no worker daemon is
  needed to read or change them.
- Give the Super Bot the ordinary Bot's shell instead of a reduced variant: the same
  conversation component, the same composer controls, the same three columns and the same
  inspector structure (详情 with sections and placeholders, 模型 with the same ids and level
  names) so the two surfaces are one product. Observation is one read-only 观测 section that
  runs no command; re-selecting the row no longer rebuilds the socket.
- Ship the Super Bot inside the App. The bundle carries the service with its own locked
  dependencies beside the bundled Node and Bots, and an installed copy starts it from
  `Contents/Resources/DeviceRuntime/superagent` instead of looking for a source checkout.
  The runtime assembly verifies a third lock and accepts the strongest digest a lock carries,
  because one transitive package is published with a legacy SHA-1 only.
- Add passive worker observation, read-only by construction. A dedicated 0600 observation
  credential guards `snapshot`, `history` and `changes` on the daemon's own routes; a read
  opens the committed store read-only and never creates, migrates, recovers or opens a
  harness, reports coverage separately for scopes, page and content, and refuses a stale or
  foreign cursor instead of guessing. The Super Bot consumes it over its own authenticated
  socket with a baseline committed per result, and `eagle-dev superagent observe
  status|snapshot|history|changes` pages the same data from a terminal.
- Attach files to a Bot message: a file is staged, its manifest uploaded and admitted before
  the message is admitted, a restart recovers what was uploaded, a declared file that would
  leave the Bot's room is refused before anything is written, per-Bot storage is bounded with
  crash cleanup, and a stalled download can no longer hold the Bot's lease.
- Survive refusals and interruptions without losing what a person typed: an oversized draft,
  a rejected send, a socket read failure, a repeated resync and a queued retry each keep the
  exact text, the queue mode and the pending recovery with the Bot that owns them.
- Restrict child agents to the core and coding groups, withhold `ask_user` and `note_set`
  from them, and make the whitelist a property of the conversation rather than of spawn
  time, so a child created earlier is narrowed while it runs and no longer inherits the
  parent's secret environment.
- Move the person-facing tools into a mandatory Core 交互工具 group and let a sidebar status
  be any ten-character sentence instead of a hard cap.
- Fix a flash of the product mark in the sidebar footer on every conversation switch: the
  1.9 MB icon was decoded into a new `NSImage` on each render, so the layer's contents were
  replaced; it is now decoded once per process, and selecting a conversation no longer joins
  the whole panel to one animation transaction.
- Give every moment one wording and keep the exact instant on hover, in the inspector, the
  peer timeline, the secret rows and the CLI client list.
- Run one instance per build, and separate the two builds' services: the packaged App keeps
  `~/.local/share/eagle-bots` on 43117, `~/Library/Application Support/ai.hexly.bots` and
  `eagle`; a source run owns `~/.local/share/eagle-bots-dev` on 43119, its own client state,
  config home, secrets key, Super Bot outbox and observation target, and `eagle-dev`. A
  second copy of either build asks the running App to come forward and exits instead of
  starting a second daemon.

## v0.15.0 — 2026-11-08

- Add the SG-002 passive worker observation boundary, in source. A dedicated observation
  credential (`<daemon root>/observation/token`, 0600, non-rankable `observe` actor, refused
  on every other route and never replaced by the worker bearer) guards three read
  operations: `snapshot`, `history` and `changes`. Reads open the Bot's committed SQLite
  read-only after an existence and schema-version check, never create, migrate or recover a
  store and never open a Harness; committed bytes stay identical.
- Report complete retained history honestly. Every conversation scope is enumerated with its
  owner (root plus forked child scopes, paged at 500 with `scopeAfter`), compaction is a
  reported boundary rather than a deletion, paging continues by entry id with a pinned
  boundary, a replaced store or a regressed generation is a typed reset, and coverage is
  split into `scopes`/`page`/`content` so a cut page or an unmappable kind can never read as
  "that is all there is".
- Consume it from the Super Bot. `observe-snapshot`, `observe-history` and `observe-changes`
  ride the existing authenticated socket, keep their own baseline committed with each
  consumed result, drop it on `cursor_reset`, and report `refused`/`unreachable`/`reset`/
  `unconfigured` as values instead of socket errors. `eagle-dev superagent observe
  status|snapshot|history|changes` pages the same data from a terminal.
- Show one read-only strip above the Super Bot conversation: coverage or the honest reason
  it is unknown, plus a refresh control that only re-reads. The port has no send, steer,
  abort or configure method by construction.

## macOS v0.21.0 — 2026-11-07

- Add a 技能 settings page: the always-scanned `~/.agents/skills` root plus folders added
  with the native picker, and the skills found there with name, description and version.
  A keyword field and an 全部/已勾选/未勾选 filter read honest counts, the scan runs off the
  main actor, and the ticks and custom roots live in this App's defaults.
- Make the ticks reach every Bot on this machine. A tick, an added or removed root or a
  finished scan pushes the whole selection through the existing token client one push at a
  time; a refusal keeps the tick and shows the daemon's own message. A Bot reads a selected
  `SKILL.md` with `skill_read` and never accepts a path from the model: the manifest is
  opened without following a final symlink, checked with `fstat`, and cut in bounded chunks
  on a UTF-8 boundary, so an unselected, missing, swapped or escaping file is refused.
- Give every Bot its own model and thinking level. The pair is one catalog write and one
  runtime commit, the stored pair is configured on every open, and a change reaches the
  next prepared request without interrupting the running one. The gateway publishes ids
  only, so the inspector offers the same seven level names the daemon requests; the daemon
  sends the level the person chose and the gateway decides what it takes, and a refusal is
  the run's `model_error`, never a silent fallback. The gateway provider is fixed at boot,
  discovery keeps what the daemon knew on failure, and settings name 默认模型 and
  默认思考等级 for new Bots. The choices are labelled in Chinese.
- Enlarge the inline menu to fill its 28 pt row and keep the chevron inside the filled band.
- Draw every dialog on one modal surface: create, edit face, peer transcript, tool run and
  settings share one dimmed, blurred backdrop and one card, the workspace behind stops
  taking hits, Escape/close/scrim dismiss it, and a second dialog is refused so nothing
  stacks. A late peer read or a background create that moves the selection no longer
  reopens a stale dialog.
- Compact the create dialog to an identity card plus the shared 5/5/8 picker, and give each
  presentation one canonical colour chosen at random from the eight selectable faces so the
  preview and the daemon agree. Animation honours Reduce Motion.
- Restore the native SwiftUI message rendering: an ordinary row is one `Text` that turns
  on selection only while it is hovered, so it pays for the selection machinery only under
  the pointer. A new group's name enters edit mode, and the participant row's border follows
  the capsule shape.
- Bound the remote-device prompts: the local instruction names only the local protection
  failure, and the device tools describe themselves as other-computer controls without the
  old comparison and blanket prohibitions.
- Keep website/Worker, npm Agent and App releases independent. This App bundles the current
  Agent 1.2.0 and Bots 0.1.0 runtimes; no npm onboarding pin changes are part of this
  release.

## macOS v0.20.0 — 2026-11-06

- Report a Settings action through one window-level toast that animates in and retires
  after three seconds, so saving never changes the page height. A page keeps saying
  what it knows until its own state changes: empty lists, a refused read, a provider
  probe and the device service error stay inline.
- Drop the save button from 工具. Each switch writes itself through one queued request
  and reports that switch ("已开启 搜索"), so a flip never lands an older set behind a
  newer one, and a switch keeps the standing instruction the 提示词 page owns instead
  of committing its draft.
- Draw each bot's own face from the catalog in 用量 and fold the spend of deleted bots
  into one 其他 row. A failed catalog read proves nothing and lists the report as it came.
- Open Settings directly from the footer's product mark and gear. The account menu is no
  longer presented by the shell; it stays an EagleDesign component the Gallery draws.
- Development tooling only: a source run is now the `Eagle Dev` product, so the Dock
  labels it Eagle Dev and its icon carries a red DEV ribbon. The released App is unchanged.
- Keep website/Worker and npm Agent releases independent. This App includes the
  current bundled runtime; no npm onboarding pin changes are part of this release.

## macOS v0.19.0 — 2026-11-05

- Consolidate native colors, typography, spacing and controls in EagleDesign, with
  syntax-based ownership checks and staged-snapshot commit enforcement.
- Introduce one contrast-tested eight-hue light/dark palette. New Bots get a stable
  ID-based default color at creation; the picker offers eight manual overrides,
  while existing stored choices remain intact and render through the new palette.
- Refine the three-column workspace: 320/300 pt side defaults, a protected reading
  area, bounded message/copy gutters, compact inspector and neutral Peer prose
  with paired identity labels. Settings now fit a clamped 960 × 688 pt envelope
  instead of overflowing supported short windows.
- Use shared native switches, checkboxes, menu shells, fields and actions while
  preserving asynchronous bindings, disabled conditions and accessibility labels.
- Make local device operation independent of relay configuration; bind new remote
  requests and recovery to their original relay without retargeting uncertain work.
- Renew device session references on existing sockets with an upgraded device relay,
  refresh child-turn remote tools from local configuration, and allow long
  remote-command deadlines.
- Upgrade the relay before the App: the bundled Agent requires `ready.expiresAt`, and
  the local device port is v2. Older uncertain operations or pending pairings without
  a recorded relay origin remain explicitly unavailable, not migrated or resubmitted.
- Avoid redundant per-character reconstruction after terminal redaction when no
  additional wrapped masking is needed; retain all matching and marker normalization.
- Keep website/Worker and npm Agent releases independent. This App includes the
  current bundled runtime; no npm onboarding pin changes are part of this release.

## macOS v0.18.0 — 2026-11-04

- Add a decision tool group and configurable providers for structured judgments.
- Give Bots bounded post-answer reflection that can update their sidebar status without
  replacing the original answer; account for reflection usage separately.
- Extend the CLI and acceptance suite for decision tools, memory and secret cards, with
  isolated fixtures and safeguards against exposing secrets in output and history.
- **Secrets, the one way a password reaches a Bot.** A Bot that needs a password now asks for it
  on a card with a single password field instead of asking a person to paste it into the chat.
  The value is stored once, outside the transcript, in an AES-256-GCM container at
  `~/.config/eagle-bots/secrets.v1.enc` whose key lives in a separate file under
  `~/Library/Application Support/ai.hexly.bots`. The person decides on the card whether the
  record is this Bot's alone or shared with every Bot, and how long it lives (5 minutes to 24
  hours, or permanent); the Bot's call proposes both and the person has the last word. The value
  never enters the conversation: `secret_read` answers what the record is and which environment
  variable it reaches a command by, and the Bash tool gets `EAGLE_SECRET_<NAME>` so a password
  stays out of the transcript, the snapshots and every client. A `secrets.audit.jsonl` ledger
  beside the ciphertext records every read, write and expiry without ever holding a value.
  Settings → `密码` lists the records, reveals a value on a click, copies it and deletes it;
  a store that cannot be read says so instead of showing an empty list. The group is on by
  default, because a Bot without it asks for the password in the conversation.

## macOS v0.17.0 — 2026-11-03

- Add an optional, default-on memory group: Bots can list, search, read, write and delete
  shared or Bot-specific records in person-editable Markdown. The settings page exposes
  the group, and existing configurations gain it once without overriding later choices.
- Show local Herdr workspaces and members beneath the current Mac in the computer
  inspector, with independently expandable teams, lifecycle observations and recorded
  Codex model details. Failed reads keep the last observation marked stale.
- Bots can ask instead of guessing: the core tool `ask_user` puts one to five single- or
  multiple-choice questions in front of the person and returns at once. The conversation
  draws them as a card — every option is a whole-row target, the chosen rows carry a filled
  check, submit stays disabled until every question has a choice, and 忽略 skips the whole
  card; the card becomes read-only once the hidden answer arrives. The conversation
  renders the card from the tool call itself; the choices come back as one hidden user
  message the daemon composes from the card, so nothing waits on a human and a skipped card
  tells the bot to continue without an answer.

- Settings → `提示词` is its own tab: the two core prompts (the standing instruction and the
  read-only machine AGENTS.md) leave the 工具 page, which now holds only the tool switches.
  Each page saves its own section and says so.
- The 工具 page opens every group: one chevron shows the tools that group gives a bot, with
  the daemon's own description of each. Group lines now say what a group is for instead of
  naming its tools, so an added tool does not stale the copy. The catalogue is read-only —
  the group switch is still the only thing that changes what a bot can do.
- The settings rail keeps the main window's surface: grey field, white card for the open tab.
- Every settings page follows the 服务 section shape: a card header names the section and
  carries its control, rows sit on one 16 pt rhythm with hairline dividers, and the result
  of an action closes the card that produced it. The 用量与账单 tab is now 用量.

## macOS v0.16.1 — 2026-11-02

- Enforce CLI response deadlines, keep quiet sockets alive, resolve the bundled version
  through PATH, and preserve failed-submission details in JSON.
- Close the log sink permanently and protect in-flight opens, requests, commands and
  queued settled-note writes during daemon shutdown. Detached origin and trigger writes
  still lack a shutdown barrier.

## macOS v0.16.0 — 2026-11-01

- Ship the `eagle` command line client: Settings → CLI installs it into `~/.local/bin`,
  issues a named credential with scopes, and prints the agent-facing skill document; a
  source run installs the copy it just built and calls itself `eagle-dev`, so a
  development build and the installed App never share a link, a config file or a
  credential.
- A development daemon can accept a credential an agent mints itself at
  `~/.config/eagle-dev/token` (mode 0600, 32+ characters). The App arms it only from a
  source run; a packaged build never sets the variable, so a release cannot gain the
  behaviour. The bearer joins the log's redaction set and is refused when the file is a
  FIFO, unsafe or unreadable.
- Show a bot's own one-line note in its sidebar row, refreshed by every settled run and
  carried through the catalog, the CLI and the protocol.
- Fix three CLI reads against a real daemon: `usage` kept the `?days=` in the path,
  `chat watch` read the conversation from the wrong level and stayed silent, and
  `chat history` used the truncation marker as its cursor, so the first page was always
  empty.
- Fix `POST /v1/bots` dropping the `groupId` the CLI sends, so `bots create --group`
  silently created an unfiled bot; a refused creation now leaves no bot behind.
- Name a source run "Eagle Dev" in the menu bar, the About panel, the window title and
  the About card, and keep it after SwiftUI installs its own menu.
- Acceptance drives the Bots surface through the CLI: five `cli-*` cases in `tests/eval`
  boot a real daemon with a scripted model and run real commands, including an answer
  aborted while it is in flight.

- Adopt an npm workspace layout: `apps/web` (dashboard, Worker, D1 migrations),
  `apps/macos` (client placeholder), `packages/contracts` (shared schemas) and
  `packages/agent` (published Agent). The root manifest stays the version and
  workspace authority; the Agent tarball layout and `bin` path are unchanged.
- Contracts no longer import the website manifest; onboarding receives the
  published Agent version as an argument.
- CI cancels superseded runs on the same ref and documents that the workspace
  install covers every package.

## v0.14.1 — 2026-10-24

- Dependency maintenance: lucide-react 1.61.0, the AI SDK trio (`ai` 7.0.152,
  `@ai-sdk/openai` 4.0.101, `@ai-sdk/anthropic` 4.0.87, all pinned to provider
  4.0.33), vite 8.3.5, wrangler 4.152.0 and @biomejs/biome 2.6.2.
- Adopt biome 2.6.2 without reformatting the hand-authored docs: Markdown is
  excluded from the formatted set, `noInvalidGridAreas` is off because it
  reports valid multi-row `grid-template-areas`, and the new template-literal
  and `textContent` findings are fixed in code.
- No runtime behaviour, schema, API or Agent change; the published onboarding
  pin stays at Agent 1.0.0.

## v0.14.0 — 2026-10-24

- Remove the optional semantic layer end to end: the Manager, the summary
  protocol, UTC semantic hour buckets, the D1 `pane_summaries` archive and the
  Pane summary panel. Pane cards and task headers now show the collected task
  title, and evidence, state assessment and freshness drop no capability.
- Drop `/api/v1/summaries`, `/api/v1/agent-state`, `/api/v1/semantic-hours` and
  `/api/v1/summary-history`; initialization drops the retired Durable Object
  tables. `migrations/0005_drop_pane_summaries.sql` removes the D1 archive.
- Keep AI daily reports deterministic-input only. Bump the prompt template to
  `eagle-daily-zh-v2` and drop semantic counters from coverage and payloads;
  existing archived reports stay readable.
- Pair the website with independently published Agent 1.0.0, which removes
  `manager-once`, `manager-watch`, `manager.command` and the legacy
  `evidenceFile` input.

## Agent v1.0.0 — 2026-10-24

- Remove the semantic Manager, its configuration and the legacy evidence file
  input. `watch`, `realtime-watch`, `once`, `heartbeat`, `collect` and `upload`
  are unchanged; a stored `manager` block or `evidenceFile` path is ignored.
- Preserve report schema v1, spool recovery, redaction and realtime behaviour.

## v0.13.0 — 2026-10-22

- Add machine groups with Connect management and sidebar sections. Unassigned
  machines use the default group 「机器」; empty groups stay hidden.
- Allow deleting disabled machine credentials from Connect; active tokens must
  still be revoked first.

## v0.12.0 — 2026-10-21

- Align sidebar partitions, navigation insets and application typography with
  Basalt 3.2.0. Use the shared 12/14/18/24px type scale and keep mobile controls
  readable without hiding navigation or input actions.
- Give the machine resource column and Space inspector the same responsive
  desktop width. Keep search in the Space heading, preserve the compact first-card
  position, and prevent the closed inspector from panning the terminal viewport.
- Retain terminal frames, reading positions, unread output and uncertain input
  receipts across views within an open workspace. Clear protected state on
  authorization loss; never reacquire control or replay inputs automatically.
- Add safely clickable visible HTTP(S) terminal links with preserved styling
  and native text selection. Freeze selected output while receiving newer frames;
  keep primary mobile keys visible with 44px targets.
- Include the dependency upgrades prepared in 0.10.3 and 0.11.0, including
  React, AI SDKs, jose, icons, Wrangler, Playwright and Node types.
- Pair the website/Worker with independently published Agent 0.9.0 for repaired
  redaction and native history keys. Pin onboarding and installation guides to
  the verified npm artifact; preserve existing machine and Manager identities.

## Agent v0.9.0 — 2026-10-21

- Prevent status labels from hiding independent wrapped secret assignments in
  realtime plain text or styled runs, while preserving ordinary status output.
- Remove repeated scanning of horizontal whitespace, assignment names and
  footerless base64 line runs before terminal screen truncation.
- Protect quoted wrapped values and preserve Bearer prefix spelling and
  whitespace so styled reconstruction does not repeatedly search for changed
  source text.
- Add native up/down history keys for supported Kitty modes, including
  report-all-keys encoding, and explicit Ctrl+P/N. Unsupported cursor modes
  reject before writing; history actions never submit the command draft.
- Include the independent Agent dependency updates since 0.8.1. Preserve
  read-only hardware collection, secure configuration and Manager state.
- Publish independently from website/Worker 0.12.0; onboarding advances only
  after the exact package has passed registry integrity and installation checks.

## v0.11.0 — 2026-10-21

- Upgrade Basalt to 3.2.0 and adopt its native control sizing, surfaces and
  workspace selection. Remove conflicting Eagle overrides instead of adding
  a compatibility layer; retain mobile target sizes with short text actions.
- Upgrade Node types to 26.6.5 with a caret range and fix strict summary-verifier
  inference using the existing domain type, without changing runtime behavior.
- Preserve original browser thresholds and strengthen selection and tooltip
  dismissal checks. Record the complete removed-override list and local visual
  evidence in [the migration notes](docs/DEPENDENCY-MIGRATION-0.11.0.md).
- Keep the terminal workspace stationary when its closed inspector extends
  beyond the viewport; clip the non-scrolling layout boundary and verify that
  attempted horizontal scrolling cannot hide the primary terminal keys.
- Prepare a website/Worker-only minor release. Agent source stays at unpublished
  0.8.3 and onboarding stays at published 0.8.1; no tag, publication or deployment
  is included.

## v0.10.3 — 2026-10-21

- Update jose to 6.2.13, OpenAI SDK to 4.0.98, Anthropic SDK to 4.0.84 and AI SDK to 7.0.147, including their required shared provider dependencies.
- Update React and React DOM together to 19.3.1, lucide-react to 1.60.0, Wrangler to 4.151.3 and Playwright to 1.64.1; preserve existing exact/caret specifiers and official npm lockfile URLs.
- Prepare a website/Worker-only dependency patch. Agent source remains the unpublished 0.8.3 candidate and onboarding remains pinned to published Agent 0.8.1; no publication or deployment is included.

## v0.10.1 — 2026-10-03

- Organize machine resources into six compact Basalt cards for CPU, GPU, memory, disk, network and fans, with equal-width meters, per-card help and responsive layouts.
- Publish Agent v0.8.1 with optional unprivileged macmon CPU/GPU temperatures, GPU activity, fan RPM and memory/swap observations, plus bounded physical-interface traffic rates.
- Preserve missing/stale evidence, network/VPN status, watched ports, uptime and existing 6h/12h/24h history. No fan control, health scoring or retention-policy change is introduced.
- Integrate upstream AI SDK, icons, WebSocket, Vite, Wrangler and Biome dependency updates; keep strict warning rejection and CSS cascade ordering.
- Keep independently verified npm onboarding and install the released Agent on the authorized local machine without changing its configuration.

## v0.10.0 — 2026-10-03

- Switch the local frontend between Local and Prod with authenticated HTTP and realtime proxying, per-tab selection and environment-isolated drafts.
- Default resource history to six hours with 6h/12h/24h selection, fixed rolling axes and equal-width CPU, memory and disk usage meters alongside numeric readings.
- Preserve sections 01/02, number runtime pulse 03, widen the resource/pulse column on large displays and move static card explanations into accessible info controls.
- Bound resource-history requests, retain isolated samples and preserve unknown sampling cadence without fabricating gaps or readings.
- Publish independent Agent v0.8.0 with OS network/VPN evidence, unavailable-aware CPU temperature, 30-second fast samples and configurable slow observations; update onboarding to the verified npm artifact.
- Include Basalt 2.2.0 and the upstream undici 7.29.1 security override. Storage-retention recommendations remain unimplemented; existing policies are unchanged.

## v0.9.0 — 2026-10-02

- Extend the existing Agent/report/DO flow with bounded OS network/VPN evidence, unavailable-aware CPU temperature, 30-second fast samples and configurable 300-second slow observations.
- Retain 24 hours / 2880 resource samples without duplicating full reports or re-enabling D1 snapshot history; preserve late-arrival ordering, idempotency and old v1 reports.
- Keep machine Space topology and add environment cards with CPU/memory percent charts, independent dashed load axes and explicit gaps/offline states.
- Publish the website/Worker independently; Connect explicitly pins published Agent 0.7.1 from website metadata. Agent source 0.8.0 remains unpublished, and installed Agents are not upgraded or restarted.
- Existing Agent telemetry can populate CPU/memory/load history after this Worker deployment; new network/VPN/temperature observations require the future Agent release. No historical data is fabricated or backfilled.

## v0.8.0 — 2026-09-27

- Replace hourly AI reports and five-minute polling with one daily Cron at 23:59 Beijing time, generating one report per machine with 24 hourly entries.
- Enforce a fixed Chinese JSON format: overview up to 160 characters, each hour up to 80, and at most three next steps of 60 characters each; validate sources and retry at most once.
- Freeze each run at one receipt boundary, distinguish quiet hours from missing collection, and give the bounded retry precise validation feedback.
- Bound model input with disclosed hourly samples, retain raw collection and semantic history, and preserve cached reports across archive failures.
- Browse daily reports by Beijing date with compact mobile rows, clear coverage and manual retry; preserve existing AI connection settings and encrypted credentials.
- Delete the retired hourly archive and generation state. Keep the published Agent and onboarding at v0.7.1.

## v0.7.5 — 2026-09-27

- Keep mobile machine, overview, Connect, history and settings page titles and accessible icon actions in one compact row.
- Hide redundant mobile descriptions, synchronization metadata and the framework breadcrumb while preserving machine freshness and connection errors.
- Arrange Connect steps horizontally, reduce section gaps and keep long machine names within narrow screens.
- Keep the published Agent and onboarding at v0.7.1; this website-only release does not publish an npm package.

## v0.7.4 — 2026-09-27

- Save unsent commands per terminal in localStorage and restore drafts after refresh, navigation or disconnect; keep recognizable credentials out of the cache.
- Preserve the last terminal screen with a retry indicator and allow uninterrupted draft editing while offline or awaiting a receipt; sending still requires a fresh connection and controller lease.
- Replace the mobile workspace search picker with a touch-friendly select.
- Keep machine Spaces in Herdr order, show compact three-line mobile entries with whole-card navigation, and fill the available width with resource and activity cards.
- Keep the published Agent and onboarding at v0.7.1; this website-only release does not publish an npm package.

## v0.7.3 — 2026-09-26

- Size realtime tab, pane and palette menus to their content while keeping long names within narrow mobile viewports.
- Serve browser tests from an isolated production build without the development API proxy, and control time explicitly in output-status and stale-summary checks.
- Keep the published Agent and onboarding at v0.7.1; this website-only release does not publish an npm package.

## v0.7.2 — 2026-09-23

- Place Space navigation in a searchable vertical rail, with a compact mobile picker and preserved keyboard/focus behavior.
- Consolidate workspace headers, connection status and terminal controls; group take/release input beside the bottom composer and send action.
- Animate the collapsible information panel, show capture age counting upward, and retain exact timestamps and snapshot details in tooltips.
- Strengthen selected-pane borders and improve mobile terminal space while preserving submission feedback and errors.
- Allow independent website releases. The published Agent and onboarding remain at v0.7.1; no npm package is published for this release.

## v0.7.1 — 2026-09-22

- Refresh current-task snapshots on entry and align task details for compact reading.
- Use machine-first navigation, fold workspace tabs, and place responsive machine snapshots below tasks.
- Return to realtime when selecting the same pane from Current Tasks or History.
- Preserve the main terminal layout during isolated realtime verification.
- Keep the website, standalone Agent and installation guides synchronized at v0.7.1.

## v0.7.0 — 2026-09-22

- Preserve safe terminal colors and emphasis through redaction, negotiate bounded styled frames, and offer persistent terminal palettes.
- Follow live output at the bottom, pause while inspecting earlier output, and compact recognized idle Codex chrome without changing source frames or input routing.
- Open Spaces in realtime mode and request input control once by default. Keep server-granted exclusive control, explicit release, target replacement and reconnect protections.
- Distinguish same-origin credential rotation from cross-origin onboarding migration. Isolate config, spool, cache and Manager state, and restart only already-enabled services.
- Keep the website, standalone Agent and installation guides synchronized at v0.7.0.

## v0.6.0 — 2026-09-22

- Bound Manager summaries to 600 narrative characters, three outcomes and explicit per-field budgets; retain source evidence and verification qualifiers.
- Generate concise v5 hourly reports with per-section limits and one validated compression attempt for oversized output. Preserve raw records for detailed inspection.
- Allow authenticated cancellation of unfinished hourly jobs without deleting source data or archived reports. Cancellation survives late input and restarts and is visible in history.
- Preserve completed archives when only the report template changes.


## v0.5.1 — 2026-09-21

- Fix missing hourly reports caused by repetitive terminal input, a 32-chunk rejection and lost progress after model timeouts. Sample weak terminal screens per task while preserving raw evidence; validate and checkpoint chunks, bounded reductions and final synthesis in the existing machine Durable Object.
- Resume eligible hours every five minutes with bounded concurrency, fair scheduling and persisted retry backoff. Reject obsolete leases and late-input races, retain completed reports through D1 outages, and expose progress, failure stage, retry timing and last success in history.
- Make collector, semantic Manager and realtime proxy use opt-in. Default to direct networking and document per-machine proxy selection without a fixed host or port.
- Keep the website, standalone Agent, onboarding and installation guides synchronized at v0.5.1.

## v0.5.0 — 2026-09-20

- Unify the website, health endpoint, standalone Agent and onboarding version. Runtime versions derive from the root package manifest; package tests reject version drift in manifests, the lockfile and the installed CLI.
- Publish `@nocoo/eagle-agent@0.5.0` through npm and use pinned registry installation commands in Connect and the installation guides.
- Add `realtime-watch`, a separate supervised outbound bridge to the local Herdr socket. Existing collection and Manager state remain independent. Include the explicit Manager command configuration prepared in v0.4.1.
- Refine the workspace sheet and realtime layout for desktop and mobile, and add a persistent display timezone preference for structured timestamps and archive filters.

## v0.4.0 — 2026-09-20

- Add Space realtime viewing and exclusive web input through authenticated WebSocket connections and the existing per-machine Durable Object. Mirrors Herdr text screens/layout and supports text, Enter and common terminal keys.
- Cancel subscriptions, socket reads and timers on view switches, page hiding and disconnects. Bound viewers, Spaces, screen sizes and transport queues; reject stale terminal identities and duplicate input. Inputs are never replayed after an uncertain acknowledgement.
- Add isolated API/socket/browser tests and real local/public terminal round-trip verification. Screen and input content is redacted and never archived.

## v0.3.0 — 2026-09-20

- Hourly report template v3 keeps evidence timestamps, task boundaries and source attribution explicit. It instructs the model to retain uncertainty around historical blockers, cancelled tasks and sparse resource samples.
- Large hours use compact intermediate evidence notes, validated inline citations and one bounded rewrite for an oversized executive summary. Truncated or invalid model responses fail before archival; template upgrades can regenerate an hour without creating duplicate D1 rows.
- Add a reproducible real-model evaluation with five controlled cases and documented results from real Herdr hourly inputs. Shared AI credential decryption verifies the intended endpoint in both generation and evaluation.
- History uses Basalt date and hour selectors with themed calendar/chevron icons, Chinese calendar labels, keyboard navigation and clear-filter feedback. The hour menu scrolls within mobile screens and local time still maps to UTC archive buckets.

## v0.2.2 — 2026-09-19

- Sidebar machine items show glowing online, stale-snapshot and offline indicators in expanded, collapsed and mobile layouts.
- A Basalt settings page reuses next-ai provider configuration and a fixed seven-section Chinese report template. API keys can be saved, replaced, tested and cleared in the UI; authenticated encryption protects them in a separate DO configuration record, with the wrapping key in Worker secrets.
- Hourly Cron combines each machine's independent factual and semantic streams, defaults to a one-hour cadence and skips unconfigured AI.
- Durable leases, protected pending results, late-input revisions and a unique machine/hour D1 archive prevent duplicate reports and preserve failed writes for retry.
- History supports machine/hour queries, chronological pagination and detailed report expansion without remounting during refresh.

## v0.2.1 — 2026-09-19

- Compact machine headers combine freshness, inventory and sync status. CPU, memory, disk and watched ports sit above the activity column.
- Basalt buttons retain readable labels and padding in narrow layouts, including machine rename and evidence controls.
- Space columns follow available content width so an expanded sidebar cannot squeeze multi-Pane topology controls.
- Copying an onboarding prompt confirms success inside the button, keeps its width stable and resets automatically. Token copy has its own feedback.
- Onboarding is agent-neutral, recommends Hermes with an explicit command example and preserves each machine's existing model/provider/profile.

## Agent v0.4.1 — unreleased; included in v0.5.0

- Remove the implicit Cherry executable. Manager requires an explicit command for the machine's existing Agent; deterministic collection remains independent.
- Explain missing configuration and executable failures without exposing credentials. Preserve legacy Manager identity and state during upgrades.
- Document the stdin/stdout integration contract, verified Hermes example and equivalent adapters for other Agents.

## Agent v0.4.0 — 2026-09-19

- Independent deterministic collection and continuous Cherry semantic reporting with `manager-once` and `manager-watch`.
- Per-Pane summaries bind to tasks and evidence, with idempotent updates, freshness and UTC hourly history in each machine's Durable Object.
- Install `@nocoo/eagle-agent@0.4.0` from npm or the Tencent npm mirror.
