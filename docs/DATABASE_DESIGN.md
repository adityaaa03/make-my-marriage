# Make My Marriage · Database design

**Version 1.0** · 28 December 2026 · MongoDB Atlas · Mongoose · TypeScript  
**Design inputs** · `Make_My_Marriage_PRD_v1.0.md` and `SYSTEM_DESIGN.md` v1.0  
**Status** · Implementation specification for the pilot and later releases

The most important record in this database is **one party's assignment to one ceremony**. It holds the current RSVP. When Rajesh changes his Wedding count from five to three, the application replaces one number. The Wedding total falls from ten to eight. His Haldi and Reception counts stay the same.

| If you are building… | Start with |
| --- | --- |
| The first database migration | [1. Storage conventions](#1-storage-conventions) · [2. Relationships](#2-relationships) |
| Registration and family collaboration | [3. Accounts and membership](#3-accounts-and-membership) |
| Guest management and event replies | [4. Invitations and attendance](#4-invitations-and-attendance) · [5. Mongoose implementation](#5-mongoose-implementation) |
| Dashboard totals | [6. Attendance queries](#6-attendance-queries) |
| Invitations, reminders and retries | [7. Email processing](#7-email-processing) |
| Expenses, vendors and tasks | [8. Planning records](#8-planning-records) |
| Website, gallery and QR uploads | [9. Publishing and media](#9-publishing-and-media) |
| Operational controls | [10. Administration and lifecycle](#10-administration-and-lifecycle) · [11. Deployment and verification](#11-deployment-and-verification) |
| Implementation references | [12. Technical references](#12-technical-references) |

## 1. Storage conventions

Use a shared `mmm_dev` database for fictional development data and a separate `mmm_prod` database for production. Each environment has its own credentials, R2 bucket and encryption keys. A single Next.js application on Node.js owns the Mongoose models. Browsers never connect to Atlas.

### Collection rollout

Create only the collections needed for the features being deployed. The proposed design has **16 pilot collections** and **8 later collections**. No separate aggregate counters, RSVP history store or message broker is needed for the pilot.

| Release | Collections introduced |
| --- | --- |
| Pilot · identity | `users`, `sessions`, `account_tokens`, `rate_limits` |
| Pilot · workspace | `weddings`, `memberships`, `member_invites`, `ownership_transfers` |
| Pilot · attendance | `events`, `guests`, `event_assignments`, `access_grants` |
| Pilot · delivery and operations | `email_batches`, `email_jobs`, `action_records`, `job_runs` |
| Planning | `expenses`, `vendors`, `tasks`, `media` for receipts and other private files |
| Guest experience | `websites`, `albums`, with gallery support added to `media` |
| Discovery and administration | `reports`, `templates`. Discovery uses the existing `vendors` collection. |

`rate_limits`, `reports` and `templates` are proposed supporting collections. If the pilot includes uploaded wedding cover images, move `media` into the pilot. The release sequence preserves the same permissions throughout. The PRD's role matrix remains the proposed policy.

### Reading the schema tables

- Every document has `_id: ObjectId`, `createdAt: Date` and `updatedAt: Date`. Use explicit snake_case collection names and camelCase fields. Model names are singular, for example `EventAssignment`.
- **W** represents a required, immutable `weddingId: ObjectId`. Expand W to `weddingId` in every field and index list. The wedding itself uses `_id`. Server operations derive W from an authorized membership or grant.
- `Id` means BSON ObjectId, `str` a string, `bool` a boolean, `date` a BSON Date in UTC and `day` a validated local `YYYY-MM-DD` string. `int` means a safe whole number stored with Mongoose Number. Reject fractions, NaN and unsafe integers. `?` means optional. Omit missing optional indexed values unless the schema explicitly allows null.
- `U(a,b)` is a unique compound index and `I(a,b)` a regular index in the given order. A minus sign indicates descending order. `where` denotes a partial filter. `TTL(field)` is a single-field date index with `expireAfterSeconds: 0`. The automatic `_id` index is implicit.
- Store business dates in the wedding's IANA zone, initially `Asia/Kolkata`. Convert scheduled instants to UTC. Store expenses as integer paise. Keep only object keys and file metadata in Atlas.
- Embed small values read and edited together, such as a venue address or template colors. Reference independently changing records. A wedding document never grows with every guest, reply, email or photograph.

### Enforcement boundaries

| Layer | Responsibility |
| --- | --- |
| Zod | Parse external input, reject extra fields, validate types and normalize values. Do not pass request objects into MongoDB filters. |
| Domain service | Check actor, current role, tenant, deadline, linked record ownership and legal state changes. Derive server-controlled fields. |
| Mongoose | Map types, enums, timestamps, required values and document validation. Use strict schemas and explicit collection names. |
| Atlas | Enforce unique keys, targeted collection validators and atomic conditional updates. Use transactions for dependent writes. |

A Mongoose `ref` describes how records relate. The application must still check that referenced documents exist, belong to the same wedding and remain eligible. Apply that rule to `populate`, aggregation joins, edits, exports and signed download requests.

## 2. Relationships

### Accounts and wedding roles

```mermaid
flowchart TD
    U[users] -->|owns many| S[sessions]
    U -->|one active membership at most| M[memberships]
    W[weddings] -->|one owner and other members| M
    W -->|offers access| I[member_invites]
    I -->|accepted by verified account| M
    W -->|one pending request at most| T[ownership_transfers]
    T -->|references two members| M
```

A user is a registered account. A guest is the primary contact for a party. A shared email address never turns a guest into a member or gives that person workspace access.

### Ceremony attendance

```mermaid
flowchart TD
    W[weddings] -->|many| E[events]
    W -->|many| G[guests]
    E -->|many| A[event_assignments]
    G -->|many| A
    G -->|one active personal link| L[access_grants]
    G -->|recipient| J[email_jobs]
    B[email_batches] -->|one job per selected party| J
```

`event_assignments` resolves the many-to-many relationship. `access_grants` controls entry. `email_jobs` records delivery attempts. Replacing a link leaves saved replies intact, and a successful email does not count as an RSVP.

## 3. Accounts and membership

### Identity collections

| Collection | Fields beyond common fields | Indexes |
| --- | --- | --- |
| `users` | `email: str`, `emailNorm: str`, `displayName: str`, `passwordHash?: str`, `verifiedAt?: date`, `status: ACTIVE / DISABLED / DELETED`, `authVersion: int`, `platformRole: USER / ADMIN` | `U(emailNorm)` |
| `sessions` | `userId: Id`, `tokenDigest: str`, `authVersion: int`, `expiresAt: date`, `revokedAt?: date`, `lastSeenAt?: date` | `U(tokenDigest)`, `I(userId, expiresAt)`, `TTL(expiresAt)` |
| `account_tokens` | `userId: Id`, `purpose: VERIFY_EMAIL / RESET_PASSWORD`, `tokenDigest: str`, `authVersion: int`, `expiresAt: date`, `consumedAt?: date` | `U(tokenDigest)`, `I(userId, purpose)`, `TTL(expiresAt)` |
| `rate_limits` | `scope: str`, `subjectDigest: str`, `windowStart: date`, `count: int`, `expiresAt: date` | `U(scope, subjectDigest, windowStart)`, `TTL(expiresAt)` |

Normalize account email consistently before lookup and uniqueness checks. Preserve the display value. Do not strip provider-specific dots or plus tags. For deleted accounts, remove personal fields through an anonymization migration that replaces required identity values with unique non-login placeholders, removes credentials and preserves an opaque historical ID. An active account always requires a password hash.

Use the custom Node.js account workflow with an established password hashing library. Argon2id, a seven-day session lifetime and digest-only session storage are proposed defaults. Return the raw session secret only in a secure HTTP-only cookie. Suppress credential fields in ordinary queries and every API response.

**Reset and revocation.** Match an unused, unexpired token of the correct purpose and version. In one transaction, consume it, change the password and increment `users.authVersion`. Every session must match the current user version and active account. This invalidates other sessions and prior reset links immediately. Logout revokes the selected session. TTL cleanup can lag, so always test expiry at read time.

**Throttling.** Use an atomic increment on the current scope, subject and time window. Separate sign-in, reset, guest exchange and upload limits. Rotate expired windows using TTL. Avoid raw addresses and IPs in diagnostics.

### Workspace collections

| Collection | Fields | Indexes |
| --- | --- | --- |
| `weddings` | `title: str`, `coupleNames: [str]` of length two, `weddingDate: day`, `timeZone: str`, `location: str`, `coverMediaId?: Id`, `profileMediaIds?: Id[]`, `state: ACTIVE / PENDING_DELETION / PURGING`, `revision: int`, `purgeAt?: date`, `deletionRequestedBy?: Id` | `I(state, purgeAt)` |
| `memberships` | W, `userId: Id`, `role: OWNER / CO_ORGANIZER / FAMILY_MEMBER`, `side?: BRIDE / GROOM`, `status: ACTIVE / REMOVED`, `joinedAt: date`, `removedAt?: date`, `revision: int` | `U(userId) where status=ACTIVE`, `U(W) where status=ACTIVE and role=OWNER`, `I(W, status, userId)` |
| `member_invites` | W, `emailNorm: str`, `role: CO_ORGANIZER / FAMILY_MEMBER`, `side?`, `invitedBy: Id`, `tokenDigest: str`, `status`, `expiresAt: date`, `resolvedAt?: date` | `U(tokenDigest)`, `U(W, emailNorm) where status=PENDING`, `I(status, expiresAt)` |
| `ownership_transfers` | W, `fromMembershipId: Id`, `toMembershipId: Id`, `status`, `expiresAt: date`, `resolvedAt?: date` | `U(W) where status=PENDING`, `I(status, expiresAt)` |

Both request collections use `PENDING`, `ACCEPTED`, `DECLINED`, `CANCELLED` and `EXPIRED`. Resolve expired pending records before issuing a replacement. An invitation is never a membership until accepted.

### Tenant-safe reads

Construct filters from the server-resolved membership. For example, the following lookup returns an allowlisted view of a single ceremony. A missing or foreign ID produces the same unavailable result. The service verifies the active workspace and role before calling the repository.

```ts
const event = await Event.findOne({
  _id: eventId,
  weddingId: membership.weddingId,
  state: "ACTIVE"
}).select("name startsAt endsAt timeZone venue address").lean()
```

### Membership writes

| Operation | Transaction and conflict handling |
| --- | --- |
| Create wedding | Insert the wedding and its active owner together. The active-user index rejects a concurrent second workspace. Abort both writes on conflict. |
| Accept invite | Match verified email, pending state, expiry and active wedding. Consume the invite and insert the membership. A duplicate active user leaves the original membership intact. |
| Remove or change role | Recheck owner authority. Allow changes only to another active member. Cancel affected transfers and clear or reassign outstanding tasks. The next protected request reads current membership. |
| Transfer ownership | Require recent password confirmation from the initiating owner and explicit acceptance from the target. In one transaction, match the pending request, current owner, eligible successor and active wedding. Demote the previous owner, promote the successor, close the request and record the change. Check every matched count and roll back on any failure. |
| Delete account | Block the owner of any existing workspace until transfer succeeds. A sole owner first invites a successor. For other users revoke sessions, release membership and anonymize identity without deleting shared expenses or replies. |

The owner index enforces **at most one** owner. Creating the owner with the workspace, forbidding direct owner removal and transferring in one transaction preserve **at least one**. Exercise the full transfer on the target Atlas version before release, including rollback if a uniqueness check fails. Never commit a demotion separately.

```ts
membershipSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { status: "ACTIVE" },
    name: "one_active_wedding_per_user" }
)
membershipSchema.index(
  { weddingId: 1 },
  { unique: true, partialFilterExpression: { status: "ACTIVE", role: "OWNER" },
    name: "one_active_owner_per_wedding" }
)
```

Every workspace request checks `weddings.state` as well as membership. Members remain active during the 30-day recovery period to reserve their one-wedding slots, while the workspace state blocks ordinary access.

## 4. Invitations and attendance

| Collection | Fields | Indexes |
| --- | --- | --- |
| `events` | W, `name: str`, `startsAt: date`, `endsAt: date`, `timeZone: str`, `venue: str`, `address: str`, optional `mapUrl`, `description`, `dressCode`, `instructions` and `youtubeUrl` strings, `state: ACTIVE / RETIRED`, `revision: int` | `I(W, startsAt, _id)` |
| `guests` | W, `name: str`, `normalizedName: str`, optional `email`, `phone`, `side`, `category` and `notes`, `contactRevision: int`, `firstInviteSentAt?: date`, `state: ACTIVE / REMOVED`, `createKey: str`, `requestHash: str` | `I(W, normalizedName, _id)`, `U(W, createKey)` |
| `event_assignments` | W, `eventId: Id`, `guestId: Id`, `active: bool`, `reply: PENDING / ATTENDING / DECLINED`, `attendeeCount: int`, `revision: int`, `respondedAt: date or null` | `U(W, eventId, guestId)`, `I(W, guestId, active)` |
| `access_grants` | W, `purpose`, `resourceId: Id`, `tokenDigest: str`, `sealedToken?: str`, `keyVersion?: int`, `version: int`, `status: ACTIVE / REVOKED`, `replyDeadline?: date`, `expiresAt?: date`, `lastUsedAt?: date`, `revokedAt?: date` | `U(tokenDigest)`, `U(W, purpose, resourceId) where status=ACTIVE` |

An event may share a date or name with another ceremony. Reject an end before the start. Require a primary guest name. Multiple parties may share a phone or email, and a family without email can still use a copied link. Keep event assignments in one collection rather than duplicating lists on guests and events.

**CSV import.** Preview likely duplicates without auto-merging families. On confirmation use a stable import ID and source row number in `createKey`. Bind each key to the actor and operation. Save the party and assignments in a transaction per accepted row. Replaying the same row returns its prior result. A changed row under the same key requires review. Omit credentials from exports.

### Grant scope

| Purpose | `resourceId` target | Permitted operations |
| --- | --- | --- |
| `INVITATION` | One guest | Read assigned ceremonies and saved answers. Write before `replyDeadline` only. |
| `GALLERY` | The wedding itself | Browse active event albums and download available photos until expiry. |
| `EVENT_UPLOAD` | One event | Upload to that ceremony while contributions remain enabled. No browsing. |

Use purpose-specific random secrets. Resolve by digest, check status, purpose, wedding, resource and any expiry. Store an encrypted copy only when later copying or resending the same link is required. Keep its encryption key outside Atlas. A short-lived guest session carries the grant ID and version. Every action checks the current grant. Rotating a link changes its digest, encrypted copy and version on the same record. Revocation invalidates earlier sessions. Public website access requires no grant and exposes none of these fields.

### Valid assignment states

| Assignment | Stored reply | Count | Response timestamp | Dashboard effect |
| --- | --- | ---: | --- | --- |
| Missing or inactive | Excluded | — | — | Neither invited nor pending |
| Active, unanswered | `PENDING` | 0 | null | One pending party |
| Active, accepted | `ATTENDING` | Positive whole number | Required | One attending party and its full headcount |
| Active, declined | `DECLINED` | 0 | Required | One decline |

Removal deactivates the assignment, clears its reply and increments its revision. Reassignment reuses the same document and starts pending without resetting the revision. This prevents an old browser tab from restoring an answer after reassignment. There is no organizer-imposed party-size cap.


## 5. Mongoose implementation

### Core model

Suggested file · `src/modules/attendance/event-assignment.model.ts`

```ts
import { Schema, model, models } from "mongoose"

const assignmentSchema = new Schema({
  weddingId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  eventId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  guestId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  active: { type: Boolean, required: true, default: true },
  reply: {
    type: String, required: true, default: "PENDING",
    enum: ["PENDING", "ATTENDING", "DECLINED"]
  },
  attendeeCount: {
    type: Number, required: true, default: 0, min: 0,
    validate: Number.isSafeInteger
  },
  respondedAt: { type: Date, default: null },
  revision: {
    type: Number, required: true, default: 0, min: 0,
    validate: Number.isSafeInteger
  }
}, {
  collection: "event_assignments", timestamps: true,
  strict: "throw", versionKey: false, autoIndex: false
})

assignmentSchema.pre("validate", function () {
  const countOK = this.reply === "ATTENDING"
    ? this.attendeeCount > 0 : this.attendeeCount === 0
  const timeOK = this.reply === "PENDING"
    ? this.respondedAt == null : this.respondedAt != null
  if (!countOK || !timeOK || (!this.active && this.reply !== "PENDING")) {
    this.invalidate("reply", "Inconsistent party response")
  }
})

assignmentSchema.index(
  { weddingId: 1, eventId: 1, guestId: 1 },
  { unique: true, name: "one_party_per_event" }
)
assignmentSchema.index(
  { weddingId: 1, guestId: 1, active: 1 },
  { name: "assigned_events_by_guest" }
)

export const EventAssignment =
  models.EventAssignment ?? model("EventAssignment", assignmentSchema)
```

The application uses an explicit `revision` field for compare-and-set updates. A document validation hook does not protect all query updates. Validate the complete proposed state in the service, set `runValidators: true` for query updates and install a collection validator for the cross-field rules. Build the indexes in the deployment migration since `autoIndex` is disabled.

### Database guard

The following is the **validator body** for `event_assignments`. Apply it through a reviewed migration with strict validation and error action after checking existing rows. It combines required BSON types with the permitted combinations above.

```js
const assignmentValidator = {
  $and: [
    { $jsonSchema: {
      bsonType: "object",
      required: ["weddingId", "eventId", "guestId", "active", "reply",
                 "attendeeCount", "respondedAt", "revision"],
      properties: {
        weddingId: { bsonType: "objectId" },
        eventId: { bsonType: "objectId" },
        guestId: { bsonType: "objectId" },
        active: { bsonType: "bool" },
        reply: { enum: ["PENDING", "ATTENDING", "DECLINED"] },
        attendeeCount: { bsonType: ["int", "long", "double"],
                         minimum: 0, maximum: 9007199254740991, multipleOf: 1 },
        revision: { bsonType: ["int", "long", "double"],
                    minimum: 0, maximum: 9007199254740991, multipleOf: 1 },
        respondedAt: { bsonType: ["date", "null"] }
      }
    } },
    { $or: [
      { reply: "PENDING", attendeeCount: 0, respondedAt: null },
      { active: true, reply: "ATTENDING", attendeeCount: { $gt: 0 },
        respondedAt: { $type: "date" } },
      { active: true, reply: "DECLINED", attendeeCount: 0,
        respondedAt: { $type: "date" } }
    ] }
  ]
}
```

### Example document

This fictional MongoDB Extended JSON document represents Rajesh's Wedding reply **after** the correction. The original reply had revision 1. The corrected reply has revision 2.

```json
{
  "_id": { "$oid": "640000000000000000000001" },
  "weddingId": { "$oid": "610000000000000000000001" },
  "eventId": { "$oid": "620000000000000000000002" },
  "guestId": { "$oid": "630000000000000000000001" },
  "active": true,
  "reply": "ATTENDING",
  "attendeeCount": 3,
  "revision": 2,
  "respondedAt": { "$date": "2027-01-11T07:30:00.000Z" },
  "createdAt": { "$date": "2027-01-01T04:30:00.000Z" },
  "updatedAt": { "$date": "2027-01-11T07:30:00.000Z" }
}
```

### Saving one reply safely

1. Parse the event ID, expected revision, response and count. Accept only attending or declined from guests. Resolve wedding and party from the invitation. Use the server clock.
2. In a transaction, check active workspace, guest and ceremony. Conditionally touch the invitation's `lastUsedAt` with a filter on grant ID, version, scope, active state and open deadline. Abort if it no longer matches. This write serializes a concurrent link rotation against the save.
3. Apply the conditional write below. A missing assignment never creates a new invitation. Use the same session for every operation in the transaction.
4. If nothing matched, reread the authorized active assignment. Return success for an identical current answer without changing revision or time. Return `409` for a stale different answer, or an unavailable response for revoked access or a removed assignment. Never fall back to an unconditional update.
5. At or after the deadline a valid invitation can still read its saved reply. A revoked link cannot read any guest detail.

```ts
// Inside the transaction after the checks above. All IDs are ObjectIds.
const saved = await EventAssignment.findOneAndUpdate(
  { weddingId, guestId, eventId, active: true, revision: expectedRevision },
  {
    $set: { reply, attendeeCount, respondedAt: now },
    $inc: { revision: 1 }
  },
  { session, new: true, runValidators: true, upsert: false }
)
```

For guest removal, revoke the party grant and deactivate its assignments together. For event retirement, show dependencies first, block on attached expenses or albums and confirm task and vendor changes. Retire the event and its upload grant. Deactivate assignments in the same transaction for a small event. For large events the active event check hides retired ceremonies immediately while cleanup works in batches. Never delete linked expenses or albums implicitly.

## 6. Attendance queries

### Dashboard aggregation

Run this pipeline on `events` so an active ceremony with zero assignments still appears. Pass a real ObjectId for `weddingId`. Mongoose does not cast aggregation pipeline inputs. Return the result only after checking membership and projecting fields permitted by the role.

```js
const attendancePipeline = (weddingId) => [
  { $match: { weddingId, state: "ACTIVE" } },
  { $sort: { startsAt: 1, _id: 1 } },
  { $lookup: {
    from: "event_assignments",
    let: { event: "$_id", wedding: "$weddingId" },
    pipeline: [
      { $match: { active: true, $expr: { $and: [
        { $eq: ["$weddingId", "$$wedding"] },
        { $eq: ["$eventId", "$$event"] }
      ] } } },
      { $group: {
        _id: null,
        invited: { $sum: 1 },
        attending: { $sum: { $cond: [{ $eq: ["$reply", "ATTENDING"] }, 1, 0] } },
        declined: { $sum: { $cond: [{ $eq: ["$reply", "DECLINED"] }, 1, 0] } },
        pending: { $sum: { $cond: [{ $eq: ["$reply", "PENDING"] }, 1, 0] } },
        people: { $sum: { $cond: [
          { $eq: ["$reply", "ATTENDING"] }, "$attendeeCount", 0
        ] } }
      } },
      { $project: { _id: 0 } }
    ],
    as: "counts"
  } },
  { $project: {
    name: 1, startsAt: 1,
    counts: { $ifNull: [
      { $arrayElemAt: ["$counts", 0] },
      { invited: 0, attending: 0, declined: 0, pending: 0, people: 0 }
    ] }
  } }
]
```

The service computes coverage as `(attending + declined) / invited`. With zero invitees, return null and show “No assigned guests”. Count active primary guests once for the wedding. Count only those with `firstInviteSentAt` for the invitation metric. Never add per-ceremony headcounts to infer unique people across the wedding.

### Other frequent reads

| Screen | First filter and sort | Supporting key |
| --- | --- | --- |
| Guest list | Scope by wedding and active state. Sort by normalized name and ID. Use the last name and ID as the continuation cursor. | `I(W, normalizedName, _id)` |
| Invitation page | Resolve the personal grant, then read active assignments for that party and load only active events within W. | `I(W, guestId, active)` |
| Pending reminders | Select active assignments for the event with reply `PENDING`. Join current contacts within the same wedding. | Prefix `(W, eventId)` of the unique assignment index |
| Gallery | Select ready, unexpired photos by wedding and album. Sort newest first, breaking ties by ID. | `I(W, albumId, state, -createdAt, -_id)` |

### Reproducible fixture

Use one wedding with three ceremonies and three primary invitees. Create eight assignment documents. Amit has no Haldi assignment. The two pending assignments have a zero count and a null response time.

| Primary contact | Haldi | Wedding | Reception |
| --- | --- | --- | --- |
| Rajesh Sharma | 2 | 5 | 4 |
| Neha Gupta | Pending | 3 | Declined |
| Amit Verma | Uninvited | 2 | Pending |

| Event | Invited parties | Attending | Declined | Pending | People | Coverage |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Haldi | 2 | 1 | 0 | 1 | 2 | 50% |
| Wedding | 3 | 3 | 0 | 0 | 10 | 100% |
| Reception | 3 | 1 | 1 | 1 | 4 | 66.7% |

**Correction test.** Replace Rajesh's Wedding count with three, then replay the same browser submission. Expect `[2, 8, 4]` after both requests. A pending-only Haldi reminder selects Neha alone. Removing Rajesh's Reception assignment changes Reception to two invited parties, zero people, one decline and one pending reply.

## 7. Email processing

The organizer previews and confirms a selection. Store one job per selected guest so a retry can target just that recipient. The job set freezes the audience. Cron cannot add parties or create reminders on its own.

| Collection | Fields | Indexes |
| --- | --- | --- |
| `email_batches` | W, `actorId: Id`, `kind: INVITATION / RESEND / REMINDER`, `eventId?: Id`, `pendingOnly: bool`, `message: str`, `templateVersion: int`, `selectionHash: str`, `selectedCount: int`, `createKey: str`, `requestHash: str`, `status: PREPARING / READY / CLOSED / CANCELLED`, `confirmedAt: date` | `U(W, actorId, createKey)`, `I(W, -createdAt)` |
| `email_jobs` | W, `batchId: Id`, `guestId: Id`, `contactRevision: int`, `grantId: Id`, `grantVersion: int`, `status`, `attempts: int`, `nextAttemptAt: date`, `leaseId?: str`, `leaseUntil?: date`, `firstAttemptAt?: date`, `providerMessageId?: str`, `acceptedAt?: date`, `reasonCode?: str` | `U(batchId, guestId)`, `I(status, nextAttemptAt, _id)`, `I(status, leaseUntil)`, `I(W, batchId, status)` |

Account verification, password resets and membership emails use the immediate account workflow. The guest queue never stores raw reset tokens, signed links or provider credentials. Resolve a validated address and decrypt the current invitation only at send time. A change to the guest address increments `contactRevision`.

### Processing contract

- **Confirm.** Compare the preview with the current selection. Reject a changed selection. Persist the batch and distinct recipient rows, including skipped rows with `MISSING_ADDRESS` or `INVALID_ADDRESS`. For the pilot, write one bounded selection transactionally. Only release jobs from a ready batch. A larger staged import must verify its count and selection hash before releasing any jobs.
- **Claim.** Trigger a small first group immediately. A daily Vercel Cron run or authorized continuation claims due work using the same code. Keep the claim lease longer than the provider timeout. Stamp the first attempt before the first external call. Reserve quota for account actions. Neither manual dashboard refresh nor a second click on Confirm should create more work.
- **Recheck.** Verify lease, ready batch, active wedding, sender authority, destination revision, active grant version, deadline, event assignment and original reminder filter immediately before sending. If a pending-only guest answered while waiting, mark the job `SKIPPED`. Suppress mail for cancelled or stale batches.
- **Finalize.** Match the job and current lease ID. Record `SENT` only after provider acceptance. Set `guests.firstInviteSentAt` once for the first accepted invitation or resend, never for reminders or copied links. Update both documents together. Keep external calls outside transaction callbacks.

```ts
// Supply a fresh leaseId for each claim. Restrict manual runs to their batch.
const job = await EmailJob.findOneAndUpdate(
  {
    ...authorizedScope,
    status: { $in: ["PENDING", "RETRY_WAIT"] },
    nextAttemptAt: { $lte: now }
  },
  {
    $set: { status: "PROCESSING", leaseId, leaseUntil },
    $inc: { attempts: 1 }
  },
  { sort: { nextAttemptAt: 1, _id: 1 }, new: true, upsert: false }
)
```

`authorizedScope` is constructed by the server. A manual send includes W and the approved batch ID. Only the authenticated scheduler may select due work across tenants. Reload the claimed job's wedding context before accessing related records. A job with no valid lease cannot finalize the outcome.

| Outcome | Persist and recover |
| --- | --- |
| Temporary problem before handoff | Set `RETRY_WAIT` and a future time. Stop at a proposed three attempts, then mark `FAILED`. |
| Recipient no longer eligible | Set `SKIPPED` with a safe reason. Keep missing addresses distinct from delivery failures. |
| Provider accepted | Set `SENT` with provider reference. Exclude from all failure retries. This confirms handoff only. |
| Timeout after possible acceptance or abandoned processing lease | Set `UNKNOWN`. Check provider status or retry the identical request under a still-valid provider key. Never blindly reclaim an ambiguous send. |
| Deliberate resend | Create a new confirmed batch and job. The first-invitation metric remains unchanged. |

Use the job ID as the provider idempotency key. If Resend is selected, its 24-hour key window can expire before the next daily run. Reconcile unknown outcomes first. An uncertain result outside the provider window requires review. A locally unique job alone cannot guarantee exactly-once external delivery.


## 8. Planning records

| Collection | Fields | Indexes |
| --- | --- | --- |
| `expenses` | W, `title: str`, `amountPaise: int`, `paidOn: day`, `category: str`, `paidBy: BRIDE / GROOM`, `createdBy: Id`, `notes?: str`, `eventId?: Id`, `vendorId?: Id`, `vendorLabel?: str`, `receiptMediaId?: Id`, `createKey: str`, `requestHash: str`, `revision: int`, `deletedAt?: date` | `U(W, createKey)`, `I(W, -paidOn, -_id)`, `I(W, eventId)` |
| `vendors` | W, `name: str`, `category: str`, optional contact strings `phone`, `email`, `address`, `website` and `notes`, `eventIds: Id[]`, `status: SHORTLISTED / CONTACTED / BOOKED / REJECTED`, `providerRef?: str`, `removedAt?: date` | `I(W, status, name)` |
| `tasks` | W, `title: str`, optional `description` and `category`, `priority: LOW / NORMAL / HIGH`, `assigneeMembershipId?: Id`, `eventId?: Id`, `dueOn?: day`, `status: TODO / IN_PROGRESS / COMPLETED`, `completedAt?: date`, `revision: int` | `I(W, assigneeMembershipId, status, dueOn)`, `I(W, status, dueOn)` |

**Expenses.** Use a decimal-string parser to convert INR to paise, with at most two fractional digits. Reject unsafe, zero or negative costs under this proposed spending-only model. Track one paying family per entry. `createdBy` is the account ID, independent of paying side. A family member may edit only their own entry. Use role, creator and revision in the update filter.

**Vendors.** Deduplicate ceremony IDs and verify them within W. One vendor assigned to three events still counts as one booking. Removing a vendor retains previously recorded spending and the organizer-supplied historical label. Keep discovery optional and persist only provider fields allowed by the selected service. Manual records remain available during an outage.

**Tasks.** An assigned family member may change their task's status. Organizers control assignment. A task is overdue when its due day precedes today in the wedding zone and its status is incomplete. Compute completed divided by total on refresh. Show an empty prompt for zero tasks.

### Reconcile spending from one source

Start with filtered expense rows and group independently. Never expand a vendor's event list before summing. Use a null bucket for entries without an event or vendor. The CSV export must use the same base filter.

```js
const spendingPipeline = (weddingId, startDay, endDay) => [
  { $match: { weddingId, deletedAt: { $exists: false },
              paidOn: { $gte: startDay, $lte: endDay } } },
  { $facet: {
    overall: [{ $group: { _id: null, paise: { $sum: "$amountPaise" } } }],
    families: [{ $group: { _id: "$paidBy", paise: { $sum: "$amountPaise" } } }],
    events: [{ $group: { _id: "$eventId", paise: { $sum: "$amountPaise" } } }],
    vendors: [{ $group: { _id: "$vendorId", paise: { $sum: "$amountPaise" } } }],
    categories: [{ $group: { _id: "$category", paise: { $sum: "$amountPaise" } } }]
  } }
]
```

| Fixture | Event | Side | Stored paise | Display INR |
| --- | --- | --- | ---: | ---: |
| Venue | Wedding | BRIDE | 20000000 | 2,00,000 |
| Catering | Wedding | GROOM | 15000000 | 1,50,000 |
| Photography | Reception | BRIDE | 5000000 | 50,000 |
| Decoration | Reception | GROOM | 7500000 | 75,000 |

The four records total **47,500,000 paise or ₹4,75,000**. Bride's family paid ₹2,50,000, groom's family ₹2,25,000 and Reception accounts for ₹1,25,000. Adding a vendor to photography must leave every amount unchanged. An empty `overall` result renders as zero.

### Example expense document

```json
{
  "_id": { "$oid": "650000000000000000000003" },
  "weddingId": { "$oid": "610000000000000000000001" },
  "title": "Photography",
  "amountPaise": 5000000,
  "paidOn": "2027-02-12",
  "category": "Photography",
  "paidBy": "BRIDE",
  "createdBy": { "$oid": "600000000000000000000001" },
  "eventId": { "$oid": "620000000000000000000003" },
  "createKey": "demo-owner-expense-003",
  "requestHash": "example-fingerprint",
  "revision": 0,
  "createdAt": { "$date": "2027-02-12T12:00:00.000Z" },
  "updatedAt": { "$date": "2027-02-12T12:00:00.000Z" }
}
```

## 9. Publishing and media

| Collection | Fields | Indexes |
| --- | --- | --- |
| `websites` | W, `slug: str`, `draft: SiteConfig`, `published?: SiteConfig`, `revision: int`, `publishedRevision?: int`, `publishedAt?: date`, `state: DRAFT / PUBLISHED / UNPUBLISHED` | `U(W)`, `U(slug)` |
| `albums` | W, `eventId?: Id`, `name: str`, `status: ACTIVE / DETACHED / REMOVED` | `I(W, eventId, status)` |
| `media` | W, `kind: GALLERY / RECEIPT / PROFILE / SITE`, `albumId?: Id`, `eventId?: Id`, `grantId?: Id`, `grantVersion?: int`, `uploaderId?: Id`, `objectKey: str`, `stagingKey?: str`, `previewKey?: str`, `mimeType: str`, `reservedBytes: int`, `actualBytes?: int`, `state`, `reservationUntil?: date`, `expiresAt?: date`, `retryAt?: date` | `U(objectKey)`, `I(W, albumId, state, -createdAt, -_id)`, `I(state, expiresAt)`, `I(state, reservationUntil)`, `I(state, retryAt)` |

**Public website.** `SiteConfig` embeds the chosen template version, theme colors, story, welcome text, public asset references, countdown choice and selected event IDs. Give drafts an organizer-only route. On publish, save an allowlisted snapshot. For a public request, match the normalized slug, active workspace and published state. Resolve only explicitly selected, current events and approved site images. Include a YouTube link only while its event is published. Never serialize the full wedding or guest documents.

**Album scope.** A gallery grant applies to the wedding. A QR grant applies to one event. Bind every QR submission to that event's designated active album using `events.uploadAlbumId?: Id`. Reject an album from another ceremony or wedding. Detaching an album disables the previous QR destination. A receipt has no gallery access path. Authorize it through the parent expense.

### Upload state and quota

Extend `weddings` with `galleryRetentionMonths: 6 / 12`, `galleryExpiresAt: date` and `storage: { limitBytes, reservedBytes, usedBytes }`. All byte values are nonnegative safe integers. These counters enforce quota at write time. Reconcile them against media records after recovery.

```mermaid
flowchart TD
    R[RESERVED] -->|File received| V[VALIDATING]
    R -->|Expired reservation| D[DELETE_PENDING]
    V -->|Invalid or revoked| D
    V -->|Verified object and authorized scope| A[READY]
    A -->|Removed or expired| D
    D -->|Storage failure| D
    D -->|All object keys removed| X[DELETED]
```

1. **Reserve.** Allocate the upload ID and unique final key up front. In one transaction, conditionally increase the wedding's reserved bytes only if used plus reserved plus requested bytes fits the limit. Insert the reservation with the same ID. Return a temporary R2 upload URL for its staging key. Never store the signed URL.
2. **Verify.** Atomically move the reservation to validation. Check actual bytes, signature, decoding, dimensions, expiry, event and current grant. Store the verified file and preview under independent final keys. Do R2 I/O outside Atlas transactions. Bound abandoned validation time with `reservationUntil`.
3. **Publish.** Recheck authorization and the quota including preview bytes. Change the media row to `READY`, move reserved bytes to actual usage and clear the reservation in one transaction. A repeat of the same completion returns the existing result. Failed uploads never appear in the gallery.
4. **Remove.** Immediately hide `DELETE_PENDING` records. Delete staging, original and preview objects idempotently. On success, release the outstanding reservation or charged bytes once, then mark `DELETED` and purge unnecessary metadata. On failure keep the keys and retry time. Use the persisted reservation and actual usage amounts to prevent double release.

**Retention policy.** Calculate the gallery cutoff in calendar months from the local wedding date. The proposed default is six months, with twelve as the alternative. Confirm it before accepting photos. Set the exact cutoff on each gallery file. At read time enforce both file and wedding cutoffs, even if cron is late. The policy covers gallery originals and previews only. A wedding date or policy change needs an explicit migration of existing cutoffs. It cannot restore deleted files.

## 10. Administration and lifecycle

| Collection | Fields | Indexes |
| --- | --- | --- |
| `action_records` | Optional W for platform actions, `actorId: Id`, `action: str`, `targetType: str`, `targetId: Id`, `changeSummary: str` | `I(W, -createdAt)`, `I(actorId, -createdAt)` |
| `job_runs` | `jobName: str`, `runKey: str`, `startedAt: date`, `finishedAt?: date`, `state: RUNNING / SUCCEEDED / FAILED`, `leaseUntil?: date`, `processed: int`, `failed: int`, `errorCode?: str` | `U(jobName, runKey)`, `I(jobName, -startedAt)` |
| `reports` | W, `targetType: str`, `targetId: Id`, `reasonCode: str`, `state: OPEN / RESOLVED / DISMISSED`, `reviewedBy?: Id`, `reviewedAt?: date` | `I(state, createdAt)`, `I(W, targetType, targetId)` |
| `templates` | `kind: SITE / CHECKLIST / EMAIL`, `key: str`, `version: int`, `content: object`, `enabled: bool` | `U(kind, key, version)` |

Use application logs for diagnostics. Persist only operational outcomes and the minimal sensitive-action information required by ADM-02. Exclude passwords, links, raw addresses and email content. Platform administrators have no implied wedding role. Resolve moderation access through one open report and its exact target. Validate template content by kind. Copy checklist suggestions into editable tasks so later template edits do not change existing work.

### Deletion and restoration

| Trigger | Immediate database effect | Later work |
| --- | --- | --- |
| Remove member | Mark membership removed and cancel pending authority changes. | Reassign open tasks. Current account can remain valid elsewhere. |
| Revoke private link | Increment version, revoke access and clear recoverable secret. | Suppress obsolete email jobs. Preserve assignment replies. |
| Delete expense | Set `deletedAt` and exclude from summaries and exports. | Remove unneeded private receipt through media cleanup. Retain create key while retries remain possible. |
| Delete workspace | Confirm owner password. Set `PENDING_DELETION` and `purgeAt` 30 days ahead. Block access, sends and uploads. | Unpublish, revoke grants and cancel unfinished batches. Keep membership slots reserved. |
| Restore before cutoff | Conditionally match the owner and `purgeAt > now`. Finish revocations and cancellations before returning to `ACTIVE`. | Owner explicitly republishes and issues fresh links. Never resume cancelled mail or recover expired media automatically. |
| Purge after cutoff | Claim `PENDING_DELETION` only when `purgeAt <= now` and atomically switch to `PURGING`. | Remove R2 objects first. Delete scoped records in resumable groups, memberships near the end and the wedding last. Preserve unrelated user accounts. |

A TTL index on a wedding or media record would remove the information needed for dependent cleanup. Use explicit processing for these records. Limit TTL indexes to disposable authentication and throttling data.

## 11. Deployment and verification

### Build order and migration discipline

1. Initialize the development database. Set explicit collection names, disable automatic production index creation and reuse a bounded Mongoose connection pool per warm Node.js process.
2. Install collections, validators and indexes for the current release through versioned migrations. Keep databases and credentials independent. Record the applied migration revision with the deployment.
3. Before adding unique indexes to existing data, group by the intended key using its exact partial filter. Investigate collisions and missing references. Never merge replies or remove an owner automatically.
4. For schema changes, deploy a reader that understands both versions, backfill in resumable pages by `_id`, verify counts, enforce the new constraints and then remove old writes. Review any index removals explicitly.
5. Use Mongoose transactions with one session and sequential awaits for dependent operations. Abort on unexpected matched counts. Translate duplicate key errors by index name. For a repeated create key, return the original result only if the request fingerprint and actor match.
6. Check `explain("executionStats")` with representative data for event summaries, guest searches, job claims and album pagination. Compare keys and documents examined with returned rows. Add a new index only for a demonstrated query need.

For example, 100 weddings with 1,000 primary parties and three assignments each produce 100,000 guests and 300,000 assignment rows. This is a planning estimate. Measure actual document and index sizes before selecting an Atlas tier.

### Manual release checklist

Use two fictional weddings, separate organizer accounts and signed-out guest tabs. Test on a disposable development database. The expected outcomes below are acceptance criteria for implementation.

| PRD check | Action and expected database result |
| --- | --- |
| AC-01–03 | Race two invitations for one account. Only one active membership survives. Remove a member and retry from an open tab. Changing family side grants no additional role. |
| AC-04–06 | Use a known ID from the other wedding. Return no data. Remove one assignment and verify only its ceremony changes. Block event deletion with attached expenses or albums. |
| AC-07 | Confirm two valid CSV rows and one invalid row twice. Exactly two parties are created. |
| AC-08–11 | Save a partial response. Confirm a pending-only batch, then reply before send. Skip that recipient. Check post-deadline reads, revoked links and retries of failed recipients only. |
| AC-12–13 | Reconcile the four spending records, remove a vendor and simulate discovery failure. Verify preserved expenses and working manual entry. |
| AC-14–16 | Confirm eight assignments, then reproduce the headcount correction. Three completed tasks out of four show 75%. A completed overdue task clears its warning. |
| AC-17–18 | Inspect the public response. Confirm no private fields. Upload two valid files and one invalid file. Delete one accepted photo and verify only one remains visible. |

**Additional failure checks**

- [ ] Submit two different answers at one revision. One wins, the other receives a conflict. No duplicate document appears.
- [ ] Rotate an invitation mid-save. Confirm the old credential fails subsequent checks and the new link shows the latest committed answer.
- [ ] Race two owner transfers and simulate a failed promotion. Verify exactly one active owner after every committed outcome.
- [ ] Run two email processors against one due row. Only one acquires it. Simulate a provider timeout and verify that the unresolved job enters review.
- [ ] Finalize an upload twice, disable a QR grant mid-upload and interrupt object deletion. Check access, byte totals and cleanup retries.
- [ ] Restore on day 29. Race restoration against purge at the cutoff. Only one state transition may succeed.
- [ ] Test password reset replay, session invalidation, zero-assignment ceremonies, empty expense ranges and mixed-case account email registration.

### Recovery before real data

Take a consistent encrypted backup including indexes, validators and an R2 manifest. Arrange separate protected object copies when media is enabled. Restore into an isolated database with email, public access and cron disabled. Reconcile active owners, assignment counts, headcounts, paise totals and media bytes. Compare revocations and deletions with a separately retained record of changes after the backup. Invalidate restored credentials and keep uncertain access blocked. Reconcile pending jobs against provider outcomes before resuming. Record recovery time and data loss.

## 12. Technical references

The following sources describe database behavior and integration constraints. Collection names, example data, rollout order and proposed defaults belong to Make My Marriage.

| Topic | Primary sources |
| --- | --- |
| Integrity | [MongoDB unique indexes](https://www.mongodb.com/docs/manual/core/index-unique/) · [Partial indexes](https://www.mongodb.com/docs/manual/core/index-partial/) · [TTL indexes](https://www.mongodb.com/docs/manual/core/index-ttl/) |
| Validation | [MongoDB schema validation](https://www.mongodb.com/docs/manual/core/schema-validation/) · [Query expression rules](https://www.mongodb.com/docs/manual/core/schema-validation/specify-query-expression-rules/) · [Mongoose validation](https://mongoosejs.com/docs/validation.html) |
| Concurrency | [Atomic updates](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/) · [Mongoose transactions](https://mongoosejs.com/docs/transactions.html) |
| Queries | [MongoDB lookup](https://www.mongodb.com/docs/manual/reference/operator/aggregation/lookup/) · [Mongoose aggregation](https://mongoosejs.com/docs/api/aggregate.html) · [Query plans](https://www.mongodb.com/docs/manual/reference/method/db.collection.explain/) |
| Identity and delivery | [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) · [Password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys) |
