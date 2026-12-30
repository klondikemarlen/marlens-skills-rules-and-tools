# Policy Template

Use for explicit authorization decisions.

In existing class-based policies, construct delegated policies through a private domain-named method on the calling policy, then invoke the permission check from its action. Follow [Delegated Policy Construction](../../../references/express-light-rail-backend-concepts-reference.md#delegated-policy-construction) for the before/after example; preserve user, record, timing, and result without caching or a factory layer. This does not require converting the function template below to a class.

## Independent Permission Decisions

State short guards in each action when the permissions can change independently. In this example, `canUpdateProject()` and `canDestroyProject()` both allow the owner and deny everyone else. `canDestroyProject()` checks ownership itself so a later change to who can update the project does not also change who can delete it. When replacing a shortcut in an existing policy, keep each action's current guards and default-deny behavior.

Ask whether a change to one permission is supposed to change the other. If the guards merely match today, keep them in the policies or actions that own the decisions. Leave trivial guards inline; in an existing class-based policy, use a named private predicate when a check's details would obscure the public action. Here, `create()` states who may create a project note, and `isAccessibleBy()` owns the required association check and the membership test.

```ts
export class ProjectNotesPolicy {
  constructor(
    private readonly user: User,
    private readonly record: ProjectRecord
  ) {}

  create(): boolean {
    return this.isAccessibleBy(this.user.id)
  }

  private isAccessibleBy(userId: number): boolean {
    const { memberships } = this.record
    if (!memberships) {
      throw new Error("Expected project memberships to be preloaded")
    }

    return memberships.some((membership) => membership.userId === userId)
  }
}

type User = {
  id: number
}

type ProjectRecord = {
  memberships?: {
    userId: number
  }[]
}

export default ProjectNotesPolicy
```

The caller loads `memberships`; the policy does not fetch them. An unloaded association throws, while a loaded collection without a matching member (including `[]`) returns `false`. Preserve that distinction and the existing guard order when extracting a predicate. Use the project's existing policy base and preload error where applicable.

If `ProjectAttachmentsPolicy.create()` happens to use the same membership check today, don't make `ProjectNotesPolicy.isAccessibleBy()` public just so the sibling can call it. Keep the check local to each decision so changing note permissions doesn't accidentally change attachment permissions. Share behavior only when the domain calls for it:

- **Deliberate delegation:** When another permission is an explicit prerequisite, such as a child resource requiring access to its parent, keep and document the delegation.
- **Shared invariant:** Use a well-named shared predicate when the same domain fact must change in lockstep for all callers. Each action still decides how that fact affects permission.
- **Domain base class:** Inherit behavior when it belongs to a meaningful common policy type. Don't invent a base class solely to avoid repeating a check.

## Alternative Allow Paths for One Action

Keep mandatory denials and prerequisites first. For example, reject a suspended account before checking an existing independent administrator grant, then check ownership and otherwise deny. Prefer that broad-to-narrow order only when observable behavior is unchanged. Don't add an administrator exception.

When the action decides between grants, make the last grant explicit too: use `if (isProjectMember()) return true` followed by `return false`, not `return isProjectMember()`. An action that only forwards another policy's decision can return it directly. This pattern doesn't govern scopes, allowlists or ordinary predicates.

For a note with just two grants, repeat a cheap, pure membership predicate so each guard states the complete grant:

```ts
export function canUpdateProjectNote(userId: string, note: ProjectNote): boolean {
  if (note.authorId === userId && note.project.memberIds.has(userId)) {
    return true
  }

  if (note.editorId === userId && note.project.memberIds.has(userId)) {
    return true
  }

  return false
}

type ProjectNote = {
  project: { memberIds: ReadonlySet<string> }
  authorId: string
  editorId: string | null
}
```

Neither role matches? Membership isn't checked. Name and reuse a result when repeating the check is expensive or unsafe, preserving required timing and evaluation order.

## State-Dependent Writes

Use trusted effective state from the loaded record or parent, never state proposed in the request body. Keep one resource policy when state only enables or disables one set of grants. For work-item comments, the policy can use a private `isEditable()` predicate (`this.record.workItem?.effectiveState === "editable"`):

| Comment Policy Method            | Editable Work Item     | Locked, Unknown, or Missing State |
| -------------------------------- | ---------------------- | --------------------------------- |
| `create()`                       | Allow contributors     | Deny                              |
| `update()`                       | Allow the author       | Deny                              |
| `permittedAttributesForCreate()` | `["body", "category"]` | `[]`                              |
| `permittedAttributesForUpdate()` | `["body"]`             | `[]`                              |

Each action checks editability and its actor grant. The allowlists check editability but don't repeat the actor grants; they describe input for callers who pass the action. A deny-only case does not need its own policy class.

Use dispatch when multiple recognized states have materially different grants or writable fields. For example, if comment moderation gains its own permission set, use `EditableCommentPolicy` and `ModerationCommentPolicy` over a shared `ReadOnlyCommentPolicy`:

| State Policy Method              | Shared Read-Only Policy                                          | Editable Override      | Moderation Override  |
| -------------------------------- | ---------------------------------------------------------------- | ---------------------- | -------------------- |
| `show()`                         | Allow actors with access to the work item; deny if it is missing | Inherit                | Inherit              |
| `create()`                       | Deny                                                             | Allow contributors     | Inherit              |
| `update()`                       | Deny                                                             | Allow the author       | Allow moderators     |
| `permittedAttributesForCreate()` | `[]`                                                             | `["body", "category"]` | Inherit              |
| `permittedAttributesForUpdate()` | `[]`                                                             | `["body"]`             | `["moderationNote"]` |

The outer resource policy selects one member policy from trusted effective state: editable, moderation, or the read-only default (including locked, unknown, or missing state). It forwards `show()`, `create()`, `update()`, and both allowlists to that policy with the same user and record; it makes no access decisions of its own. A recordless collection entry point forwards `applyScope()` directly to the shared scope implementation on `ReadOnlyCommentPolicy`, without selecting a record state. Put shared decisions there and override only decisions that vary.

Ordinary writes must not accept state transitions in their allowlists. For a dedicated transition such as closing the work item, the policy authorizes the actor and the service validates the transition.

## Template

```ts
export function canReadProject(userId: string, project: ProjectLike) {
  if (project.ownerId === userId) return true

  return false
}

export function canCreateProject(userId: string) {
  return Boolean(userId)
}

export function canUpdateProject(userId: string, project: ProjectLike) {
  if (project.ownerId === userId) {
    return true
  }

  return false
}

export function canDestroyProject(userId: string, project: ProjectLike) {
  if (project.ownerId === userId) {
    return true
  }

  return false
}

type ProjectLike = {
  ownerId: string
}
```

## Checklist

- [ ] Default is deny, not allow.
- [ ] Policy functions are pure and do not mutate data.
- [ ] Controller/service calls policy before sensitive reads and writes.
- [ ] Field-level permitted attributes are defined when create/update allow different fields.
