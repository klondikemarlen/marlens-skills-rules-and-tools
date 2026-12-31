# Ubuntu Bug Reporting Workflow

## Intent

**WHY this workflow exists:** A reboot can separate a live Ubuntu failure from its shutdown evidence. An interrupted submission can also leave a report on [Launchpad](https://bugs.launchpad.net/ubuntu) without a visible confirmation.

**WHAT this workflow produces:** A private, sanitized draft with a next step or a verified link to the saved Ubuntu report or comment.

**Decision Rules:**

- Match the affected build, hardware and failure before choosing a new report or a recurrence. Follow the shared [version and privacy guidance](github-bug-reporting-workflow.md#intent), not GitHub's filing steps.
- Investigation or drafting does not authorize posting, uploading diagnostics, changing packages, or rebooting. Check the saved result before retrying a write.

## Identify the Affected Build and Report

1. Record the impact, steps, expected and observed behavior, time zone, relevant hardware model and Ubuntu release (`/etc/os-release`). For a kernel problem record `uname -r` and `cat /proc/version_signature` when available. Distinguish the running build from a newly installed update. For an application compare its running version with the installed package.
2. Identify the installed binary package (`dpkg-query -S /path/to/program` for a packaged executable). Run `dpkg-query -W -f='${Package} ${Version} ${source:Package} ${source:Version}\n' PACKAGE` with that package name. For the kernel check `linux-image-$(uname -r)` and the corresponding modules package. A signed image can name a signing wrapper; use the kernel build and Apport's proposed source to check the likely owner. Don't assume every kernel is Ubuntu's generic `linux` build. Flag uncertainty, including third-party packages.
3. Check any supplied bug and search Launchpad, including closed reports, by Ubuntu source package, device and distinctive failure text. Compare hardware, affected builds, sequence and recovery. Add new evidence to the same failure, not a duplicate. If only the symptom matches, explain the mismatch or missing evidence before choosing a target. Keep last known good and first observed bad builds separate from an unproven cause.

## Save Before Shutdown or Authentication

While the problem is live, save a private working note on persistent storage outside the checkout, not in `/tmp`. For example, run `umask 077; mktemp "$HOME/ubuntu-bug.XXXXXXXX"` in a subshell and write to the returned file. Give the user its path before any reboot. Keep the target URL, build, incident time, boot ID (`cat /proc/sys/kernel/random/boot_id`), posting status and any pending checks in the private note, separate from the paste-ready draft. Never include credentials or authorization links.

Separate **observations**, **journal evidence** and **hypotheses** in the draft. Review only relevant lines, removing names, hostnames, serials, addresses, private paths and secrets. After restart use `journalctl --list-boots` to match the saved ID and timestamps, then `journalctl -b BOOT_ID --since 'START' --until 'END'` with the actual ID and incident window. Add `-k` for kernel messages; check shutdown service messages separately. Don't assume `-1` after multiple boots. If logs are unavailable or end abruptly, record that gap rather than inferring a cause.

For example, in [Ubuntu bug 2133832, comment 4](https://bugs.launchpad.net/ubuntu/+source/linux/+bug/2133832/comments/4), the user observed a touchpad failure and a shutdown hang. The journal showed the reset process survived SIGKILL. That does not show it caused the hang.

## File or Update Once

Before any write, confirm the destination, approved content and account. On resume or after an uncertain submission, read the live report and latest comments **before retrying**. Match author, incident, build and text. If already present, don't repost. If uncertain, leave the write unconfirmed.

- **New report:** With authorization, run `ubuntu-bug PACKAGE` using the affected installed binary package, or `ubuntu-bug linux` for the running Ubuntu kernel. Review the destination and collected details **before approving Send in Apport**. Data can leave the machine before the Launchpad form opens. If you cannot review or safely exclude sensitive details, stop before sending. Check suggested duplicates before submitting the form.
- **Offline collection:** Check `ubuntu-bug --help` on the affected system. In a new private directory, use `ubuntu-bug --save report.apport PACKAGE`. Keep this potentially sensitive bundle separate from the sanitized draft. Reopen with `ubuntu-bug ./report.apport` and apply the same upload review. Keep the suffix: Ubuntu Apport 2.34.1 accepts arbitrary save names but recognizes report arguments by `.apport` or `.crash` (`apport/ui.py`, argument parsing). Its save branch writes locally; the interactive branch calls `file_report` on approval to upload before opening the web page.
- **Recurrence:** Confirm the exact bug and permission to comment. Post only the new comparison and reviewed evidence. Adding diagnostics with `apport-collect BUG_NUMBER` is a separate upload, not a prerequisite for commenting. Don't run it without specific approval and a safe opportunity to review what will be shared.
- **Access:** Prefer the user's signed-in browser or an existing authorized Launchpad client with the narrowest sufficient access. Let the user sign in or approve temporary access on Launchpad. Never request passwords, cookies or tokens in chat or log them. Without a display, have the user open the canonical bug page in their desktop browser, verify the account and paste the draft into the comment form. For Apport's new-report handoff, have them open the private continuation URL directly from their local session, not through chat. Confirm the intended page actually appeared; launcher exit status is not proof.

## Output Contract

After a write, reload and compare the saved report or comment with the intended text and target. Return the canonical bug URL or the specific comment permalink. If blocked, give the private draft path, what remains unposted or unverified, and the exact next action. A draft, browser handoff or upload alone is not filing confirmation.
