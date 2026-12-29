# OMP Plugin Install Reference

## Routine Install

Use the generic GitHub repository reference for normal installation and reinstall. It follows the repository's default branch and is the correct path for routine development and release verification when the project documents that command:

```bash
omp plugin install github:OWNER/REPOSITORY
```

A generic GitHub reference is not a claim that the plugin manager installed a particular semantic version. Verify the installed version with `omp plugin list` or the project's documented version command.

## Exact Artifact Verification

Use a full commit hash only when reproducing an exact artifact or diagnosing stale plugin-cache state. Keep `--force` on this exceptional path so the requested revision replaces a cached install:

```bash
omp plugin install github:OWNER/REPOSITORY#FULL_COMMIT_HASH --force
```

A release tag may be useful when the project explicitly asks for that release, but it is not the routine install default. Do not describe an unpinned GitHub reference as a versioned release unless the plugin manager documents that guarantee.

## Reload Local Extension Changes

On [OMP 19.8.15 or later](https://github.com/can1357/oh-my-pi/blob/v19.8.15/packages/coding-agent/CHANGELOG.md#19815---2026-12-27), use `/reload keep` in the current development session after changing the local extension it loads. This refreshes extensions, their shortcuts, and standalone custom tools without restarting the conversation. If the agent is replying, reload waits for it to yield. After reload, exercise the specific change rather than treating command acceptance as proof.

Check the whole reload report. It can say **Reloaded** and still list a failed extension whose last working version remains active. Use the reported file and log details to correct the source, reload again, and exercise behavior that distinguishes the new code from the old. Reload does not install a package or update other sessions. For a released artifact, use [Released-Plugin QA](#released-plugin-qa) instead.

## Released-Plugin QA

Within an authorized plugin release/install task, verify the released remote artifact, discover the installed plugin's exact identifier and installed CLI's uninstall syntax, uninstall only that selected package, then install the released artifact through the project's documented route. Record its observed installed version/source. Do not remove unrelated packages or alter model/provider configuration. Installation alone is not identity or behavioral proof.

Start a fresh OMP process after verifying the install. Reloading a development session is not a substitute: it can keep the last working extension after a load error. Exercise the changed behavior and real command/argument autocomplete where that surface exists. For interactive command QA, record three distinct observations using the tested OMP version's actual behavior:

1. **Selection:** Use real keys, observe the rendered suggestions, and confirm the intended completion in the editor. A menu, inserted command, or prompt echo proves neither submission nor execution.
2. **Execution:** Submit a safe command in the owned test session. Wait for the command-specific result or observable effect and, for asynchronous work, the matching settlement before advancing. Use the version's supported result or settlement signal rather than a fixed delay, a generic redraw, or a prompt acknowledgment.
3. **Shutdown:** Use the version's normal exit path and observe the owned process exit. If it needs forced cleanup, record that separately; it neither proves graceful shutdown nor invalidates an already observed execution result.

For example, in a disposable session, select a fixture command without submitting it and check that its result is absent; then submit it and observe its distinct output or state change after completion before checking exit. Guidance-only releases use bounded contrasting decisions against installed guidance, not downstream runtime feature certification. Keep missing prerequisites or missing results unproven rather than reporting PASS, and do not repeat unchanged successful checks.

When changing Simplify's implicit trigger or investigating related misrouting, use the [matched and near-miss Simplify replay](../../examples/outcome-skills.md#implicit-simplify-selection). Score observed selection separately from the work performed; explicit invocation and command discovery only prove other contracts. Do not add this model replay to routine PR checks.

### Daemon Isolation for Alternate OMP Versions

When a released-plugin test exercises a daemon-backed path on an alternate OMP version, give the run its own daemon endpoint and state. A fresh CLI or separate profile may still share the ordinary daemon. Pass the intended executable and daemon settings through the harness to every process that can connect, including helpers and nested OMP launches; check wrappers that replace the environment or resolve `omp` on `PATH`. Use the selected version's supported isolation controls and check for inherited endpoint overrides.

Verify which live daemon served the tested request. Record its endpoint and build or process identity and match them to the daemon owned by the run; a version banner, environment variable, or separate health check does not prove where the child request went. For example, on OMP 19.4.1, `OMP_DAEMON_DIR` selects the daemon directory, but `OMP_DAEMON_TCP` can override the transport. With a private directory and no TCP override, an `omp ps --all --json` child probe can report the serving daemon's PID and build. For a different test command, observe that command's connection or request on the isolated daemon rather than substituting the probe's result.

Before cleanup, recheck the exact daemon's identity, live connections, and active work. Stop and remove only resources owned by this run and no longer in use. An empty unit list does not rule out a connected client. Leave an ordinary, shared, still-in-use, or uncertain daemon running and report what was retained. For guidance-only QA, compare a child that reaches the intended daemon with one that reaches the wrong daemon, and contrast an unused owned daemon with one that still has a live consumer. Keep both controls isolated from the ordinary daemon.

### User and Agent Feature Access

Every feature in Marlen’s OMP plugins must be runnable by both a user and an agent. For new or changed public plugin commands, default to two entry points for the same operation: one callable from an external shell and one callable inside OMP, usually a slash command. This is a surface default, not a requirement for a third, agent-only command. The shell command can serve agents too if they can initiate it with their normal tool permissions and observe its final outcome. If they cannot, provide a supported agent path that preserves the same permission and human-consent boundary.

#### Plugin-Scoped CLI Subcommands

Prefer a subcommand of the plugin’s installed executable, such as `PLUGIN FEATURE [OPTIONS]`, rather than a new executable for each action or a general slash-command bridge. Document how to invoke it from an external shell after installation; availability on OMP’s process `PATH` alone does not establish external-shell access. List the subcommand in shell help and make the in-OMP command discoverable through the host’s command help or completion. For both surfaces, document the inputs, target scope, and how callers observe completion or failure. Preserve the CLI’s existing machine-readable output convention when available.

For example, Instance Control exposes `ompi control list --json` in the shell and `/ompi list` inside OMP. With the same authorized profile and live instance registry, compare the scoped identities returned, not the JSON and terminal formatting. See the [peer messaging workflow](../workflows/peer-messaging-workflow.md#process) for both invocations and profile selection.

#### Equivalent Behavior and Authorization

- Keep the operation and its authorization with the same feature owner. Let the public interfaces share the operation rather than reproduce its behavior. For the same authorized inputs and scope, expose equivalent results, side effects, errors, and relevant diagnostics; normalize presentation only, not meaning.
- Preserve permissions, target boundaries, redactions, and required human consent. An agent may initiate an approval-gated request through the supported flow and observe its disposition; it may not approve on the human’s behalf. Make pending approval distinguishable from success, denial, and cancellation, and perform no gated action without the required consent.
- TUI scraping, asking the operator to run the command on the agent’s behalf, taking over a user terminal, importing private modules, and editing internal state do not count as agent interfaces. If a host-owned control prevents equivalent access, document the limitation rather than simulating the interface or bypassing the control. This default is not a retrofit mandate.

#### Installed Feature QA

Invoke the installed public command from an external shell and from inside OMP, using the same authorized inputs and scope. Exercise the agent path separately if it differs. Use equivalent initial states for writes so that one run cannot hide the other path’s effects. Check actual resulting state for writes, compare facts for the same records for reports, and exercise applicable failures, diagnostics, and redactions. For approval-gated operations, verify that pending, declined, and cancelled requests do not perform the gated action; exercise success only with genuine authorized human consent. Registration, help, and an accepted request are not evidence of completion.

For guidance-only QA, accept the Instance Control example when both paths return the same scoped identities and agents can observe shell completion. A shell-only command shared by both audiences satisfies audience access but misses the two-entry-point default. A shell that can submit an approval request but cannot observe its disposition still needs a supported agent path; reject a user proxy or any path that skips consent or widens report scope. These decisions do not certify downstream features or authorize changes to other plugins.

### One Authority for Plugin Settings

Expose operator-editable plugin preferences in OMP’s native **Settings → Plugins → PLUGIN** screen, the plugin’s slash command, and its Node bin command. Each surface must read and change the same OMP-owned plugin setting; the plugin’s runtime must use that same effective value. Use one setting key and schema for the type, default, and supported constraints. Do not maintain separate UI, CLI, or file-only preferences, or silently fall back to a legacy file when a native read fails. This does not authorize exposing host-owned controls or credential stores.

- For a package-based plugin, declare the schema in [`package.json` under `omp.settings`](https://github.com/can1357/oh-my-pi/blob/v19.2.1/packages/coding-agent/src/extensibility/plugins/types.ts). The host uses that schema to render the [native settings screen](https://github.com/can1357/oh-my-pi/blob/v19.2.1/packages/coding-agent/src/ui/overlays/plugins/settings.tsx).
- Register the slash command with [`pi.registerCommand`](https://github.com/can1357/oh-my-pi/blob/v19.2.1/docs/extensions.md). Let the slash handler and installed Node entrypoint reuse the same settings operation. OMP 19.2.1 exposes [`omp plugin config get PLUGIN KEY --json`, `omp plugin config set PLUGIN KEY VALUE`, and `omp plugin config delete PLUGIN KEY`](https://github.com/can1357/oh-my-pi/blob/v19.2.1/packages/coding-agent/src/cli/plugin-cli.ts#L971-L1090). A Node process can invoke the supported CLI with separate arguments; don’t import host internals, invent extension context methods, or write OMP’s storage directly. Use non-secret settings for these examples; don’t expose credentials in arguments, output, or evidence.
- Match the intended OMP profile and working directory across surfaces. For the cited version, [native writes and deletes target the active profile, and project overrides take precedence on reads](https://github.com/can1357/oh-my-pi/blob/v19.2.1/packages/coding-agent/src/extensibility/plugins/manager.ts#L1011-L1045). Distinguish the value saved from the value in effect, including after a reset. Document when changes take effect and how to read them back. Confirm the APIs and behavior on the supported host version; if a required native capability is unavailable, report the gap instead of substituting a custom screen or claiming parity.

For example, [Model Watch 0.3.0](https://github.com/klondikemarlen/omp-model-watch/blob/97d3ce368de53310c9d3022d7b57c063e22e2403/README.md#install-and-use) exposes `checkIntervalHours` in native settings, `/model-watch interval [hours|reset]`, and `node bin/model-watch.js interval [hours|reset]`. The slash command and Node bin read the effective interval when called without a value.

#### Cross-Surface Settings QA

In a disposable profile and working directory without a masking project override, use the installed plugin and write three distinct non-default values in turn. Save each through the named public surface and verify the exact value from a different public surface before the next write:

1. Change the value in native plugin settings; read it from the Node bin command.
2. Change it using the slash command; read it in native plugin settings.
3. Change it using the Node bin command; read it using the slash command.

Use the real native editor, slash command and argument autocomplete where available, and the documented `node bin/…` entrypoint; a direct host CLI call is not a substitute for any of them. Reopen the screen or start a fresh OMP process when required for readback, and record that boundary rather than claiming live refresh. Confirm the runtime uses the new value at its documented application point. Verify that rejected inputs leave the effective value unchanged; when reset or project overrides apply, check the effective value with and without an override. An acknowledgment, source inspection, or each writer reading its own value cannot prove cross-surface persistence.

For guidance-only QA, accept a native setting and two commands backed by one host setting with the three handoffs above. Reject three controls that keep separate copies even if they agree at startup, a file-only preference with no native control, and a claim of parity based only on same-surface readback. These decisions do not certify a downstream plugin.

### Persistent Plugin Status Reports

Keep a small status report in the conversation when users need to refer to it in later turns. Borrow the host panel’s titled frame and label/value layout, not its modal behavior or close hint. Put the version loaded by the current process first when it matters. Use host theme roles, spell out states such as `On`, `Off`, or `Unavailable`, and preserve the same facts as readable text when the card renderer is unavailable. Keep the reported values with the message rather than recomputing them from current settings on replay.

Leave a one-off notice as a notice when users do not need a retained record. Use a panel when the report needs scrolling, navigation, or focused inspection. Neither a visible notice nor an inspect-and-dismiss [demo](#faithful-tui-demos) proves that a result is retained in the conversation. Choose the surface for the task; no shared helper or retrofit is required.

Use the real command in a fresh OMP terminal with the intended plugin artifact. Check normal and narrow widths for a readable title, labels, and complete values. Submit another message and confirm the result stays above it without needing dismissal or starting a model turn of its own. Check plain-text fallback separately; if claiming session replay or native Tern rendering, observe that path directly. For guidance-only QA, contrast a small result users need to cite later with a one-off notice and a report that needs navigation; do not treat that decision check as downstream UI verification.

### Faithful TUI Demos

When a plugin feature has a user-visible terminal effect that users need to inspect without performing the real operation, provide a discoverable, side-effect-free demo where the public host API permits it. Prefer `/<plugin> demo` under the existing command, with help text explaining its scope and real command/argument autocomplete. An existing plugin-specific preview may satisfy this contract; do not add another command solely to standardize spelling. A plugin with no TUI effect needs no demo. If the host owns the surface and offers no safe public preview API, explain that limitation instead of inventing an API or impersonating the host.

Feed representative, visibly labeled **Sample** or **Demo** data through the same formatter and rendering API as the corresponding real surface. Reuse the rendering owner, not a second renderer or persistent demo mode. Keep the sample label visible in retained output so it cannot be mistaken for a project result. A hand-drawn card or mockup is only an explicitly labeled illustrative prototype, never evidence of the installed UI.

When asked to **show it here**, use the installed renderer in the requested conversation if safe and confirm the result is visible there. Otherwise say why, expand the actual panel in the isolated terminal, and embed its capture using a presentation method this conversation supports. Include a short observed text excerpt in case the image fails. If the capture isn't visible, report the handoff incomplete. A local path, raw tool output or successful isolated QA doesn't show the user the panel. Only offer interactive shortcuts on a live surface.

Name the demonstrated surface precisely:

- **Manual notifications:** preview the notification path used by the manual command.
- **Custom transcript messages:** preview the plugin's actual message renderer with clearly marked sample content; do not persist fake execution results.
- **Host-owned advisor warnings:** a manual notification or custom message does not demonstrate this surface. Use only a supported, safely isolated host preview path; otherwise report it as unverified. Never send synthetic blocker advice into an ordinary working session.

Demo dispatch must bypass real checks/providers, privileged or destructive operations, result/verdict persistence, and user-configuration changes. Do not run the real operation and merely relabel its result. Isolate and clean up any necessary temporary preview state; sample UI output is not verification evidence.

#### Default Presentation and Lifecycle

For a small inspect-and-dismiss preview, prefer the host's ordinary custom-UI/editor area with its standard container or frame, an explicit demo heading, and visible close controls. Keep the production content components and native descriptions intact; wrap their presentation rather than rebuilding their renderer. On hosts supporting it, non-overlay `ctx.ui.custom` with a standard `Box` frame is one concrete pattern, not a required helper signature.

Bound the content to ordinary short terminals. Show one sample at a time with discoverable switching when several examples would push controls out of view. Preserve the host-owned editor draft, focus, and restoration lifecycle on close/cancel; do not use transcript messages, advisor delivery, or model turns merely as a temporary display transport.

Use a floating overlay only when the interaction benefits from it and the host supports a coherent backdrop/frame, sizing, and overflow. A bare centered container is not sufficient isolation: conversation fragments at its edges can make a correct content renderer look broken. Prove the overlay on a populated conversation and preserve the same dismissal and restoration contract. Do not introduce a persistent preview runtime.

#### Demo QA

Apply [Released-Plugin QA](#released-plugin-qa) to the authorized target artifact in a fresh OMP process:

1. Use real keys to discover and complete the command and its demo argument; observe the actual rendered output, sample labeling, and stated surface. Registration, formatter output, and a completed command alone do not establish rendered-UI proof.
2. Start with a populated conversation and an unsent draft, not only an empty startup screen. At normal and short/narrow terminal dimensions, verify that old transcript fragments do not mix with preview rows and that the heading, sample label, and close controls remain visible. Resize while open; exercise sample switching and wraparound when applicable, every supported close/cancel key, reopening, and exact draft/focus restoration. Compare relevant state before and after, and observe the operation boundary to establish that no real checks/providers or unintended actions ran. A sample `PASS` or an unchanged file alone proves neither safety nor verification.
3. Run a safe, authorized normal-action control in the isolated QA target to show that demo dispatch did not replace or disable the real action. Preserve its actual effects and results separately from samples. When that control requires unavailable authority or prerequisites, report the exact gap; never substitute a privileged/destructive action merely to complete QA.
4. Record UI observation separately from shutdown and cleanup. A visible sample can pass while graceful shutdown remains unproven; forced termination is not graceful-exit evidence. Dispose only owned preview resources and state the outcome.

These are checks for an implemented demo, not a requirement to create a new demo while changing shared guidance. Guidance-only releases use the contrasting-decision proof described above.

Keep evidence surfaces separate: ordinary terminal rendering proves that terminal path; a native card descriptor proves its supplied content/structure, not native pixels. Claim Tern visual coverage only after observing the actual preview in Tern. Preserve native and fallback rendering paths without substituting one path's result for the other.

For guidance-only QA, compare these decisions: reject a bare centered overlay whose margins reveal old conversation fragments, even when its card renderer is correct; accept an editor-area framed preview only with visible controls and restored draft/focus; allow a justified framed overlay with supported backdrop/overflow and populated-transcript proof. An empty-startup screenshot or native descriptor alone leaves the corresponding layout or Tern claim unverified.

#### Example and Adoption

The shipped [Verifier 1.5.0 example](https://github.com/klondikemarlen/omp-verifier/blob/b1a08e243cbdbdf68b117be95d1cc8cc6284028e/README.md#preview-result-notifications) exposes `/verifier demo`: labeled `PASS`, `FAIL`, and `BLOCKED` samples use the real manual-result formatter and notification path. It does not execute checks or record verdicts, and explicitly does not preview automatic advisor warnings. This is an example of the contract, not a requirement that every plugin own the same UI or expose those states.

For another applicable plugin, identify its real surface and rendering owner, supply labeled representative inputs at that boundary, and add discovery plus the isolated demo/normal-action checks above. Keep changes within that plugin's separately authorized scope; this convention does not authorize a cross-repository rollout, a shared demo runner, or a new universal host API.

Live command dispatch is a separate capability. Peer messaging does not imply slash-command execution. Do not inject input into another terminal or invent a remote dispatch API to trigger a preview; use the target's supported command interface in authorized QA, or give the user the command to run.

### Disposable Native QA Adapters

Native OMP extension and context objects can contain non-enumerable members. Object spread is not a safe forwarding adapter: an observed OMP 18.12.6 QA adapter lost `setLabel`, `agent`, and `hasUI`, preventing registration or silently suppressing work. Inspect the installed API rather than assume that runtime observation applies to every version.

Prefer explicit forwarding of the small set of used API methods, preserving their original receiver. When transparent context forwarding is necessary, use a target-bound proxy with `Reflect.get(target, key, target)` and bind callable members to the original target; override only the intended isolated field. Apply isolation to both event and command contexts. Confirm the extension's command is registered before invoking it, preserve actual authentication and model routes, and keep probes and generated state disposable. A mock context or successful adapter construction does not establish native behavior.

Wrap the actual context supplied to each callback rather than retaining another handler's context. Keep command and event contexts distinct: command-only session controls must not leak into event handlers. Consult the installed `ExtensionContext`/`ExtensionCommandContext` contract; the [upstream type owner](https://github.com/can1357/oh-my-pi/blob/main/packages/coding-agent/src/extensibility/extensions/types.ts) is a discovery aid, not proof of the installed version.

If native QA launches disposable GUI processes, isolate their display as well as HOME/config/runtime state, using an already-supported headless display such as Xvfb where available. Retain process/window ownership; do not repeat failed starts on the operator's desktop. Discover required session-bus/runtime dependencies rather than assuming an empty replacement runtime directory works. Missing isolation blocks that GUI probe; it does not authorize another runtime installation or interference with ordinary desktop services. Claim restore and cleanup only from observed outcomes.

## Applying Installed Updates to the Current Session

Prefer a graceful restart of the current eligible managed session when an authorized local plugin update requires a new process, or when unfinished, authorized work cannot continue until a fresh process loads changed project instructions. For an installed update, finish delivery, fresh-process QA, and required final review first. For unfinished work, preserve the next step before requesting restart; the restart neither performs that step nor clears any review gate. A merge alone is not a reason to restart. Honor an explicit no-restart instruction.

Use the installed [Instance Control interface](https://github.com/klondikemarlen/omp-instance-control#usage). Discover the invoking instance and verify its launcher/session identity and profile/config-root scope against live registration; a matching working directory alone is insufficient. A control-instance ID identifies one running launch, not the persisted conversation, and changes on replacement.

For a shell tool targeting its own verified instance, request acknowledgement without waiting:

```bash
ompi control restart CURRENT_INSTANCE_ID --no-wait
```

Replace the placeholder with the verified control-instance ID. In managed OMP, bare `/ompi restart` selects the invoking instance. Do not use `ompi restart <session-id>` or wait inside the selected session's tool call for its own replacement: that wait can prevent settlement. Preserve the existing model, provider, credentials, and launch scope.

An accepted request means pending restart. Report “Restart requested,” not “restarted.” OMP and Instance Control own active/queued-work settlement, transcript persistence, graceful shutdown, and reopening the same conversation. Never replay queued prompts or inject a continuation command.

The replacement waits for input; restart does not automatically start another model turn or run a suggested command such as `/retitle analytics`. Completion evidence is the controller's live replacement confirmation, correlated by operation and previous instance through `lastRestart`, not disappearance of the old PID. An authorized external observer can verify that state; the exiting agent must not promise a later spoken confirmation. Installed version, restart completion, and proof of loaded plugin behavior remain separate claims.

For an unwrapped, ephemeral, unavailable, ambiguous, or unsupported instance, explain the missing prerequisite and give the supported manual fallback. A plain OMP session with the controller installed may use `/ompi take-over` through its explicit manual handoff; do not perform takeover implicitly. Never kill processes, inject terminal input, or select a different session to simulate restart.

For example, if a release check must run under newly merged project instructions, record the check and its outstanding prerequisites in the existing task record. With restart authorized and the current managed instance verified, request its nonblocking restart. Report that the request was accepted and the check is still pending; the replacement waits for input. If the instance is unsupported or the user said not to restart, leave it running and give the same next check as a manual handoff for a fresh session.

Restart-all remains an unresolved policy choice, not a default. Do not request it merely because a plugin was published or installed. Any broader restart needs explicit scope authorization covering affected sessions and profile boundaries, active/queued work, partial failures, and the user's ability to decline; unrelated sessions stay untouched.

## Documentation Rules

- Keep project-specific repository names, versions, and reinstall commands in the project README or release workflow.
- Put the generic-versus-exact policy in shared guidance such as this reference or the feature workflow.
- Follow [Released-Plugin QA](#released-plugin-qa) after a published merge or release; record observed remote and installed identities, fresh-process behavior, and autocomplete rather than equating reinstall with verification.
