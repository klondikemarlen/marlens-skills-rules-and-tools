# Email Workflow

Draft or revise professional email using the thread, draft, and context the user supplies. Return text for the sender to review and paste; do not access a mailbox, create drafts in an email client, or send email.

## Choose the Message Shape

- **Reply:** Return the body only by default. Open naturally from the last relevant message, using the supplied thread as evidence of what the recipient already knows and how the sender writes. Match the thread’s greeting and sign-off; do not add a new subject or a full signature unless requested.
- **First Contact:** Include a specific subject and enough standalone context to explain who is reaching out, why it matters to this recipient, and what they are being asked to do. Include an appropriate greeting and sign-off; use only sender details the user supplied.

If the sender says their email account adds the closing and name, end the draft after the last substantive paragraph. Do not infer that setup from a quoted message. Otherwise follow the sign-off default above, or include the requested closing when the draft needs to stand alone.

## Draft or Revise

1. Identify the recipient’s next action and what the sender will do afterward. In a revision, keep the sender’s meaning, voice, and existing commitments unless asked to change them. Omit diagnostic recaps and operational background the recipient already has unless a detail changes what they need to decide or do.
2. Separate confirmed facts from possibilities. Describe what may be true about the setup and what would confirm it, without implying who caused it or why. For example, “If that’s the case, could you compare the existing setup with the steps below?” Do not invent facts, UI details, or promises. If an essential detail is missing and a conditional draft would be misleading or unsafe, ask for that detail rather than guessing.
3. Preserve exact UI labels, paths, and values when known. State when to keep the existing setup and when to replace it. Put warnings about safety, downtime, timing, or coordination before the action they affect, with the required precaution. Leave out operational notes that change nothing for the recipient. Number steps when they must be followed in order, not by default.
4. Match the follow-up to what the sender needs:
   - **Optional Recovery:** If no check-in is needed, lead with the action to take if the symptom persists or returns, and invite a reply only if that action does not resolve it. Include only what the recipient needs to recognize the symptom, act, or escalate. For example: “If the warning reappears, choose **Retry**. If it still fails, reply here.” Do not ask unaffected recipients to reproduce the issue or ask for a success report.
   - **Confirmation Needed:** If the sender needs evidence or has promised to verify the result, ask for the specific confirmation and say what the sender will do next.
5. Return copy-ready text without editorial commentary unless requested. Check that the recipient can act without guessing and that the draft makes no unsupported claim or commitment.

## Sanitized Example: Technical Reply

The recipient already has the diagnostic logs. Saving a replacement restarts the service, so the recipient needs to schedule downtime before changing it. All labels and values below are fictional.

**Before**

> Hi,
>
> As noted above, the logs show three timeouts followed by a successful retry. If that’s how you set it up, please update the connection and let me know.
>
> Thanks,
> Alex

**After**

> Thanks for checking. The existing connection might already be using the right settings. Could you open **Settings → Connections** and check whether **Mode** is set to **Managed**?
>
> If it matches, keep the existing connection. If it doesn’t, schedule downtime before replacing it: clicking **Save** restarts the service. During the maintenance window:
>
> 1. Select **Replace**.
> 2. Set **Mode** to **Managed**.
> 3. Click **Save**.
>
> Could you let me know whether you kept or replaced the connection? I’ll verify the connection from my side once I hear back.
>
> Thanks,
> Alex
