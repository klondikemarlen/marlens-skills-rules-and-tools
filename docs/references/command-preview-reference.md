# Command Preview Reference

`command-preview` explains what is about to happen in a GNOME window before running a caller-selected command. GPG signing, administrator checks, and application/key unlocks are examples, not an allowlist. Use it only for an already-authorized task. The helper does not intercept arbitrary popups, collect passwords, change system policy, or install a root daemon.

`privilege-preview` and `/privilege-preview demo` remain aliases for existing callers. Use `command-preview` for new invocations.

## When to Use a Preview

Run an already-authorized command directly by default when it needs neither local elevation nor user interaction. For example, run an authorized, already-authenticated OBS staging command without a preview if it can complete unattended. Direct execution does not bypass any independent approval or authorization requirement.

Use a current-user preview when the user explicitly requests one for the command or when it is needed to explain an unavoidable native interaction, such as an application credential window. A request to preview one command does not carry over to later commands. The preview can explain a command even if it will not prompt for credentials. Choose the execution identity separately: opening a preview does not make a current-user operation an administrator operation.

Lead `context.completionEffect` with one short sentence naming the change and its target. Administrator previews show the exact executable and quoted arguments directly below it. Long commands wrap and scroll; **Copy Command** copies the whole command without approving it. Check the execution identity and affected resources before continuing. **Details** contains the working directory, reason, project, goal, requesting agent and, for current-user requests, the exact command.

With current package indexes, request `/usr/bin/apt-get install omp-tab-tether=0.10.1` directly. If a refresh is required, preview `/usr/bin/apt-get update` separately and proceed to installation only after success. Never substitute a friendly approximation for the actual argument vector.

**Continue** immediately closes the explanation and permits only the approved executable and argument vector to proceed. Any credentials stay in the existing OS/application UI; the caller still waits for the actual command result.

For an administrator preview, show the ordinary command the user is authorizing. For example, if installing a reviewed local package is the approved change, preview `apt install ./reviewed-package.deb` rather than a root shell script that also discovers packages, verifies their provenance, and prints a final inventory. Check provenance before requesting elevation and read back the installed version afterward as the current user when possible. If another step genuinely needs elevation, identify that operation explicitly; do not hide it in diagnostic shell logic.

For one authorized upgrade from an already-configured APT repository, a single administrator preview may show `apt update && apt install PACKAGE=VERSION`: both operations use the same identity, and installation depends on a successful refresh. Use the [bounded request below](#refresh-and-install-an-exact-apt-version), not a general-purpose script.

| Execution                          | Operation After Continue                                                         | Credential UI                                                                          |
| ---------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `administrator` (existing default) | Pass the exact command to `pkexec` as root.                                      | The system's polkit agent, when policy requires authentication.                        |
| `current-user`                     | Run the exact command directly as the invoking user, without `sudo` or `pkexec`. | The application's normal native credential UI, when needed; for example, GPG pinentry. |

## Run an Interactive Command in a Terminal

Set `"execution": "current-user"` and `"terminal": true` on the request. Keep `command.executable` absolute and put each argument in `command.arguments`. For example, for an authorized ownership repair, pass the absolute path to the project's `bin/dev`, the two arguments `ownit` and the exact worktree path, and the project's working directory. Do not pass a terminal launcher or a shell program just to open a terminal.

Above **Continue**, the preview shows the command directly (for example, `./bin/dev ownit /path/to/worktree`). **Details** shows the approved absolute executable, arguments, and working directory. Cancel runs nothing. Continue opens a local terminal with a real TTY and passes only that argv to the command. Terminal input and output stay in the window; the command preview returns the actual child status separately. A nonzero exit keeps the terminal open so you can read the command's diagnostic. Select **Close** (or close the window) to return that exit status to the caller. Closing the terminal before a child result is an interruption, not success. Verify the operation before retrying.

Terminal execution adds no elevation and preserves the launcher's process restrictions. If a project wrapper attempts `sudo` and the launch environment prohibits elevation, report the failure; do not try another executor automatically. When appropriate, hand the operator the documented command for their own terminal. Administrator mode remains separate and does not accept `"terminal": true`.

## Prerequisites

If Linux reports `NoNewPrivs=1` for the helper, administrator requests return `no-new-privileges` before opening the window. The command did not start. Use the existing manual handoff for an authorized operation; don't change `pkexec` permissions. Current-user previews and demos remain available.

Run from a non-root Linux desktop session with Node.js supported by this package and `/usr/bin/python3` with PyGObject, GTK 4 and libadwaita supporting `Adw.ToolbarView`. Administrator execution additionally requires `/usr/bin/pkexec` supporting `--keep-cwd` and `--disable-internal-agent`, plus a working system polkit authentication agent. Current-user execution needs the selected command and any UI it normally uses; graphical GPG pinentry is one example, not a requirement for other commands. Missing preview prerequisites fail without execution; the helper never retries with a terminal password fallback. The package does not install system libraries or alter authentication policy.

The optional terminal handoff also requires GTK 3 and VTE 2.91 Python introspection bindings (on Ubuntu, `gir1.2-vte-2.91`). Ordinary current-user and administrator requests do not need this terminal dependency.

## Try the Safe Demo

Inside OMP, type:

```text
/command-preview demo
```

Command and `demo` argument autocomplete are available. This slash command accepts only the demo; it cannot submit an execution request or forward arbitrary CLI arguments. Restart OMP after installing an update to load the command.

For the standard OMP plugin installation, an external terminal can run:

```sh
node "$HOME/.omp/plugins/node_modules/marlens-skills-rules-and-tools/bin/command-preview" --demo
```

Use the package's actual installed directory if it differs. The adapter adds package commands to **OMP's process PATH**, not the parent terminal's PATH. A bare `command-preview --demo` works in OMP shell tools or when you have separately added the command to your shell.

The demo illustrates a project blocked by missing Git; it does not inspect your machine or install anything. **Close Demo** completes locally. No authentication or command execution occurs. Cancel, Escape, or the window close control dismisses it.

## Read Startup Progress

The CLI writes elapsed-time progress to stderr after accepting a valid request, after GTK requests native window presentation, and when it receives approval for a real command. Progress lines do not include request details. The presentation line means GTK requested the window, not that the compositor has displayed or focused it. If opening stalls before that line, the existing startup timeout can report that the native dialog did not become ready. If the line appears but the window is not visible, inspect the desktop rather than assuming the command has started or retrying without renewed authorization.

Stdout remains one final JSON result. The approval event precedes execution; it does not mean that execution or a credential prompt succeeded.

On Wayland without a launch activation token, the preview opens without requesting activation or minimization. Choose **Show Preview** in the **Command approval pending** notification or select the window in GNOME Activities Overview. Neither approves the request nor extends its deadline. The notice contains no command or resource details. Desktop policy controls focus and notifications.

## Customize the Approval Timeout

Unanswered previews expire after **30 minutes (1,800 seconds)** by default, including the OMP demo. Agents can choose an integer from **30 to 259,200 seconds (72 hours)** with the CLI's `--expires-in` option. Expiry cannot be disabled.

For a two-hour approval window, run `command-preview --expires-in 7200 < request.json` from an OMP shell tool. To try the same duration without authentication or execution:

```sh
node "$HOME/.omp/plugins/node_modules/marlens-skills-rules-and-tools/bin/command-preview" --demo --expires-in 7200
```

The window and any desktop notice display the deadline in local time. It covers waiting for approval, not authentication or command execution after approval. For an unattended handoff, use an explicit deadline and an owned background job that can outlive the chat turn without a shorter tool timeout. Retain its result and cancellation path; ending the job closes the preview. Choose longer windows only when the exact target stays valid for that duration or a caller checks its preconditions again before execution. The generic CLI cannot infer when a project-specific preflight is stale. For an unstable target, use a shorter deadline and repeat preflight before a new request. The OMP slash command remains demo-only and uses the default duration.

## Submit an Explicit Request

Supply one UTF-8 JSON object on stdin, then close stdin. Keep actual private task details out of public reports. For a separately authorized, read-only elevated identity check:

```json
{
  "execution": "administrator",
  "target": [{ "label": "Resource", "value": "GNOME Privilege Handoff" }],
  "reason": "The read-only identity check verifies that the selected command runs with administrator privileges.",
  "context": {
    "agent": "Verification assistant",
    "task": "Verify the contextual GNOME privilege handoff",
    "whatHappened": "The native explanation and cancellation paths have been checked. Elevated execution remains to be verified.",
    "completionEffect": "Print the effective user ID. A result of 0 identifies root; no files will be changed."
  },
  "command": {
    "executable": "/usr/bin/id",
    "arguments": ["-u"],
    "cwd": "/"
  }
}
```

Save the request privately and invoke `command-preview < request.json` from an OMP shell tool, or use the explicit installed path shown above in an external terminal. The example's progress statement must match your actual checks; it does not itself authorize execution. Review the displayed context and exact operation before choosing Continue. Never send a password to this command or through chat.

### Refresh and Install an Exact APT Version

Use this form only when the authorized change is to refresh the configured APT repositories and install one verified binary package at its full version. Follow the [workstation upgrade preflight](../workflows/feature-workflow.md#adopting-a-signed-ubuntu-release-on-a-workstation) outside elevation. If you cannot establish the expected origin and acceptable package changes before approval, do not use the combined form. Do not add or remove sources, change trust settings, or substitute a downloaded `.deb` for this upgrade.

A refresh can change dependency candidates as well as indexes. If that can invalidate the reviewed transaction, use separate refresh and install approvals with a new preflight between them. This form also requires a host that supports the preview’s polkit handoff. If the tracked shell prevents elevation ([#1984](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/1984)), report that restriction; do not bypass tracking or retry with a different executor.

Put the readable operation with the real package and version in `reason`. The approval view also shows the actual executable and quoted arguments, including both APT options. The helper passes those arguments directly to the selected executable; in this request `/bin/sh` interprets the fixed program. Submit the request through the same private stdin invocation shown above. This example uses illustrative package and release information; it does not authorize execution:

```json
{
  "execution": "administrator",
  "target": [{ "label": "Package", "value": "example-package 1:2.3-1" }],
  "reason": "Continue runs apt update && apt install example-package=1:2.3-1 as administrator. The install is skipped if the refresh fails. APT's usual install confirmation is answered by this approval.",
  "context": {
    "agent": "Release assistant",
    "task": "Upgrade example-package from its configured APT repository",
    "whatHappened": "This release adds CSV export. Its exact version, signed origin, and proposed package changes have been checked.",
    "completionEffect": "Refresh the configured APT indexes and, only if that succeeds, install example-package at 1:2.3-1."
  },
  "command": {
    "executable": "/bin/sh",
    "arguments": [
      "-c",
      "apt -o APT::Update::Error-Mode=any update && apt install --yes -- \"$1\"",
      "apt-upgrade",
      "example-package=1:2.3-1"
    ],
    "cwd": "/"
  }
}
```

Keep the shell program fixed. Pass the verified binary package name and full version as a single `PACKAGE=VERSION` argument, separate from the program (`apt-upgrade` is the shell's `$0`, and the operand is `$1`). Do not interpolate input into the shell program or add options, package patterns, or other operands. The refresh option makes APT return failure even on transient update errors; plain `apt update` can otherwise warn and continue with old indexes. The executor does not forward stdin, so `--yes` covers only APT's usual install confirmation for the reviewed transaction. It does not replace polkit, permit normally refused changes, or make interactive package configuration safe to run here. Do not use this form if a separate credential or interactive step is needed.

Keep diagnostics and independently authorized tasks out of this request, including separate credential steps. On cancellation or expiry, neither APT operation starts; do not retry or switch to a different prompt. On failure, report the failing stage if the observed output identifies it, the actionable error, and what is known about installation; do not dump logs or guess whether authorization or execution failed. If interrupted, check the actual system state before any further action. After reported completion, read back the package status and version without elevation, for example with `dpkg-query -W -f='${Status}\t${Version}\n' example-package`, and confirm the package is installed at the exact requested version. A zero exit alone is not proof of the requested upgrade.

### Application and Key Unlocks Without Elevation

Set `"execution": "current-user"` when the operation needs the invoking user's application credentials, not root. This applies to GPG signing, keyring access, and other explicitly selected native commands that use their normal credential UI; it is not a GPG-specific adapter.

For a release preview, start `context.whatHappened` with the user-visible feature or fix so the person can recognize it **before Continue**, without opening Details. Verify the description against the PR or release record; a version number, PR number, or merge status alone does not say what changed.

When available, supply the canonical GitHub PR URL separately in `context.pullRequestUrl`, not in the prose. For example, describe [omp-instance-control#115](https://github.com/klondikemarlen/omp-instance-control/pull/115) as “Resume the OMP conversation that created a pull request by giving `ompi work resume` its PR URL.” With that URL, the preview follows the description with **View PR #115**. Opening the link leaves the preview and its pending decision unchanged. When there is no PR URL, omit the field and no link appears.

Use `reason` to explain what **Continue** does now, separately from the release change: “Continue signs the prepared source package. It does not upload or install it.”

For source signing, identify the actual prepared package/version, signing key fingerprint, exact file paths, and intended effect before constructing the request. This illustrative request signs one file; replace the sample artifact paths and `SIGNING_KEY_FINGERPRINT` with verified values. It does not authorize signing by itself:

```json
{
  "execution": "current-user",
  "target": [
    { "label": "Package", "value": "example-package 1.2.3" },
    { "label": "Signing key", "value": "SIGNING_KEY_FINGERPRINT" }
  ],
  "reason": "Continue signs the prepared source archive. It does not upload or install the package. GPG may ask you to unlock your signing key; administrator access is not needed.",
  "context": {
    "agent": "Release assistant",
    "task": "Sign the reviewed example-package 1.2.3 source artifact",
    "whatHappened": "This example-package update lets users export their reports as CSV. Its source archive is ready to sign.",
    "completionEffect": "Create the named detached signature as the invoking user."
  },
  "command": {
    "executable": "/usr/bin/gpg",
    "arguments": [
      "--local-user",
      "SIGNING_KEY_FINGERPRINT",
      "--detach-sign",
      "--output",
      "/absolute/path/example-package_1.2.3.tar.xz.sig",
      "/absolute/path/example-package_1.2.3.tar.xz"
    ],
    "cwd": "/absolute/path"
  }
}
```

Use the existing GPG agent and native pinentry; never put a passphrase, PIN, token, or unlock secret in the request, command arguments, logs, screenshots, or chat. Do not use root plus `runuser` to reach the user's keyring. Do not copy keys, change ownership, or weaken authentication/cache settings to avoid a prompt. A cached unlock may mean no password window appears after **Continue**.

After successful execution, verify the signature against the intended public key and artifact, and check ownership independently. For Debian source signing, verify the actual `.dsc`/`.changes` signatures and source checksums with the project's documented verification command. Keep signing, upload, and installation separately authorized.

### One Preview per Credential Step

The caller must identify the intended credential steps before starting. If the task needs administrator authorization and then a separate signing-key unlock, submit an administrator request for the administrator operation, observe its result, then submit a distinct current-user request for signing. Each preview explains what that credential authorizes. Do not wrap both operations in one elevated script or present one preview as consent to unrelated password windows.

This is explicit composition, not universal interception of arbitrary child prompts. Commands with several known credential challenges must be decomposed at a supported boundary so each challenge has its own truthful preview. If they cannot be separated, do not launch them under a misleading one-step request; explain the unsupported boundary instead. An unexpected or opaque challenge is a reason to stop, not automatically retry.

### Request Contract

- `execution`: `"administrator"` or `"current-user"`. Omission retains administrator execution for existing requests. Set it explicitly for new requests; invalid supplied values are rejected. This selects execution identity, not which credential a child process may request.
- `terminal`: optional boolean, default `false`. `true` requires `"execution": "current-user"` and opens a local terminal after Continue.
- `target`: 1–20 ordered `{label, value}` objects. The first value is the resource title; additional entries remain visible. Labels allow up to 100 characters and values up to 2,000.
- `reason`: a causal explanation of why this authorized task needs the selected operation now, up to 2,000 characters. Explain access or credentials when relevant, but neither is required. Follow [Writing Useful Task Context](authorization-preview-reference.md#writing-useful-task-context); do not invent a prior failure or pending operation.
- `context`: required `agent` (500 characters), `task` (1,000), `whatHappened` (2,000), and `completionEffect` (2,000); optional `repository` (2,000) identifies the project.
- `context.pullRequestUrl`: optional canonical `https://github.com/OWNER/REPO/pull/NUMBER` URL (up to 2,000 characters, without query, fragment, or trailing slash). It is displayed as a **View PR #NUMBER** link outside Details. The link opens only on activation and does not approve the command, close the preview, or reset its approval deadline. Other URL shapes and schemes are rejected.
- `command`: absolute `executable`, explicit `arguments` array of at most 256 strings, and an absolute existing directory as `cwd`. Paths allow up to 4,096 characters; each argument up to 8,192. Empty arguments are preserved. Arguments are not a shell command string: expansion, substitution, and pipelines do not occur unless the explicitly selected executable itself interprets them.

Unknown fields, invalid UTF-8/JSON, oversized input, control characters in command strings, and directional overrides are rejected. The input limit is 65,536 bytes. Supplied text is displayed literally, not as markup. The immutable request snapshot is the source of both the display and execution; changing the caller's object cannot change an already displayed request.

## Results and Cancellation

One final JSON result is written to stdout. For direct execution, the command's stdout and stderr both stream to stderr. In terminal mode, the command uses the terminal for input and output, and only the child outcome reaches the result channel.

| Result                            | Meaning                                                                                                                        | CLI Exit   |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| `demo-completed`                  | Demo finished; nothing authenticated or executed.                                                                              | 0          |
| `command-completed`               | The selected executor returned zero; includes `exitCode` and `signal`.                                                         | 0          |
| `cancelled`                       | Cancel, Escape, or close before confirmation; no executor started.                                                             | 3          |
| `expired`                         | Approval deadline elapsed; no executor started.                                                                                | 4          |
| `authorization-or-command-failed` | Includes the observed exit/signal or launch error; authorization failure and command failure cannot reliably be distinguished. | 1          |
| `interrupted`                     | Includes `executionMayContinue`; interruption before execution starts runs nothing.                                            | 130 or 143 |
| `error`                           | Invalid request or unavailable native dialog; no execution starts.                                                             | 1 or 2     |

Do not retry authentication automatically or fall back to an unexplained terminal prompt. Once execution starts, interrupting the caller cannot guarantee that the command or its descendants stop or that their effects are undone. The preview has already closed after confirmation; an interrupted caller reports uncertainty rather than claiming rollback. Verify the requested effect separately: preview continuation is not authentication, a zero exit status is not signature verification, and signing is not uploading or installation.

### Hand Off a Failed Preview

- Report the observed stage, actionable error, and whether effects are ruled out, confirmed, or still possible. `authorization-or-command-failed` alone does not distinguish authorization failure from a command that ran and failed. For interruption or uncertain effects, give the exact read-only check or prerequisite that would resolve the uncertainty before offering a replay. Cancellation and expiry are not permission for another execution path.
- If the action is still authorized, the exact target is still valid, and the evidence establishes that manual execution is safe, give the operator one copyable command and its working directory. For a direct administrator operation, preserve the executable and literal arguments and use the system's supported manual elevation path. For example, on a host where the operator normally uses `sudo`, the harmless administrator identity check can be shown as `(cd / && sudo -- /usr/bin/id -u)`. If the approved action is a trusted project wrapper that already handles elevation, show that wrapper without adding `sudo`. Quote directory and arguments for the stated shell. If the manual environment cannot preserve a required execution constraint, name that prerequisite instead of offering an equivalent-looking command. Do not execute this fallback or retry it for the operator.
- Classify the failure and search the owning tracker before filing. For an actionable defect, use the existing [bug reporting workflow](../workflows/github-bug-reporting-workflow.md): reuse a covering issue, update it only with new evidence, and file one sanitized report only if warranted and authorized. Link the verified issue or comment, or state why no report was filed. An expected cancellation or expiry alone is not a defect.

## Trust Boundary

This is an informed handoff, not a sandbox. The caller remains responsible for truthful context, task authorization, and choosing one narrowly scoped credential step. Administrator execution passes the displayed executable and arguments to `pkexec` with the displayed working directory and a minimal environment (`PATH` and `LANG`). Current-user execution starts that executable directly with the invoking user's identity and inherited environment, preserving their home, keyring configuration, and desktop session. The request accepts no environment overrides or arbitrary target user.

The immutable request pins strings, not executable or target-file contents. It does not prevent filesystem races, inspect scripts, or limit an explicitly selected shell, interpreter, or package manager. A current-user command can itself request privileges; the helper does not inspect or intercept its child dialogs. Choose commands whose credential steps are understood, and split distinct steps rather than hiding them in a script. Existing OS/application authentication policy remains authoritative. Do not use this helper as a substitute for the specialized ownership and filesystem safeguards required by cleanup operations.
