# Make My Marriage · API contracts

**Version 1.0** · 29 December 2026 · REST over HTTPS · Next.js Route Handlers on Node.js  
**Status** · Proposed contract for implementation and manual testing  
**Inputs** · `Make_My_Marriage_PRD_v1.0.md`, `SYSTEM_DESIGN.md` and `DATABASE_DESIGN.md`  
**Machine-readable companion** · [openapi.yaml](openapi.yaml) · OpenAPI 3.1 · 117 operations across 87 paths

The pilot has one critical promise. If Rajesh changes his Wedding reply from five people to three, both organizers see eight confirmed people when they refresh. His other replies stay intact. A retry must produce the same result.

Start the pilot with the account, workspace, event, invitation, email and dashboard operations. The wider catalog covers all 15 product modules. Release labels identify when each route is needed.

| Task | Where to look |
| --- | --- |
| Connect the Next.js client and handle errors | [1. Protocol](#1-protocol) · [2. Permissions](#2-permissions) |
| Register, collaborate and manage ownership | [3. Accounts and workspace](#3-accounts-and-workspace) |
| Create ceremonies, assign guests and read totals | [4. Guest management](#4-guest-management) |
| Open a private link and revise an answer | [5. Guest replies](#5-guest-replies) |
| Preview, confirm and retry a send | [6. Invitations by email](#6-invitations-by-email) |
| Manage spending, vendors, tasks and imports | [7. Planning](#7-planning) |
| Publish a site and exchange files | [8. Website and media](#8-website-and-media) |
| Operate the platform | [9. Administration and scheduling](#9-administration-and-scheduling) |
| Test the implementation | [10. Manual acceptance](#10-manual-acceptance) · [11. Design notes](#11-design-notes) |

## 1. Protocol

**Base path.** Use `/api/v1` on the application origin. For local development the default is `http://localhost:3000/api/v1`. Catalog paths omit this prefix except for the two internal cron routes, which show their absolute paths. In OpenAPI the paths already include their prefixes. When importing, set the server to the application origin only.

**Payloads.** Use UTF-8 JSON unless a route specifies CSV or direct object storage. A success returns `data` and `requestId`. A failure returns `error` and `requestId`. Every response includes `X-Request-Id`. A `204` has no body. CSV downloads use `text/csv` and an attachment filename. A `202` confirms acceptance for processing. Inspect the status resource before reporting a completed batch.

**Names and input.** The catalog's input column names the body schema and query fields. A dash means no body. The success column gives the status and schema inside `data`. In field lists, `?` marks an optional key, `~` allows null, `[]` denotes an array and slashes separate enum choices. All unmarked body fields are required. The YAML defines the full field set for each operation, including the list schemas.

| Type | Wire rule |
| --- | --- |
| `id` | 24 lowercase hexadecimal characters. Serialize MongoDB ObjectIds as strings and use `id` for the returned primary key. |
| `time` and `day` | RFC 3339 instant with offset or Z, returned in UTC. Calendar dates use `YYYY-MM-DD`. Supply an IANA time zone such as `Asia/Kolkata`. |
| `int` and `pos` | Safe nonnegative and positive whole numbers respectively. Do not coerce fractional counts. |
| `money` | Positive INR decimal string with at most two fractional digits. Return integer paise and `INR`. |
| `str`, `text`, `bool` | Nonempty string, possibly empty string and JSON boolean respectively. Trim human-entered names, never passwords or tokens. |
| `revision` | Current version supplied by the server. For revisioned edits, include the version read before editing. The server advances it on a change. |

Validate paths, query strings and input with Zod. Reject unknown body fields and unsupported filter names. A PATCH sends only changed fields plus any required version. A missing field stays unchanged. Explicit null clears only a nullable field. PUT replaces the named value or set. DELETE requests have no JSON body.

**Lists.** All `…Page` results contain `items` and `page.nextCursor`. Default `limit=25`, range 1–100. Use the opaque `cursor` with the same scope and filters. Null means the end. Sort ties by ID. Use ascending start time for ceremonies, normalized name for guests and descending paid date for expenses. Time windows include `from` and exclude `to` for event instants. Expense calendar dates include both boundaries.

**Retries.** The rows marked “Key required” require `Idempotency-Key` of 1–128 characters. Generate it once per user action. Bind it to the authenticated actor, wedding, operation and normalized request fingerprint. On a same-key retry reauthorize, then return the original resource ID and result without repeating the write. Reject a changed payload under that key with `409 IDEMPOTENCY_CONFLICT`. A deliberate resend uses a new key and confirmation. Never automatically replay a link rotation, ownership transfer or destructive action after an ambiguous timeout. Reload the current state first.

**Cache policy.** Return `Cache-Control: private, no-store` for authenticated requests, guest sessions, private links, download tickets and previews. Public site reads must recheck publication. For the first release, use `no-store` there too. Serve public content through an explicit allowlist.

### Error handling

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Check the highlighted fields.",
    "fields": [
      {
        "path": "attendeeCount",
        "code": "POSITIVE_INTEGER",
        "message": "Include the primary invitee and enter at least one person."
      }
    ]
  },
  "requestId": "req_problem"
}
```

| HTTP | Stable example codes | Client action |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED`, `INVALID_CURSOR` | Show field errors and preserve valid input. |
| 401 | `SESSION_REQUIRED`, `SESSION_EXPIRED`, `INVALID_CREDENTIALS` | Sign in again or reopen the original link. |
| 403 | `FORBIDDEN`, `CSRF_INVALID` | Refresh protection state or stop the action. |
| 404 | `NOT_FOUND`, `LINK_UNAVAILABLE` | Use one neutral unavailable view for hidden, wrong-scope, revoked and nonexistent records. |
| 409 | `RSVP_VERSION_CONFLICT`, `RSVP_CLOSED`, `REVISION_CONFLICT`, `PREVIEW_CHANGED`, `OWNER_TRANSFER_REQUIRED`, `DEPENDENCIES_EXIST` | Fetch current state and resolve the cause before trying again. |
| 413 / 415 | `FILE_TOO_LARGE`, `UNSUPPORTED_MEDIA` | Replace only the rejected file. |
| 429 | `RATE_LIMITED` | Honor `Retry-After` in seconds. |
| 500 / 503 | `INTERNAL_ERROR`, `DEPENDENCY_UNAVAILABLE` | Keep the request ID. Retry only when safe. |

## 2. Permissions

| Label | Required authority |
| --- | --- |
| Open | No existing account or guest cookie. Link exchange and recovery still require their stated credentials. |
| User / Verified | Signed-in account / signed-in account with verified email. |
| Member / Org / Owner | Active member at any role / owner or co-organizer / owner only. |
| Target / Recovery | Verified recipient of this invitation or transfer / owner of the recoverable workspace. |
| Party / Reader / QR | Personal RSVP grant / private gallery grant / upload grant for exactly one ceremony. |
| Contributor / Viewer | Organizer or QR contributor / organizer or gallery reader. An upload grant never grants browse access. |
| Reporter / Admin / Cron | Member or gallery reader with access to the item / separate platform administrator / internal scheduler. |

**Browser authentication.** Call `GET /auth/csrf` before the first mutation. Return a session-bound or anonymous CSRF token and the corresponding browser cookie. Send `X-CSRF-Token` on every app POST, PUT, PATCH and DELETE. Validate the origin as well. Refresh the token after login or exchange. For an existing tab, the bootstrap route may be called again. Keep a consistent CSRF context for simultaneous guest and account sessions.

**Custom account session.** Login sets `__Host-mmm` with `Secure`, `HttpOnly`, `SameSite=Lax` and `Path=/` in production. Store only a digest in Atlas. Check account status, session expiry, authentication version, current membership and workspace state on each protected operation. Password changes and resets invalidate old sessions. A removed member's next request must fail.

**Isolation.** Derive wedding scope from the active membership or grant. Reject client-supplied tenant, actor and privilege fields. Resolve every referenced ID inside that scope. Return `403` for known role restrictions and `404` for inaccessible records. A platform administrator has no implicit wedding access. Family side affects reporting only.

**Private links.** Deliver secrets in the fragment of `/invite`, `/gallery` or `/upload`. The browser posts the secret to `/guest/exchange` and removes it from the address bar. Set an independent `__Host-mmm-invite`, `__Host-mmm-gallery` or `__Host-mmm-upload` cookie. Bind each exchange to the grant purpose, resource and version. Revalidate the grant on every use. In mixed sessions, the requested resource must be authorized by one complete scope. Never combine partial permissions. Do not log credentials, query secrets, fragments, contact details, message bodies or signed URLs.

## 3. Accounts and workspace

### Accounts and sign-in · Pilot

| Method and route | Access | Input | Success | Behavior |
| --- | --- | --- | --- | --- |
| `GET /auth/csrf` | Open | — | `200 Csrf` | Bootstrap a browser CSRF token |
| `POST /auth/register` | Open | `Register` | `202 Accepted` | Request registration and email verification |
| `POST /auth/verify` | Open | `Token` | `204` | Consume verification token |
| `POST /auth/resend-verification` | Open | `Email` | `202 Accepted` | Request a fresh verification email |
| `POST /auth/login` | Open | `Login` | `200 Session` | Create a session and rotate the cookie |
| `GET /auth/session` | User | — | `200 Session` | Read current identity and optional membership |
| `POST /auth/logout` | User | — | `204` | Revoke session and clear cookie |
| `POST /auth/forgot-password` | Open | `Email` | `202 Accepted` | Request recovery with a neutral response |
| `POST /auth/reset-password` | Open | `Reset` | `204` | Consume token and invalidate old sessions |
| `PATCH /account` | User | `Profile` | `200 Account` | Edit display name |
| `POST /account/change-password` | User | `PasswordChange` | `204` | Verify old password and revoke sessions |
| `POST /account/delete` | User | `Confirm` | `204` | Delete a non-owner account |

| Schema | Fields |
| --- | --- |
| `Register` | `displayName:str`, `email:email`, `password:secret` |
| `Login` | `email:email`, `password:secret` |
| `Session` | `account:Account`, `expiresAt:time`, `membership?:Member`, `csrfToken:str` |
| `Account` | `id:id`, `displayName:str`, `email:email`, `verified:bool` |
| `Reset` | `token:secret`, `newPassword:secret` |
| `PasswordChange` | `currentPassword:secret`, `newPassword:secret` |

Return the same neutral `202` for registration or recovery requests when an address already exists or is unknown. Reset and verification tokens are single-use and time-limited. Respond to invalid login with a generic `401`. A profile edit covers the display name. Any future email-change flow must verify the new address before replacing the current one.

### Wedding, members and ownership · Pilot

| Method and route | Access | Input | Success | Behavior |
| --- | --- | --- | --- | --- |
| `POST /wedding` | Verified | `WeddingInput` | `201 Wedding` | Create the sole workspace and owner |
| `GET /wedding` | Member | — | `200 Wedding` | Read active workspace details |
| `PATCH /wedding` | Org | `WeddingEdit` | `200 Wedding` | Edit details with revision check |
| `POST /wedding/deletion` | Owner | `Confirm` | `202 Removal` | Suspend access and start 30-day recovery |
| `GET /wedding/deletion` | Recovery | — | `200 Removal` | Check the recovery deadline |
| `POST /wedding/restore` | Recovery | `Confirm` | `200 Wedding` | Restore before the cutoff |
| `GET /members` | Member | — | `200 MemberPage` | List current members without credentials |
| `POST /members/invitations` | Owner | `InviteInput` | `201 Invite` | Invite a recipient by email |
| `GET /members/invitations` | Owner | — | `200 InvitePage` | Inspect workspace invitations |
| `DELETE /members/invitations/{id}` | Owner | — | `204` | Cancel a pending invitation |
| `POST /members/invitations/respond` | Target | `InviteAnswer` | `200 Resolution` | Accept or decline with the invite token |
| `PATCH /members/{id}` | Owner | `MemberEdit` | `200 Member` | Edit a non-owner role or reporting side |
| `DELETE /members/{id}` | Owner | — | `204` | Remove a non-owner and revoke workspace access |
| `POST /ownership-transfers` | Owner | `TransferInput` | `201 Transfer` | Nominate an existing eligible member |
| `GET /ownership-transfers` | Member | — | `200 TransferPage` | Show only requests involving the caller |
| `POST /ownership-transfers/{id}/respond` | Target | `Decision` | `200 Transfer` | Accept atomically or decline |
| `DELETE /ownership-transfers/{id}` | Owner | — | `204` | Cancel pending transfer |

| Schema | Fields |
| --- | --- |
| `WeddingInput` | `title:str`, `coupleNames:pair`, `weddingDate:day`, `timeZone:str`, `location:str`, `coverMediaId?:id`, `profileMediaIds?:id[]` |
| `InviteInput` | `email:email`, `role:CO_ORGANIZER/FAMILY_MEMBER`, `side?:BRIDE/GROOM` |
| `InviteAnswer` | `token:secret`, `decision:ACCEPT/DECLINE` |
| `Member` | `id:id`, `displayName:str`, `role:OWNER/CO_ORGANIZER/FAMILY_MEMBER`, `side?:BRIDE/GROOM`, `revision:int` |
| `TransferInput` | `toMembershipId:id`, `password:secret` |
| `Transfer` | `id:id`, `fromMembershipId:id`, `toMembershipId:id`, `status:PENDING/ACCEPTED/DECLINED/CANCELLED/EXPIRED`, `expiresAt:time` |

**Joining.** Create a wedding and owner together. One account may occupy one active wedding slot. A second join returns `409 ALREADY_A_MEMBER`. Require exactly two names in `coupleNames`. The verified account email must match the pending invitation. Declined, expired or cancelled invitations do not grant access. The ownership transfer route is the only way to promote an owner.

**Ownership.** A password-confirmed nomination leaves the current owner in charge until the target accepts. Acceptance changes both roles atomically. Protect against competing transfers. An owner who wants to delete their account must complete transfer first, including introducing a successor if they are the only member.

**Workspace closure.** Confirm the owner's password, return `202` with `purgeAt` 30 days ahead and block normal access, sends, publication and new private grants immediately. Reserve memberships. Only the recovery endpoints remain available for this workspace. Restore before the cutoff with the owner's password. Keep old links revoked, the site unpublished and mail cancelled. At the cutoff reject recovery and let maintenance finish deletion.

## 4. Guest management

### Ceremonies, parties and assignments · Pilot

| Method and route | Access | Input | Success | Behavior |
| --- | --- | --- | --- | --- |
| `GET /events` | Member | Query `from?, to?` | `200 EventPage` | List active ceremonies by start time |
| `POST /events` | Org | `EventInput` | `201 Event` | Add a suggested or custom ceremony |
| `GET /events/{id}` | Member | — | `200 Event` | Read one ceremony |
| `PATCH /events/{id}` | Org | `EventEdit` | `200 Event` | Edit schedule, venue or instructions |
| `GET /events/{id}/impact` | Org | — | `200 Impact` | Preview dependencies before removal |
| `DELETE /events/{id}` | Org | Impact header | `204` | Recheck impact and retire ceremony |
| `GET /guests` | Org | Query `q?, side?, category?, eventId?, reply?` | `200 GuestPage` | Filter primary contacts and event replies |
| `POST /guests` | Org | `GuestInput`, Key required | `201 Guest` | Create one party with assigned events |
| `GET /guests/{id}` | Org | — | `200 Guest` | Read one party and assignment IDs |
| `PATCH /guests/{id}` | Org | `GuestEdit` | `200 Guest` | Edit contact and invalidate stale send targets |
| `DELETE /guests/{id}` | Org | — | `204` | Remove party, revoke link and retire assignments |
| `PUT /guests/{id}/events` | Org | `Assignments` | `200 Guest` | Replace assignment set and keep unchanged replies |
| `GET /guests/{id}/replies` | Org | — | `200 ReplyPage` | Read the party's current per-event responses |
| `GET /dashboard` | Member | — | `200 Dashboard` | Return current role-filtered summaries on refresh |

| Schema | Fields |
| --- | --- |
| `EventInput` | `name:str`, `startsAt:time`, `endsAt:time`, `timeZone:str`, `venue:str`, `address:str`, `mapUrl?:url`, `description?:text`, `dressCode?:text`, `instructions?:text`, `youtubeUrl?:url` |
| `GuestInput` | `name:str`, `email?:email`, `phone?:str`, `side?:BRIDE/GROOM`, `category?:str`, `notes?:text`, `eventIds:id[]` |
| `Assignments` | `eventIds:id[]` |
| `Dashboard` | `weddingDate:day`, `daysRemaining:int`, `eventCount:int`, `upcoming:Event[]`, `primaryInvitees?:int`, `invitationsSent?:int`, `attendance?:Attendance[]`, `planning?:Planning` |
| `Attendance` | `eventId:id`, `name:str`, `invited:int`, `attending:int`, `declined:int`, `pending:int`, `people:int`, `coverage:coverage` |

Use the event's local zone for display. Reject an end earlier than the start and allow ceremonies with the same name or date. A valid YouTube Live URL is optional. Review `GET /events/{id}/impact` before deletion and send its `impactToken` in `X-Impact-Token`. Recheck dependencies when applying the delete. Require expenses and albums to be detached or moved first. Stale impact returns `409 PREVIEW_CHANGED`.

**Create Wedding ceremony**

`POST /api/v1/events`

```json
{
  "name": "Wedding",
  "startsAt": "2027-02-11T12:30:00Z",
  "endsAt": "2027-02-11T17:30:00Z",
  "timeZone": "Asia/Kolkata",
  "venue": "Lotus Hall",
  "address": "Dehradun, India"
}
```

**201 Created**

```json
{
  "data": {
    "id": "620000000000000000000002",
    "revision": 0,
    "name": "Wedding",
    "startsAt": "2027-02-11T12:30:00Z",
    "endsAt": "2027-02-11T17:30:00Z",
    "timeZone": "Asia/Kolkata",
    "venue": "Lotus Hall",
    "address": "Dehradun, India"
  },
  "requestId": "req_event"
}
```

In the next example Haldi and Reception already exist. The optional primary email is necessary only for email delivery. Do not merge contacts solely because they share an address or phone.

**Register a party**

`POST /api/v1/guests` with `Idempotency-Key: demo-req_party`

```json
{
  "name": "Rajesh Sharma",
  "email": "rajesh@example.com",
  "eventIds": [
    "620000000000000000000001",
    "620000000000000000000002",
    "620000000000000000000003"
  ]
}
```

**201 Created**

```json
{
  "data": {
    "id": "630000000000000000000001",
    "contactRevision": 0,
    "name": "Rajesh Sharma",
    "email": "rajesh@example.com",
    "eventIds": [
      "620000000000000000000001",
      "620000000000000000000002",
      "620000000000000000000003"
    ]
  },
  "requestId": "req_party"
}
```

**Assignments.** `PUT /guests/{id}/events` accepts the entire distinct `eventIds` array. An empty list removes all assignments. Preserve replies on unchanged assignments. Removed events disappear from the private page and totals immediately. A later reassignment starts pending with a fresh revision. For `reply` filtering, require `eventId`. Updating a destination increments `contactRevision` so queued messages cannot go to the wrong address.

**Dashboard.** Return fresh data on manual refresh. Organizers see the attendance and invitation counts. The proposed family view omits party counts and invitation metrics while allowing calendar and planning summaries. Count active primary contacts once. Count the first accepted invitation handoff once per party. Keep reminders, retries and copied links out of that metric.

## 5. Guest replies

### Personal links and RSVP · Pilot

| Method and route | Access | Input | Success | Behavior |
| --- | --- | --- | --- | --- |
| `POST /guests/{id}/invitation` | Org | `Deadline` | `201 PrivateLink` | Create the first personal link |
| `GET /guests/{id}/invitation` | Org | — | `200 Grant` | Read link status without its secret |
| `PATCH /guests/{id}/invitation` | Org | `Deadline` | `200 Grant` | Set the edit deadline |
| `POST /guests/{id}/invitation/copy` | Org | — | `200 PrivateLink` | Recover the current URL for manual sharing |
| `POST /guests/{id}/invitation/rotate` | Org | — | `200 PrivateLink` | Replace the secret and invalidate old exchanges |
| `DELETE /guests/{id}/invitation` | Org | — | `204` | Revoke the personal link |
| `POST /guest/exchange` | Open | `Exchange` | `200 GrantSession` | Exchange a purpose-specific link secret |
| `GET /guest/invitation` | Party | — | `200 Invitation` | Read only this party's assigned ceremonies |
| `PUT /guest/events/{eventId}/rsvp` | Party | `Rsvp` | `200 Reply` | Replace one answer at the expected revision |

| Schema | Fields |
| --- | --- |
| `Grant` | `id:id`, `version:pos`, `status:ACTIVE/REVOKED`, `replyDeadline?:time`, `expiresAt?:time` |
| `PrivateLink` | `url:url`, `grant:Grant` |
| `AssignedEvent` | `id:id`, `name:str`, `startsAt:time`, `endsAt:time`, `timeZone:str`, `venue:str`, `address:str`, `mapUrl?:url`, `description?:text`, `dressCode?:text`, `instructions?:text`, `youtubeUrl?:url`, `reply:Reply` |
| `Rsvp` | `status:ATTENDING/DECLINED`, `attendeeCount:int`, `revision:int` |
| `Reply` | `eventId:id`, `status:PENDING/ATTENDING/DECLINED`, `attendeeCount:int`, `revision:int`, `respondedAt:time~` |

A copied link does not send an email. Replacing a link invalidates the old secret and exchanges immediately. Keep saved replies on their existing assignments. A single party can hold different counts for Haldi, Wedding and Reception.

```mermaid
sequenceDiagram
    participant G as Guest browser
    participant A as Next.js API
    participant D as Atlas
    participant O as Organizer
    G->>A: Exchange a private invitation
    A->>D: Check grant scope and version
    A-->>G: Set scoped cookie
    G->>A: Read assigned events
    A-->>G: Current answers and revisions
    G->>A: Update Wedding at revision 1
    A->>D: Check deadline and replace one reply
    D-->>A: Saved at revision 2
    A-->>G: Return saved count
    O->>A: Refresh dashboard
    A-->>O: Return Wedding headcount of 8
```

**Exchange a personal link**

`POST /api/v1/guest/exchange`

```json
{
  "purpose": "INVITATION",
  "token": "fictional-private-value"
}
```

**200 Completed**

```json
{
  "data": {
    "purpose": "INVITATION",
    "expiresAt": "2027-01-11T07:50:00Z",
    "csrfToken": "fictional-csrf-value"
  },
  "requestId": "req_exchange"
}
```

Use the returned cookie to call `GET /guest/invitation`. The response contains `weddingTitle`, `primaryName`, `replyDeadline`, `canEdit` and `events`. Each entry contains its own `reply` with a revision. The guest sees neither the full roster nor unassigned public ceremonies.

**Correct one headcount**

`PUT /api/v1/guest/events/620000000000000000000002/rsvp`

```json
{
  "status": "ATTENDING",
  "attendeeCount": 3,
  "revision": 1
}
```

**200 Completed**

```json
{
  "data": {
    "eventId": "620000000000000000000002",
    "status": "ATTENDING",
    "attendeeCount": 3,
    "revision": 2,
    "respondedAt": "2027-01-11T07:30:00Z"
  },
  "requestId": "req_reply"
}
```

- Accept `ATTENDING` with a positive whole number including the primary invitee, or `DECLINED` with zero. Only an unanswered assignment is `PENDING`. The guest cannot submit that value.
- Derive guest and wedding from the invitation. Recheck grant, current assignment, server time and revision in the write transaction. Never create an assignment from an RSVP.
- An identical replay returns the stored answer without incrementing revision or changing the timestamp. A stale different answer gets the following `409` response. Show the latest answer before allowing a new edit.
- At the deadline, a valid invitation remains readable with `canEdit=false`. Writes return `409 RSVP_CLOSED`. A revoked link reveals nothing.

```json
{
  "error": {
    "code": "RSVP_VERSION_CONFLICT",
    "message": "This reply changed on another device. Refresh to see the latest answer.",
    "currentRevision": 2
  },
  "requestId": "req_problem"
}
```

## 6. Invitations by email

### Email invitations and reminders · Pilot

| Method and route | Access | Input | Success | Behavior |
| --- | --- | --- | --- | --- |
| `POST /email-batches/preview` | Org | `Selection` | `200 Preview` | Preview exact recipients without sending |
| `POST /email-batches` | Org | `BatchInput`, Key required | `202 Batch` | Confirm and queue one frozen selection |
| `GET /email-batches` | Org | — | `200 BatchPage` | Browse recent campaigns |
| `GET /email-batches/{id}` | Org | — | `200 Batch` | Read handoff progress |
| `GET /email-batches/{id}/recipients` | Org | Query `status?` | `200 RecipientPage` | Inspect recipient results |
| `POST /email-batches/{id}/continue` | Org | — | `202 Batch` | Process a bounded group of due jobs |
| `POST /email-batches/{id}/retry` | Org | `Retry` | `202 Batch` | Retry only selected confirmed failures |

| Schema | Fields |
| --- | --- |
| `Selection` | `kind:INVITATION/RESEND/REMINDER`, `message:str`, `eventId?:id`, `guestIds?:id[]`, `pendingOnly:bool` |
| `BatchInput` | `selection:Selection`, `previewToken:secret` |
| `Batch` | `id:id`, `status:PREPARING/READY/CLOSED/CANCELLED`, `selected:int`, `queued:int`, `processing:int`, `sent:int`, `failed:int`, `skipped:int`, `unknown:int` |
| `Recipient` | `guestId:id`, `status:PENDING/PROCESSING/RETRY_WAIT/SENT/FAILED/SKIPPED/UNKNOWN`, `reasonCode?:str`, `attempts:int`, `acceptedAt?:time` |

One workflow handles single and bulk sends. Set `guestIds` to the selected party IDs, or omit it to select all active parties matching the filter. Reject an explicit empty list. Set `pendingOnly=true` only for reminders. A pending-only reminder must include `eventId`. Preview before every send, even a resend. An account email never enters this guest workflow.

**Preview pending Haldi replies**

`POST /api/v1/email-batches/preview`

```json
{
  "kind": "REMINDER",
  "message": "Please confirm how many people will join us for Haldi.",
  "eventId": "620000000000000000000001",
  "pendingOnly": true
}
```

**200 Completed**

```json
{
  "data": {
    "previewToken": "demo-preview-1",
    "expiresAt": "2027-01-11T07:45:00Z",
    "selected": 1,
    "eligible": 1,
    "recipients": [
      {
        "guestId": "630000000000000000000002",
        "name": "Neha Gupta",
        "eligibility": "READY"
      }
    ]
  },
  "requestId": "req_preview"
}
```

Show the recipient list before confirmation. Separate missing and invalid addresses from a missing personal link. Bind the preview token to the organizer, workspace, normalized selection, template version and current candidate set. The sample uses a short-lived fictional token.

**Confirm the frozen selection**

`POST /api/v1/email-batches` with `Idempotency-Key: demo-req_queue`

```json
{
  "selection": {
    "kind": "REMINDER",
    "message": "Please confirm how many people will join us for Haldi.",
    "eventId": "620000000000000000000001",
    "pendingOnly": true
  },
  "previewToken": "demo-preview-1"
}
```

**202 Accepted for processing**

```json
{
  "data": {
    "id": "660000000000000000000001",
    "status": "READY",
    "selected": 1,
    "queued": 1,
    "processing": 0,
    "sent": 0,
    "skipped": 0,
    "failed": 0,
    "unknown": 0
  },
  "requestId": "req_queue"
}
```

| Situation | API behavior |
| --- | --- |
| Preview expired, changed contact or altered selection before confirmation | Return `409 PREVIEW_CHANGED` and require a new preview. No email is sent. |
| Another party becomes eligible after confirmation | Keep the approved audience unchanged. |
| Neha replies before the worker reaches her pending-only reminder | Mark `SKIPPED` with `ALREADY_REPLIED`. Recheck eligibility immediately before provider handoff. |
| One recipient has an invalid address | Skip that row with a reason. Other valid rows can proceed. Correcting an address requires new confirmation. |
| A worker sees a definite transient failure | Use `RETRY_WAIT` and a backoff. Move exhausted jobs to `FAILED`. Retry only eligible failed rows. |
| Provider may have accepted a timed-out request | Set `UNKNOWN` and reconcile. Never automatically resend an ambiguous outcome after provider duplicate protection expires. |

**Client status.** Refresh the batch and its recipient list on demand. `queued` includes `PENDING` and `RETRY_WAIT`. The six outcome counters together equal `selected` for a ready or closed batch. `SENT` means accepted by the provider. Delivery to the recipient's inbox is unconfirmed.

**Worker behavior.** Persist distinct recipient jobs in Atlas. Process a small first group during confirmation and lease the remaining jobs in bounded batches. The continuation route and Vercel Cron use the same processor. The worker checks sender permissions, active wedding, current contact, grant version, deadline and assignment before attempting a send. A manual continuation sends only due work. Use a stable provider key for the job. If Resend is selected, its key window is 24 hours. A daily run can occur after that window.

## 7. Planning

### Imports, spending, vendors and tasks · Planning

| Method and route | Access | Input | Success | Behavior |
| --- | --- | --- | --- | --- |
| `POST /guests/imports/preview` | Org | `CSV` | `200 ImportPreview` | Validate a CSV and flag likely duplicates |
| `POST /guests/imports/confirm` | Org | `ImportChoice`, Key required | `200 ImportResult` | Save only selected valid rows |
| `GET /guests/export` | Org | Query `q?, side?, category?, eventId?, reply?` | `200 CSV` | Export matching guests without secrets |
| `GET /expenses` | Member | Query `from?, to?, eventId?, vendorId?, category?, paidBy?` | `200 ExpensePage` | List recorded spending |
| `POST /expenses` | Member | `ExpenseInput`, Key required | `201 Expense` | Record one cost and paying family |
| `GET /expenses/{id}` | Member | — | `200 Expense` | Read shared expense details |
| `PATCH /expenses/{id}` | Member | `ExpenseEdit` | `200 Expense` | Family members can edit only their own entries |
| `DELETE /expenses/{id}` | Member | — | `204` | Family members can remove only their own entries |
| `GET /expenses/{id}/receipt` | Member | — | `200 Download` | Authorize receipt through the expense |
| `GET /expenses/summary` | Member | Query `from?, to?, eventId?, vendorId?, category?, paidBy?` | `200 Spending` | Group matching spending in paise |
| `GET /expenses/export` | Member | Query `from?, to?, eventId?, vendorId?, category?, paidBy?` | `200 CSV` | Export the same filtered records |
| `GET /vendors` | Member | Query `q?, category?, eventId?, status?` | `200 VendorPage` | Search saved businesses |
| `POST /vendors` | Org | `VendorInput` | `201 Vendor` | Save a vendor with event references |
| `GET /vendors/{id}` | Member | — | `200 Vendor` | Read saved vendor |
| `PATCH /vendors/{id}` | Org | `VendorEdit` | `200 Vendor` | Edit contact, assignments or booking status |
| `DELETE /vendors/{id}` | Org | — | `204` | Remove vendor and preserve historical spending |
| `GET /tasks` | Member | Query `scope?, eventId?, assigneeMembershipId?, status?` | `200 TaskPage` | Filter checklist |
| `POST /tasks` | Org | `TaskInput` | `201 Task` | Create a task from a suggestion or custom text |
| `PATCH /tasks/{id}` | Member | `TaskEdit` | `200 Task` | Family members may update only assigned task status |
| `DELETE /tasks/{id}` | Org | — | `204` | Remove a task |
| `GET /templates` | Org | Query `kind` | `200 TemplatesPublicPage` | List enabled templates for the selected feature |

| Schema | Fields |
| --- | --- |
| `ImportChoice` | `importId:str`, `rows:pos[]` |
| `ExpenseInput` | `title:str`, `amountInr:money`, `paidOn:day`, `category:str`, `paidBy:BRIDE/GROOM`, `eventId?:id`, `vendorId?:id`, `receiptMediaId?:id`, `notes?:text` |
| `Expense` | `id:id`, `revision:int`, `title:str`, `amountPaise:pos`, `currency:currency`, `paidOn:day`, `category:str`, `paidBy:BRIDE/GROOM`, `eventId?:id`, `vendorId?:id`, `receiptMediaId?:id`, `notes?:text`, `ownEntry:bool` |
| `Spending` | `currency:currency`, `totalPaise:int`, `families:Subtotal[]`, `events:Subtotal[]`, `vendors:Subtotal[]`, `categories:Subtotal[]` |
| `VendorInput` | `name:str`, `category:str`, `eventIds:id[]`, `status:SHORTLISTED/CONTACTED/BOOKED/REJECTED`, `phone?:str`, `email?:email`, `website?:url`, `address?:str`, `notes?:text`, `providerRef?:str` |
| `TaskInput` | `title:str`, `description?:text`, `category?:str`, `priority:LOW/NORMAL/HIGH`, `assigneeMembershipId?:id`, `eventId?:id`, `dueOn?:day`, `status:TODO/IN_PROGRESS/COMPLETED` |

### CSV import and export

Send UTF-8 `text/csv` with header `name,email,phone,side,category,notes,eventIds`. Require the name. Use a pipe-separated list of event IDs within the final cell. Quote cells containing commas or newlines. Parse them with a CSV library. Row numbers start at one for the first data row.

```csv
name,email,phone,side,category,notes,eventIds
Rajesh Sharma,rajesh@example.com,,BRIDE,Family,,620000000000000000000001|620000000000000000000002
Neha Gupta,neha@example.com,,GROOM,Friends,,620000000000000000000001
,missing-name@example.com,,BRIDE,Family,,620000000000000000000002
```

Preview returns a short-lived `importId`, expiry and row-specific issues. Stage the validated source privately, bind it to the actor and wedding and discard it after expiry. Confirm with `rows: [1, 2]` and the same import ID. Treat an explicit selection of a flagged possible duplicate as acknowledgment. Reject invalid rows and foreign events. Deduplicate retries by import and source row. Return `CREATED`, `REPLAYED` or `REJECTED` per row. Exports reuse the active filters, escape formula-like cells and omit private tokens and object keys.

### Spending and responsibilities

**Record photography**

`POST /api/v1/expenses` with `Idempotency-Key: demo-req_cost`

```json
{
  "title": "Photography",
  "category": "Photography",
  "paidBy": "BRIDE",
  "paidOn": "2027-02-12",
  "eventId": "620000000000000000000003",
  "amountInr": "50000.00"
}
```

**201 Created**

```json
{
  "data": {
    "id": "650000000000000000000003",
    "revision": 0,
    "title": "Photography",
    "category": "Photography",
    "paidBy": "BRIDE",
    "paidOn": "2027-02-12",
    "eventId": "620000000000000000000003",
    "amountPaise": 5000000,
    "currency": "INR",
    "ownEntry": true
  },
  "requestId": "req_cost"
}
```

Accept a decimal string for entry to avoid rounding money in the browser. Parse to integer paise, require a positive amount and reject more than two fractional places. Omit the receipt unless the referenced ready object belongs to the same wedding and is permitted for the caller. Never return the receipt through a gallery route.

- **Spending.** Both families can see all actual spending. A family member can correct or remove only records they created. Apply identical filters to listing, summary and export. Count each expense once even if both an event and vendor are present. Keep the historical label if the saved vendor is removed.
- **Vendors.** Use distinct event IDs and count a booked vendor once. Manual entry and editing work if the discovery service fails. An outage returns `503 DEPENDENCY_UNAVAILABLE` on discovery alone.
- **Tasks.** For family members, require the current assignee and allow only `revision` and `status` in a patch. Completing a task clears its overdue flag. Determine overdue status in the wedding time zone. Use the empty checklist prompt when the denominator is zero.

## 8. Website and media

### Website and YouTube links · Guest experience

| Method and route | Access | Input | Success | Behavior |
| --- | --- | --- | --- | --- |
| `GET /website` | Org | — | `200 Site` | Read draft and publication status |
| `PUT /website` | Org | `SiteEdit` | `200 Site` | Save a draft with revision zero on first use |
| `POST /website/preview` | Org | `Rev` | `200 PublicSite` | Render the selected draft privately |
| `POST /website/publish` | Org | `Rev` | `200 Site` | Publish the selected revision |
| `POST /website/unpublish` | Org | `Rev` | `200 Site` | Remove public access only |
| `GET /public/weddings/{slug}` | Open | — | `200 PublicSite` | Read allowlisted public content |

| Schema | Fields |
| --- | --- |
| `SiteEdit` | `revision:int`, `slug:slug`, `draft:SiteConfig` |
| `SiteConfig` | `templateKey:str`, `templateVersion:pos`, `primaryColor:theme`, `story:text`, `welcome:text`, `showCountdown:bool`, `eventIds:id[]`, `mediaIds:id[]` |
| `PublicSite` | `title:str`, `coupleNames:pair`, `weddingDate:day`, `templateKey:str`, `primaryColor:theme`, `welcome:text`, `story:text`, `showCountdown:bool`, `images:url[]`, `events:PublicEvent[]` |

Use `revision=0` when first creating a draft. On later saves require the last returned revision. Only published snapshots appear at `GET /public/weddings/{slug}`. Expose selected events, permitted display fields, approved site photos and published YouTube links. Public queries return no internal event IDs, contacts, guest lists, personal grants, album keys or QR links. Unpublish immediately returns the public route to `404`. Private invitations continue working.

### Albums, QR codes and downloads · Guest experience

| Method and route | Access | Input | Success | Behavior |
| --- | --- | --- | --- | --- |
| `GET /albums` | Org | Query `eventId?` | `200 AlbumPage` | List organizer albums |
| `POST /albums` | Org | `AlbumInput` | `201 Album` | Create an album for a ceremony |
| `PATCH /albums/{id}` | Org | `AlbumEdit` | `200 Album` | Rename, detach or reassign an album |
| `DELETE /albums/{id}` | Org | — | `204` | Remove an empty album |
| `POST /gallery/link` | Org | — | `201 PrivateLink` | Create gallery access |
| `POST /gallery/link/copy` | Org | — | `200 PrivateLink` | Copy active gallery URL |
| `POST /gallery/link/rotate` | Org | — | `200 PrivateLink` | Replace gallery URL |
| `DELETE /gallery/link` | Org | — | `204` | Revoke gallery access |
| `PUT /events/{id}/upload-link` | Org | `UploadScope` | `200 PrivateLink` | Enable or read the event QR destination |
| `POST /events/{id}/upload-link/rotate` | Org | — | `200 PrivateLink` | Replace the event QR destination |
| `DELETE /events/{id}/upload-link` | Org | — | `204` | Disable event contributions |
| `GET /guest/upload` | QR | — | `200 UploadRules` | Show fixed ceremony and upload rules |
| `GET /guest/albums` | Reader | — | `200 AlbumPage` | Browse active albums |
| `GET /albums/{id}/photos` | Viewer | — | `200 FilePage` | List ready gallery photographs only |
| `POST /photos/{id}/download` | Viewer | — | `200 Download` | Issue a temporary GET URL for one photo |
| `DELETE /photos/{id}` | Org | — | `204` | Hide a photo and schedule object cleanup |

**Albums.** Reassign or detach before deleting a ceremony. Detaching disables the old QR destination. QR creation requires an active album belonging to that ceremony. PUT with the current album returns its current link. Changing the album invalidates the previous grant. The organizer UI renders the returned URL as a printable QR code.

**Link boundaries.** A gallery holder may browse and download. A QR holder may upload only to the assigned ceremony. A copied private link grants its current scope to whoever receives it. Warn the organizer before copying. Revocation prevents future authorization. It cannot recall downloaded files or immediately cancel an already issued signed storage URL.

### Private file transfers · Planning

| Method and route | Access | Input | Success | Behavior |
| --- | --- | --- | --- | --- |
| `POST /uploads` | Contributor | `UploadInput` | `201 UploadTicket` | Reserve one upload and issue a temporary PUT URL |
| `POST /uploads/{id}/complete` | Contributor | — | `200 File` | Validate staged content and finalize once |

| Schema | Fields |
| --- | --- |
| `UploadRules` | `eventName:str`, `allowedTypes:str[]`, `maxFileBytes:pos`, `maxSelection:pos`, `expiresAt:time` |
| `UploadInput` | `kind:GALLERY/RECEIPT/PROFILE/SITE`, `mimeType:str`, `sizeBytes:pos`, `albumId?:id` |
| `UploadTicket` | `uploadId:id`, `putUrl:url`, `contentType:str`, `expiresAt:time` |
| `File` | `id:id`, `kind:GALLERY/RECEIPT/PROFILE/SITE`, `state:READY`, `mimeType:str`, `sizeBytes:pos`, `albumId?:id`, `expiresAt?:time` |
| `Download` | `url:url`, `expiresAt:time` |

### One file per reservation

The planning release enables receipt uploads. Gallery and QR authority apply when the guest experience ships. The client first exchanges the event secret and reads `GET /guest/upload`. Display the accepted types, size, count and event before file selection. A QR holder sends only `kind=GALLERY` and file metadata. The server resolves the destination. Organizers specify `albumId` for gallery uploads. Validate other kinds separately.

**Reserve a QR upload**

`POST /api/v1/uploads`

```json
{
  "kind": "GALLERY",
  "mimeType": "image/jpeg",
  "sizeBytes": 2451000
}
```

**201 Created**

```json
{
  "data": {
    "uploadId": "680000000000000000000001",
    "putUrl": "https://storage.example.com/staging/demo?signature=fictional",
    "contentType": "image/jpeg",
    "expiresAt": "2027-02-10T04:40:00Z"
  },
  "requestId": "req_put"
}
```

1. Send one PUT of the raw file to the returned `putUrl` using its exact `Content-Type`. Send no application cookie, CSRF header or storage API credential to R2. A successful PUT alone does not publish the photo.
2. Call completion on the application origin with the original scope. The server validates actual type, size, decodability, storage budget, grant version and event again. Reject a disabled QR even when the direct PUT already succeeded.
3. A verified file appears immediately without manual approval. Retrying completion returns the same file. A failed file does not roll back its successful neighbors. Release failed reservations and remove abandoned staging objects.
4. Gallery access ends at the configured cutoff even if physical cleanup is delayed. The example illustrates six months after the wedding. Twelve months is the other proposed interval. Receipts and website images follow separate retention rules.

**Finalize one photo**

`POST /api/v1/uploads/680000000000000000000001/complete`

**200 Completed**

```json
{
  "data": {
    "id": "680000000000000000000001",
    "kind": "GALLERY",
    "state": "READY",
    "mimeType": "image/jpeg",
    "sizeBytes": 2451000,
    "albumId": "670000000000000000000001",
    "expiresAt": "2027-08-10T18:30:00Z"
  },
  "requestId": "req_ready"
}
```

`POST /photos/{id}/download` returns a short-lived URL for the authorized object. Use the same authorized photo route to retrieve an image for display. Files no longer available in the gallery must fail before a new URL is issued.

## 9. Administration and scheduling

### Discovery and platform administration · Discovery and admin

| Method and route | Access | Input | Success | Behavior |
| --- | --- | --- | --- | --- |
| `GET /discovery/vendors` | Org | Query `area, category?, q?` | `200 DiscoveryPage` | Query nearby businesses |
| `POST /reports` | Reporter | `ReportInput` | `201 Report` | Report accessible content |
| `GET /admin/accounts` | Admin | — | `200 AdminAccountPage` | Review account metadata |
| `PATCH /admin/accounts/{id}` | Admin | `AdminState` | `200 AdminAccount` | Disable or reactivate an account |
| `GET /admin/weddings` | Admin | — | `200 WorkspaceMetaPage` | Review workspace metadata and storage |
| `GET /admin/reports` | Admin | Query `state?` | `200 ReportPage` | Review reports |
| `GET /admin/reports/{id}/target` | Admin | — | `200 ReportedItem` | Inspect only the reported item on an open case |
| `POST /admin/reports/{id}/resolve` | Admin | `Moderate` | `200 Report` | Record moderation result |
| `GET /admin/templates` | Admin | — | `200 TemplatePage` | Inspect versioned templates |
| `POST /admin/templates` | Admin | `Template` | `201 Template` | Add a template version |
| `PATCH /admin/templates/{kind}/{key}/{version}` | Admin | `Enable` | `200 Template` | Enable or retire one template version |

Validate the reported item against the caller's actual scope. A gallery reader may report a visible photo. A platform moderator can inspect only the item named in an open report. Return `404` when resolved or unrelated. An account disable invalidates existing sessions. Record sensitive operations with actor, target, outcome and time. Keep ordinary application logs free of request bodies, secrets, signed URLs and personal contact details.

### Internal scheduler · Pilot

| Method and route | Access | Input | Success | Behavior |
| --- | --- | --- | --- | --- |
| `GET /api/cron/email` | Cron | — | `200 Run` | Resume due mail jobs |
| `GET /api/cron/maintenance` | Cron | — | `200 Run` | Reconcile expired grants, files and workspace purges |

Both paths above are **absolute**. They are internal Vercel Cron hooks, outside `/api/v1`. Require `Authorization: Bearer <CRON_SECRET>` and reject missing or mismatched secrets. A browser session or admin role cannot substitute. These scheduler-specific GET handlers trigger work, so exclude them from page links, prefetch and caches. All GET operations under `/api/v1` are reads.

Claim a run lease, process a bounded amount and reuse durable state on the next invocation. A duplicate invocation must not start a second owner of the same job. Return a run ID, processed and failed counts and `remaining`. The email route resumes approved work only. Maintenance removes expired reservations and gallery files and resumes due purges. An interrupted purge must tolerate missing objects.

## 10. Manual acceptance

Import [openapi.yaml](openapi.yaml) into an OpenAPI-capable client and set a local or isolated test origin. Use fictional contacts and captured mail. Keep distinct cookie jars for the owner, co-organizer, another wedding and each guest. Store current IDs and revisions from responses. The examples use fixed illustrative IDs, not preexisting records.

### Six-step pilot

| Step | Exercise | Expected evidence |
| --- | --- | --- |
| 1 | Register and verify two accounts. Create wedding A and accept an invitation for its co-organizer. Try access from wedding B. | A's members see the same ceremonies. B cannot read or mutate A. An account already in B cannot join A. |
| 2 | Create Haldi, Wedding and Reception. Assign Rajesh and Neha to all three. Assign Amit only to Wedding and Reception. | Three parties and eight active assignments. Amit's invitation does not show Haldi. |
| 3 | Create links, preview invitations and confirm once. Replay the same key. | One batch and one job per party. A copy action does not increment sent count. |
| 4 | Submit the replies below. Correct Rajesh's Wedding count and replay. | Initial people totals are 2, 10 and 4. They become 2, 8 and 4. A stale conflicting update returns `409`. |
| 5 | Preview pending Haldi recipients. Send once. In another run, let Neha reply while the job is queued. | Only Neha qualifies. In the second run her pending-only reminder is skipped. |
| 6 | Rotate one invitation, then remove a member while their tab stays open. | Old link and exchange stop working. Replacement preserves answers. The member's next protected request fails. |

| Primary invitee | Haldi | Wedding | Reception |
| --- | --- | --- | --- |
| Rajesh Sharma | 2 | 5 | 4 |
| Neha Gupta | Pending | 3 | Declined |
| Amit Verma | Uninvited | 2 | Pending |

Coverage is a fraction from 0 to 1. Divide attending plus declined parties by assigned parties. Return null for an empty event. After the correction, the Wedding entry inside `data.attendance` should be as follows.

```json
{
  "eventId": "620000000000000000000002",
  "name": "Wedding",
  "invited": 3,
  "attending": 3,
  "declined": 0,
  "pending": 0,
  "people": 8,
  "coverage": 1
}
```

**Pilot gate.** All six scenarios must pass before use with a real family. Block release on cross-wedding exposure, lost replies, incorrect totals or mail sent to an unintended party. Require a separate restore drill before accepting real data.

### Additional checks by release

| PRD coverage | Manual verification |
| --- | --- |
| AC-01–03 | Race two memberships. Change family side without elevating permissions. Decline a workspace invitation and try to reuse it. |
| AC-04–07 | Remove only Reception, protect linked expenses and albums, then confirm the two valid CSV rows twice. |
| AC-08–11 | Save one event while another stays pending. Test the deadline, revoked link and mixed email batch. Retry only failures. |
| AC-12–13 | Enter venue ₹2,00,000 and photography ₹50,000 for Bride, catering ₹1,50,000 and decoration ₹75,000 for Groom. Verify ₹4,75,000 overall and ₹1,25,000 for Reception containing photography and decoration. Remove the vendor and simulate discovery failure. |
| AC-14–16 | Verify the correction above, zero assignments and 3 of 4 tasks completed. Verify no overdue warning after completion. |
| AC-17–18 | Inspect public fields, unpublish, then test a private invitation. Upload two valid and one invalid Haldi file. Delete one accepted photo and verify only one remains. |

Also exercise ownership transfer failure, restoration just before the 30-day cutoff, simultaneous upload completion, disabled QR during transfer, duplicate cron calls and account reset replay. Test RSVP and upload at a 360 px viewport with keyboard navigation and visible errors.

## 11. Design notes

**Contract choices.** The API paths extend the routes in the system design. Proposed details include the cookie names for guest scopes, CSRF bootstrap, cursor defaults, 128-character key limit, proof of impact for event removal, short-lived preview tokens and separate decimal-input and paise-output formats. These details can be revised before the first client ships.

**Storage implications.** Guest, expense and batch create keys map to existing unique fields. The API additionally needs private temporary import staging and a stable import identifier. Use an expiring private object and bind the identifier to the actor and wedding. Replay confirmed rows through the existing guest create keys. Persist enough information to recover the original result on retries without storing raw tokens. The proposed role matrix applies throughout.

**Compatibility.** Add optional fields and new resources within v1. For incompatible field names, units, meaning or authorization changes, define the migration and version boundary before changing clients. Treat the Markdown behavior and the YAML shapes as a pair. Review both when changing a route.

### Technical references

- [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html) and [OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.1.html)
- [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) and [CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [Cloudflare R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/), [Vercel Cron behavior](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs) and [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys)
