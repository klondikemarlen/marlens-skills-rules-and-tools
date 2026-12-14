# Temporary MCP Task Workflow

Use when one offloaded OMP task needs one named MCP server that is disabled by default. This is an interim workaround for [OMP issue #5589](https://github.com/can1357/oh-my-pi/issues/5589), not child-scoped MCP isolation.

## Intent

**WHY this workflow exists:** Enabled MCP tools expand the running session's tool surface. OMP currently exposes interactive `/mcp` lifecycle commands, but no `omp mcp` CLI or per-invocation MCP allowlist. A separate one-off OMP process can temporarily enable one native-config server without reloading the current session.

**WHAT this workflow produces:** One non-interactive OMP child task with a named server temporarily enabled, the selected config restored exactly afterward, and no change to the parent session's tool registry.

**Decision Rules:**

- Ask for explicit confirmation before passing `--confirm`; this helper mutates the selected OMP-native `mcp.json` for the child process lifetime.
- First identify the server and its config source in interactive OMP with `/mcp list`. The helper accepts only the current working directory's `.omp/mcp.json` or the active profile's user `mcp.json`; arbitrary files are rejected because OMP would not discover them.
- Before reporting a service connected, distinguish [Native Integration and Standalone Access](#native-integration-and-standalone-access); standalone success is not native discovery.
- Run one task per invocation. The helper serializes its own calls per config file, snapshots the original bytes, enables only the selected server among definitions in that file, and restores the snapshot in an exit path.
- The child prompt must describe the needed MCP action and the result to return. The helper instructs the child to use only the selected server.
- Do not claim full isolation: definitions discovered from third-party or other project config files can still load, and an untrappable process kill requires the next helper invocation to recover the saved snapshot.
- Do not use this to grant a broad or persistent server permission. For a persistent change, use OMP's `/mcp enable` or `/mcp disable` explicitly. For a true ephemeral allowlist, follow upstream #5589.

## Native Integration and Standalone Access

A successful standalone MCP request proves only that client's access; it does not register a server with OMP. For requested native OMP use, use the authorized OMP-native configuration and verify that the named server appears in `/mcp list` in the intended session/profile. Keep these evidence levels separate:

| Evidence                                                   | What It Establishes                                           |
| ---------------------------------------------------------- | ------------------------------------------------------------- |
| A standalone client completes a request                    | Temporary standalone endpoint access, not native registration |
| OMP lists the server but authorization is pending          | Native discovery, not authenticated or operational access     |
| OMP reports authentication success                         | Authentication, not completion of the requested task          |
| The native session completes the authorized service action | Operation through that native integration                     |

Report the observed state and any remaining authentication or task-verification prerequisite. Do not call a listed but unauthenticated server connected and working. Do not infer native operation from a standalone result.

An intentionally task-only standalone client remains valid: describe it as temporary standalone access, and do not silently add native registration, persistent configuration, permissions, or copied credentials. This helper only enables an already-defined native server temporarily; it does not create a missing definition. Persistent native integration requires authorization for that scope, while this workflow's confirmation and exact-restoration requirements remain unchanged.

## Process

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
Server: <name and source config>
Approval: <user confirmation for this one child task>
Task: <child prompt>
Result: <child exit status and returned outcome>
Restoration: PASS | FAIL <exact original config restored or stale-lease recovery result>
Limitations: <third-party/project discovery or none>
```
