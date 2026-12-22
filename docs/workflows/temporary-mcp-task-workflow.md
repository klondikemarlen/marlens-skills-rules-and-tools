# Temporary MCP Task Workflow

Use when a user asks to enable, disable, disconnect, or restore an MCP connector, or when an authorized task needs temporary access. Prefer session-only activation for temporary tasks. Use the confirmed child helper only when the task must run in a separate non-interactive OMP process and the native mount in the owning session does not suit it.

## Choose the Control

Resolve the [host and entry](#identify-the-host-and-entry), then match the requested scope to the type of entry:

| Situation                                                             | Supported Next Action                                                                                                                                                                                                                                      |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Disconnect a session-mounted server                                   | In OMP, use `o2ctl mcp unmount <name>` in the owning manager. Verify the mount is absent. This does not disable a configured entry.                                                                                                                        |
| Enable or disable a configured server beyond the current session      | Use the owning host's supported exact-entry control, such as `/mcp enable <name>` or `/mcp disable <name>` in OMP. If `unmount` says the server is configured, switch to this path for an explicitly authorized persistent toggle; do not retry `unmount`. |
| Use a configured connector temporarily, or restore its previous state | Follow [Run and Restore in the Same Session](#run-and-restore-in-the-same-session). Do not persist a toggle just to get temporary access or disconnect from one session.                                                                                   |

Before a persistent toggle, confirm the effective entry and where that host saves the change (definition or profile override). Use the supported control in the owning session when available; if only the operator can invoke it, give the exact command and session. Do not copy definitions, edit credentials, or change unrelated connectors.

Read back effective activation at the saved scope and check the intended session's live status separately. A persisted disable is not proof that another manager released its connection, that a shared upstream stopped, or that OAuth was revoked. For a session-only disconnect from a configured entry, use an exact-entry live control if the owning host supports one; otherwise report the limitation without widening the request. On “disable and exit,” observe the disable result before handing off to exit.

## Identify the Host and Entry

Identify the host that displays the entry, its active profile and project, and the effective source for the exact server name. In OMP, use `/mcp list` for discovery and source and `o2ctl mcp status <name>` in its embedded Bash tool for live state when available. If the displayed entry exists but another CLI lists no servers, read the displayed host's effective entry before diagnosing or re-registering it. For a requested URL, read only the named entry's nonsecret URL; omit tokens, headers, and sensitive URL fields. An empty list in another client does not establish that this entry is missing. Use that client's controls only when it is the intended host.

Record whether the connector is already active, configured but inactive, or absent. An absent entry is not permission to create one. An unauthenticated endpoint response is separate from a configured URL and from authenticated access. See [Native Integration and Standalone Access](#native-integration-and-standalone-access).

## Native Integration and Standalone Access

A successful standalone MCP request proves only that client's access; it does not register a server with OMP. For requested native OMP use, use the authorized OMP-native configuration and verify that the named server appears in `/mcp list` in the intended session/profile. Keep these evidence levels separate:

| Evidence                                                   | What It Establishes                                           |
| ---------------------------------------------------------- | ------------------------------------------------------------- |
| A standalone client completes a request                    | Temporary standalone endpoint access, not native registration |
| OMP lists the server but authorization is pending          | Native discovery, not authenticated or operational access     |
| OMP reports authentication success                         | Authentication, not completion of the requested task          |
| The native session completes the authorized service action | Operation through that native integration                     |

Report the observed state and any remaining authentication or task-verification prerequisite. Do not call a listed but unauthenticated server connected and working. Do not infer native operation from a standalone result.

An intentionally task-only standalone client remains valid: describe it as temporary standalone access. Do not silently add native registration, persistent enablement, permissions, or copied credentials.

## Run and Restore in the Same Session

1. Use an already active connector without changing its activation. Otherwise, when authorized to activate the named connector, prefer [`o2ctl mcp mount <name>`](https://github.com/can1357/oh-my-pi/blob/v19.8.7/docs/mcp-runtime-lifecycle.md#mounting-servers-at-runtime) in the intended session's embedded Bash tool. Pass only the existing server name; do not re-create it from a URL, pass credentials, or use `--replace`. Confirm the loaded host supports mounting an inactive configured server. A mount does not enable it persistently, but is visible to other work using the same MCP manager, including subagents. Do not use it as child-only isolation or disturb another task's mount.
2. If the host initiates OAuth, leave sign-in and consent to the user and await the same operation's result. For an already active connector, use `/mcp reauth <name>` when authentication is missing or expired, or give the user that exact command in the intended session if only they can invoke it. If the host refuses OAuth while the entry is disabled, follow [Approved Shared Activation](#approved-shared-activation) or stop with the observed refusal. Do not use a timeout alone to diagnose expired credentials, widen consent, or request pasted credential material. OAuth may update the active profile's managed credentials; restoring activation does not restore the previous credential.
3. Check that the server is connected in the intended session and verify authenticated readiness with a bounded, authorized read or the requested action itself. A mount receipt, a listed tool, or OAuth success alone does not prove access to the requested operation. Do not repeat an action that may already have succeeded.
4. On success, failure, or cancelled sign-in, unmount only a mount created for this task with `o2ctl mcp unmount <name>`. If the mount failed before creation, verify that no task mount remains instead. Check `o2ctl mcp list` or `status` in the same session: the server must no longer be task-mounted or connected as a result of your action. A disabled entry may disappear from the live list and still be present in the original configuration. Leave originally active servers unchanged. If the host cannot verify restoration, report the exact remaining state and give the scoped cleanup step. Do not silently substitute profile-wide `/mcp enable` and `/mcp disable`, which write configuration.

## Approved Shared Activation

Use this fallback only when a supported session-only mount cannot complete authentication and the operator explicitly approves temporarily changing this named connector's shared activation. Explain the affected profile or project and who else can see the change. Do not use this path without that approval or if the original activation cannot be restored safely.

1. Confirm the exact source and original disabled state. Use the supported `/mcp enable <name>` in the intended session, then check whether the connector can perform an authorized read. If authorization is still required, use `/mcp reauth <name>` and let the user complete login or decline. If only the user can invoke the commands, give the next literal command and resume from its observed result; do not hand them the whole lifecycle up front.
2. Perform the task only after confirming authenticated access. On success, failure, or cancellation, use `/mcp disable <name>` and verify the original effective disabled state at the same source and in the intended session. Do not undo another operator's intervening change. If you cannot restore and verify, state the exact remaining state and next cleanup command. Never disable a connector that was already enabled before the task.

## Run a Confirmed Non-Interactive Child

Use the `temporary-mcp-task` helper only for an already-authorized connector that does not need interactive sign-in. It accepts only the project `.omp/mcp.json` or the active profile's user `mcp.json`. It writes the shared config for the child lifetime, serializes its own calls per file, and restores the original bytes in its exit path. It does not isolate the child from servers defined in other files. On hosts with `--only-mcp <name>`, that flag restricts startup discovery but does not activate a disabled definition or constrain subsequent mounts.

1. Confirm the task cannot use an existing built-in tool and name the required MCP server.
2. In interactive OMP, run `/mcp list` and record the exact discoverable OMP-native config path.
3. Explain the mutation and ask the user to approve the one-off child task.
4. Run from the target project directory:

   ```bash
   temporary-mcp-task --confirm --config .omp/mcp.json --server <server-name> -- "<child task>"
   ```

   For a user-level definition, pass the active profile's `~/.omp/agent/mcp.json` or `~/.omp/profiles/<profile>/agent/mcp.json` instead.

5. Inspect the child result. The helper restores the original config whether the child succeeds or fails.
6. If the command reports a stale lease, rerun it only after verifying that no previous helper process is still active; stale recovery restores the saved snapshot before starting a new child.

## Child Usage Receipt

Read the `temporary-mcp-task usage:` line on stderr for this invocation. The child’s ordinary output stays on its original streams. The same receipt replaces `latest.json` under `$XDG_STATE_HOME/marlens-skills-rules-and-tools/temporary-mcp-task/` (default state root: `~/.local/state`). This owner-only file holds the latest saved result, not a history; use the per-invocation line when tasks finish concurrently.

`models` groups the child’s main-session assistant-message counters by provider and model: input, output, cache reads and cache writes. These are OMP’s counters, not a bill. `null` means unknown; a partial run can include known subtotals. An all-zero turn is not proof of zero usage because OMP can supply zeros when provider statistics are missing.

Check `accounting` (complete, partial or unavailable) separately from the task outcome. The receipt excludes prompts, replies, tool payloads, paths and credentials. No session transcript, parent usage or additional model request is needed. An uncatchable kill can prevent delivery of a receipt; a storage failure leaves the task exit status unchanged.

## Verification

```bash
npm run test:temporary-mcp-task
```

## Output Contract

```text
Server: <host, profile, name, source, original activation>
Access: <authentication and readiness evidence, or missing prerequisite>
Result: <authorized operation and observed outcome>
Restoration: <unchanged | unmounted | config restored | unverified and exact cleanup>
Limitations: <scope, shared manager, or relevant credential persistence>
```
