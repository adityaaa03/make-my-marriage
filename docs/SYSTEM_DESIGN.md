# Make My Marriage · System design

**Version 1.0** · 26 December 2026 · Architecture for the pilot and later releases  
**Product baseline** · `Make_My_Marriage_PRD_v1.0.md`, 25 December 2026, approved feature scope v3.0

Make My Marriage runs as one Next.js application on Vercel. Organizers share a wedding workspace. A primary invitee uses a private link to answer for a whole party, separately for each ceremony. **The pilot succeeds when two organizers can give a caterer the correct headcount even after a guest changes a reply.**

| Start here | Design question |
| --- | --- |
| [Decisions](#1-decisions-and-scope) · [Architecture](#2-application-architecture) | What runs where, and which features ship first? |
| [Access](#3-identity-and-access) · [Data](#4-data-model) · [API](#5-api-contracts) | Who can read or change each record? |
| [Attendance](#6-attendance-and-dashboard) · [Email](#7-invitations-and-email-jobs) | How do edits, retries and delayed reminders work? |
| [Planning](#8-planning-and-administration) · [Media](#9-website-and-private-media) | How do families share expenses, tasks, vendors and photographs? |
| [Deletion](#10-ownership-and-deletion) · [Operations](#11-deployment-and-recovery) | How do we protect, restore and eventually remove data? |
| [Manual tests](#12-manual-release-checks) · [References](#13-technical-references) | What evidence do we need before inviting a family? |

## 1. Decisions and scope

### Agreed architecture

| Area | Decision | Consequence |
| --- | --- | --- |
| Application | TypeScript modular monolith, Next.js App Router and Route Handlers on Node.js | One repository and deployment. Business modules call each other in process. |
| Interface | Mobile-first responsive web, Tailwind CSS, shadcn/ui, React Hook Form | Guests can reply on a phone without installing an app. Dashboard updates on refresh. |
| Data | MongoDB Atlas, Mongoose and Zod | Zod validates input. Services enforce business rules. Mongoose models and database indexes protect stored data. |
| Identity | Custom Node.js email and password authentication | The application owns registration, verification, recovery, sessions and wedding permissions. |
| Files | Private Cloudflare R2 storage | Atlas stores ownership, object keys, status and metadata. |
| Jobs | Lightweight MongoDB batches and Vercel Cron | The send action starts work. Daily processing resumes unfinished work. |
| Delivery | Vercel, free tiers first, development and production | Keep credentials and data separate. Check quotas before a real wedding. |
| Operations | Simple application logs and manual testing | Keep job outcomes in Atlas. Defer Sentry, automated suites and real-time updates. |

### Suggested defaults

The following recommendations guide implementation. Confirm the provider and retention choices before enabling the affected features.

- Use pnpm, versioned REST under `/api/v1` and OpenAPI for documenting endpoints. Add TanStack Query only for interactive lists that need client-side caching.
- Use Argon2id and MongoDB-backed sessions. Start with a seven-day absolute session lifetime.
- Start with Resend behind an email interface. Keep Google Places as a candidate for discovery.
- Expire gallery photos automatically. Use six months after the wedding as the initial default, with twelve months as the other policy option. Confirm the interval before enabling uploads.
- Apply a 30-day recovery window to workspace deletion. Use soft deletion only where recovery or linked history requires it.

### Delivery sequence

The PRD groups 15 modules into four suggested releases. Security checks ship with each feature. The pilot includes the controls needed to protect its own data.

| Release | Modules and responsibilities | Completion evidence |
| --- | --- | --- |
| Pilot | 01 Accounts, 02 Workspace, 03 Attendance dashboard, 04 Events, 05 Guests, 06 Invitations and RSVP, 14 Email | All six [pilot checks](#12-manual-release-checks) pass with two organizers. |
| Planning | 07 Expenses and receipts, 08 My Vendors, 09 Tasks, expanded 03 Dashboard and 05 CSV tools | Both families see matching totals and assigned work. |
| Guest experience | 10 Website, 11 Livestream links, 12 Gallery, 13 QR uploads | Guests upload and download with separate permissions. |
| Discovery and administration | 08 Nearby discovery, 15 Platform administration | Saved vendors remain available through an outage. Moderators can inspect only reported items. |

One account can belong to one wedding at a time. The product excludes planner accounts, wedding switching, lodging, transport, payments, invitation card design, integrated WhatsApp or SMS delivery and in-app video broadcasting. Organizers may copy links into their preferred messaging app.

## 2. Application architecture

```mermaid
flowchart TD
    U[Organizer or guest browser] -->|Page request| P
    U -->|Form or API request| H
    C[Vercel Cron] -->|Authenticated daily call| H
    subgraph V[Next.js on Vercel]
        P[Server Components] --> S[Authorized domain services]
        H[Node.js Route Handlers] --> S
        S --> R[Mongoose repositories]
        S --> A[Provider adapters]
    end
    R --> M[(MongoDB Atlas)]
    A --> E[Email and discovery providers]
    A --> B[Private Cloudflare R2]
    U -.->|Temporary upload permission| B
```

**Request path.** A Route Handler authenticates the caller or resolves a private grant, validates input with Zod, calls a domain service and maps its result to HTTP. The service checks current authorization and business rules. A repository reads or writes the scoped records. Only the fields needed by the caller leave the service.

**Page reads.** Server Components call the same authorized services directly. They avoid a second HTTP request to the application's own routes. Browser components handle forms, filters, progress and retries. Keep personalized pages and API responses out of shared caches with `Cache-Control: private, no-store` and dynamic reads. A dashboard refresh must read committed data.

**Mobile experience.** Show one section per assigned ceremony with its local time, venue, saved answer and edit deadline. Count the primary invitee in the displayed party size. Preserve unsaved fields on failure, distinguish saving from saved and offer a retry. Support a 360 px viewport, visible keyboard focus, text labels and errors announced to screen readers.

### Repository layout

| Path | Responsibility |
| --- | --- |
| `src/app/(dashboard)/`, `(auth)/` and `(public)/` | Pages, layouts and navigation. Route groups organize code. Services enforce permissions. |
| `src/app/api/v1/` | Thin Route Handlers for accounts, workspace resources, public access and guest actions. |
| `src/app/api/cron/` | Protected entry points for email batches, expiry and cleanup. |
| `src/modules/<domain>/` | Zod schemas, service, Mongoose model, repository and response types for each domain. |
| `src/components/` and `src/hooks/` | Shared controls, accessible forms and browser state. |
| `src/lib/` and `src/config/` | Server-only database connection, authentication helpers, provider clients, logger and validated settings. |
| `docs/` | Markdown requirements, design and manual test records. |

Keep module ownership explicit. For example, the email module asks the invitation service whether a recipient still qualifies. It cannot change an RSVP. The dashboard reads summaries from the owning modules and never maintains an independent attendance counter.

## 3. Identity and access

### Organizer accounts

1. Normalize the email address consistently and enforce uniqueness. Verify the address before allowing workspace access. Support profile edits, password changes, sign-in and sign-out.
2. Use a maintained Argon2id library with a unique salt per password. Start at 19 MiB memory, two iterations and one lane, then benchmark on the target runtime. Limit authentication attempts by account and source using shared, expiring counters.
3. On login, issue a fresh opaque random session token in a `__Host-mmm` cookie with `Secure`, `HttpOnly`, `SameSite=Lax` and `Path=/` in production. Store its digest and expiry in Atlas. Reject expired, revoked and disabled accounts on every request. Logout revokes the session and clears the cookie.
4. For cookie-authenticated changes, validate the request origin and a CSRF token. Require recent password confirmation for destructive actions and ownership transfer.
5. Return the same reset-request response for known and unknown addresses. Store only the digest of a short-lived, single-use recovery token. Consume it atomically with the password change and revoke existing sessions. Never log the raw token.

### Workspace authorization

The PRD role matrix below is the proposed policy for the pilot. A family side is a reporting label. Authorization comes from membership and role.

| Operation | Owner | Co-organizer | Family member |
| --- | --- | --- | --- |
| Manage membership, roles, transfer or delete workspace | Yes | No | No |
| Edit wedding details and events | Yes | Yes | Read only |
| Manage guests, invitation links, email and CSV | Yes | Yes | No |
| View both families' spending | Yes | Yes | Yes |
| Record and correct expenses | All | All | Own entries only |
| Manage vendors | Yes | Yes | Read only |
| Assign and update tasks | All | All | Update assigned tasks only |
| Publish website or manage albums | Yes | Yes | No |

Resolve the active membership from the session on every protected request. Include its `weddingId` in queries, updates, aggregations, exports and download checks. Validate that every referenced event, party, vendor and file belongs to that wedding. A valid identifier from another wedding returns no data and changes nothing. Removing a member blocks the next request from an open tab.

A workspace invitation grants no access until the verified recipient accepts. Accept it and claim membership in one transaction. An existing active membership elsewhere blocks acceptance without changing the original workspace. Declined, cancelled and consumed invitations cannot be reused.

### Guest links

| Entry point | Authority | Scope |
| --- | --- | --- |
| `/wedding/{slug}` | Published site | Public fields and selected events only |
| `/invite` | Personal invitation | Read assigned events and update one party's replies until the deadline |
| `/gallery` | Private gallery grant | Browse albums and download active images |
| `/upload` | Event QR grant | Contribute photos to one ceremony only |

Use independent random credentials for each purpose. Deliver the secret in the URL fragment, exchange it through a POST body and clear the fragment from browser history. Use a short-lived, purpose-specific cookie for subsequent calls. Check the underlying grant's current version and status each time, including after an exchange. Disable email click tracking and exclude private pages from indexing, analytics and referrer sharing.

Store a lookup digest for each private link. For links that organizers must copy or resend, keep a separately encrypted copy protected by a server-held key. Allow retrieval only after authorization. Replacing a link rotates its secret and invalidates prior exchanges. Keep replies keyed to the party and event so they survive rotation. Warn that forwarding a live link shares its permissions.

## 4. Data model

Use shared Atlas collections. Each wedding-owned document carries `weddingId` and timestamps. Use ObjectIds internally and serialize IDs as strings. Store instants in UTC and retain the display time zone, initially `Asia/Kolkata`. Keep calendar-only values such as the wedding date as local dates.

### Collections and indexes

These are implementation proposals. The most important modeling decision is to store one **assignment with its current reply** per party and ceremony. An assigned party can be pending. A party without an active assignment cannot reply.

| Collection | Core fields or rule | Index or constraint |
| --- | --- | --- |
| `users`, `sessions`, `account_tokens` | Account status, password hash, session and verification/reset digests | Unique normalized email and unique token digests in their collections. TTL on expiry for cleanup. |
| `weddings` | Couple, title, date, zone, location, cover, state, deletion deadline | One document per workspace |
| `memberships` | User, wedding, role, optional side, status | Unique active `userId` across weddings. Unique `weddingId` among active owners. |
| `member_invites`, `ownership_transfers` | Target, status, expiry, initiating owner | One pending transfer per wedding. Match verified invite recipient. |
| `events` | Name, start, end, zone, venue, address, map, instructions, dress code, YouTube URL | `(weddingId, startsAt)`. Multiple events can share a date. |
| `guests` | Primary name, optional email and phone, side, category, notes, first invitation handoff | `(weddingId, normalizedName, _id)`. Shared family contacts are allowed. |
| `event_assignments` | Guest, event, active flag, reply, party size, revision | Unique `(weddingId, eventId, guestId)`. Also index `(weddingId, guestId, active)`. |
| `access_grants` | Purpose, scoped resource, digest, version, status, optional RSVP deadline | Unique digest. One active grant per wedding, purpose and resource. |
| `email_batches`, `email_jobs` | Confirmed selection, recipient, status, attempts, next run, lease and provider result | Unique `(batchId, guestId)` for guest jobs. Index `(status, nextAttemptAt)` and lease expiry. |
| `expenses` | Integer paise, paid date, side, category, creator, optional event, vendor and receipt | `(weddingId, paidOn)` and unique create request key within wedding |
| `vendors`, `tasks` | Vendor status and event references. Task assignee, status, due date and optional event. | Wedding plus vendor status or task assignee and due date |
| `websites`, `albums`, `media` | Published revision, event albums, storage keys, size, lifecycle status and expiry | Unique site slug and object key. Index albums by wedding and media by status and expiry. |
| `action_records`, `job_runs` | Minimal sensitive action history and scheduled run outcomes | Actor or job name plus timestamp. Exclude credentials and message bodies. |

Use partial unique indexes for active records and verify indexes during deployment. A unique owner index prevents two owners. The service also prevents the last owner from leaving. MongoDB TTL deletion can lag, so every read checks expiry explicitly. Never rely on TTL to remove R2 objects.

Use a transaction for related changes that must succeed together, such as workspace creation with its first owner. Pass the same Mongoose session to every operation. Keep external email and file operations outside transactions because a retry may repeat the transaction callback.

### Event and guest changes

- Allow suggested or custom ceremony names. Show the time zone and reject an end before the start. Derive the countdown from the wedding date.
- Store one primary contact per party. Name is required. Email is required only for email delivery. A party without email can still receive a copied link.
- Removing an assignment makes it inactive immediately. Exclude it from the invitation, counts and pending reminders. A deliberate reassignment starts pending to avoid reviving an old answer.
- Before deleting a ceremony, show impacted records. Block deletion until expenses and albums have been detached or reassigned. Confirm changes to tasks and vendor links, then retire the event, its QR grant and active assignments. Never cascade-delete expenses or albums.
- A CSV import previews invalid rows and likely duplicates. Revalidate on confirmation and identify each accepted row by import ID and row number so retries cannot duplicate guests. Apply current filters and permissions to exports. Omit private credentials and neutralize spreadsheet formulas in untrusted cells.

## 5. API contracts

Routes below are relative to `/api/v1`. They illustrate the first implementation. A route resolves the caller's wedding or guest scope on the server.

| Method and path | Caller | Contract |
| --- | --- | --- |
| `POST /auth/register`, `/auth/login`, `/auth/logout` | Account holder | Register, establish or revoke an account session |
| `POST /auth/verify`, `/auth/forgot-password`, `/auth/reset-password` | Account holder | Verify email or complete recovery with a single-use token |
| `POST /wedding`, `GET /wedding`, `PATCH /wedding` | Eligible account or member | Create one workspace, read details or edit allowed fields |
| `POST /members/invitations`, `DELETE /members/{id}` | Owner | Invite or remove a member subject to owner rules |
| `GET /events`, `POST /events`, `PATCH /events/{id}` | Member or organizer | List or manage ceremonies according to role |
| `POST /guests`, `PUT /guests/{id}/events` | Organizer | Create party or replace its assigned event set |
| `POST /guests/{id}/invitation/rotate` | Organizer | Replace the personal link and preserve replies |
| `POST /guest/exchange`, `GET /guest/invitation` | Guest | Exchange a scoped credential and load assigned events |
| `PUT /guest/events/{eventId}/rsvp` | Invitation holder | Replace a single assigned response |
| `POST /email-batches/preview`, `POST /email-batches` | Organizer | Preview recipients, then explicitly confirm the frozen selection |
| `GET /email-batches/{id}`, `POST /email-batches/{id}/retry` | Organizer | Inspect recipient results or retry eligible failures |
| `GET /dashboard` | Member | Return permitted, current aggregates |
| `POST /uploads`, `POST /uploads/{id}/complete` | Scoped contributor | Issue a temporary upload grant, then validate and publish one object |

Use `200` for completed reads and changes, `201` for new resources and `202` for accepted batches. Return `400` for malformed input, `401` for a missing session, `403` for a forbidden role, `404` for an unavailable or out-of-scope resource, `409` for a state conflict and `429` for throttling. Return a safe request ID on errors. For example, a stale browser tab may receive the following response.

```json
{
  "error": {
    "code": "RSVP_VERSION_CONFLICT",
    "message": "This reply changed on another device. Refresh to see the latest answer."
  },
  "requestId": "req_example_42"
}
```

For creates that can be repeated accidentally, accept an `Idempotency-Key` and bind it to the actor, operation, wedding and request fingerprint. Persist the result with the write. Return the original result on replay and reject a different payload under the same key. Use cursor pagination with a stable ID tie-breaker for large lists. Allowlist filters and update fields.

## 6. Attendance and dashboard

### Saving a response

A guest can submit `{"status":"ATTENDING","attendeeCount":3,"revision":2}`. Require a positive whole number including the primary invitee, with no organizer-defined cap. A decline has a count of zero. Pending is the initial unanswered state.

```mermaid
sequenceDiagram
    participant G as Guest
    participant S as RSVP service
    participant M as Atlas
    participant O as Organizer
    G->>S: Save one event response
    S->>M: Check grant, deadline and active assignment
    alt Revoked, unassigned or closed
        S-->>G: Reject change without writing
    else Eligible
        S->>M: Replace reply if revision matches
        M-->>S: Saved reply or revision conflict
        S-->>G: Show saved count or latest reply
    end
    O->>S: Refresh dashboard
    S->>M: Aggregate current active assignments
    M-->>S: Party totals and headcounts by event
    S-->>O: Updated permitted totals
```

Use the server clock. At the deadline a valid grant becomes read-only. A revoked grant reveals nothing. Match the wedding, party, event, active state and expected revision in the write. A matching repeat of the saved answer returns success. A conflicting stale edit returns `409`. Avoid blind upserts, which could recreate a removed assignment. In the same transaction, update the grant’s last-used time only if its version is current and it is still open. Abort on a failed match. This makes a concurrent revocation or deadline change conflict with the save.

### Counting rules

For each active ceremony, group active assignments by reply. **Invited parties = attending + declined + pending.** Confirmed people equal the sum of attending party sizes. Response coverage equals attending plus declined parties divided by invited parties. Show “No assigned guests” when there are none.

| Party | Haldi | Wedding | Reception |
| --- | ---: | ---: | ---: |
| Rajesh Sharma | 2 | 5 | 4 |
| Neha Gupta | Pending | 3 | Declined |
| Amit Verma | Uninvited | 2 | Pending |
| **Confirmed people** | **2** | **10** | **4** |
| **After Rajesh changes Wedding to 3** | **2** | **8** | **4** |

The Wedding count falls by two. Saving the same response again keeps it at eight. Haldi has two invited parties and one pending reply. A sum across ceremonies would count repeat attendees more than once.

On refresh, return the countdown, upcoming events, event count and authorized summaries. Count primary invitees once per wedding. Count a party as emailed only after its first successful invitation handoff. Reminders, link copies and resends never increase that count. Report delivery errors separately.

## 7. Invitations and email jobs

**The organizer starts every invitation and reminder.** Cron processes work already authorized by that action. It never selects a new audience or starts an unsolicited reminder campaign.

1. **Preview.** Apply the organizer's event and response filters. Show the count and list missing or invalid addresses separately. Confirmation fixes the recipient set. If it changes materially before confirmation, refresh the preview.
2. **Persist.** Save a batch and one job per eligible party with an idempotency key. Record the template version, event filter, destination revision and invitation version. Use the couple's names, organizer message and personal link. Keep secrets out of job logs.
3. **Start immediately.** Claim a small first group during the request within a fixed time and provider budget. Return the batch ID and counts, including queued recipients. Verification, password resets and membership invitations use the immediate account flow. Reserve email capacity for these messages.
4. **Resume.** A protected daily cron handler claims eligible jobs in bounded groups until its time or quota budget is reached. An authorized “Continue sending” action can run the same processor sooner. Reloading the dashboard only reads status.
5. **Recheck.** Immediately before handoff, revalidate workspace state, sender permission, destination, assignment, grant version, deadline and original filter. Skip a pending-only reminder if the guest has responded. If the address or link changed, require a fresh send. Never silently add a recipient.
6. **Record results.** Persist provider acceptance and message ID. “Sent” means the provider accepted the email. Delivery remains unconfirmed. A manual retry selects failed recipients only.

| Job state | Transition or recovery |
| --- | --- |
| `PENDING` or `RETRY_WAIT` | Atomically claim one due job with an expiring lease, worker ID and attempt number. |
| `PROCESSING` | Only the lease holder can finalize. Reconcile expired leases before claiming again. |
| `SENT` | Terminal. Update the first invitation timestamp once. Exclude from retries. |
| `SKIPPED` | No longer eligible. Show a reason such as “Already replied”. |
| `FAILED` | Invalid address or exhausted attempts. Show what the organizer can correct. |
| `UNKNOWN` | Provider may have accepted the email before a timeout. Reconcile before another send. |

Use a stable provider idempotency key per job and an identical payload for retries. A deliberate resend gets a new job. With Resend, the provider remembers a key for 24 hours. A daily retry could occur later. If the outcome is uncertain beyond that window, require reconciliation rather than automatically sending a duplicate. Back off after throttling and retry transient errors within a proposed three-attempt budget.

**Pilot capacity.** Vercel Hobby allows one run per cron job per day, within the scheduled UTC hour, with no automatic retry of a failed invocation. If using Resend Free, plan for 100 emails per day and 3,000 per month across the account. Five hundred invitations need at least five quota days, longer with account traffic. Show remaining jobs and warn when a campaign may miss its deadline. Verify the sending domain before using external test inboxes. See [provider references](#13-technical-references).

## 8. Planning and administration

### Actual spending

Store amounts as integer paise and display INR using Indian digit grouping. Require title, date, category and one paying family. Allow notes, a private receipt, a ceremony and a vendor. Check the creator for family-member edits. Summaries and CSV exports use the same date and category filters.

Aggregate from expenses once per record. Keep unassigned expenses in overall totals. Joining a vendor's event list must never multiply the expense. The PRD example provides a useful reconciliation.

| Entry | Event | Paying family | INR |
| --- | --- | --- | ---: |
| Venue | Wedding | Bride | 2,00,000 |
| Catering | Wedding | Groom | 1,50,000 |
| Photography | Reception | Bride | 50,000 |
| Decoration | Reception | Groom | 75,000 |
| **Total** | **All events** | **Both** | **4,75,000** |

Bride's family paid ₹2,50,000 and groom's family paid ₹2,25,000. Reception totals ₹1,25,000. Attaching a vendor to photography leaves every total unchanged. The tracker covers spending only. It excludes budgets, installments, splits, balances and settlements.

### Vendors and tasks

**My Vendors.** Save name, category, contact details, address, website, notes, assigned ceremonies and status. Support Shortlisted, Contacted, Booked and Rejected. Count each booked vendor once. Removing a vendor preserves linked expenses and their historical label.

**Discovery.** Query by area, name and category through a server-side adapter. Present permitted ratings, contacts and map links. Keep provider data separate from organizer-entered details. Verify attribution, storage terms and quotas before enabling a provider. On timeout, preserve manual creation and editing. Vendor accounts, purchases and internal reviews are out of scope.

**Tasks.** Copy editable checklist suggestions into the workspace. Allow custom tasks with title, description, category, priority, assignee, due date and optional event. Validate the assignee's current membership. Offer My Tasks and All Tasks with filters. An incomplete task becomes overdue after its local due date. Completed tasks contribute to progress and clear overdue status. Display an empty prompt when there are no tasks.

### Platform administration

Use a separate platform permission for account status, workspace metadata, storage usage, templates, checklist suggestions and reported content. A platform role confers no wedding membership. Restrict moderation reads to the reported item. Deactivating an account revokes its sessions.

Keep application diagnostics simple. To meet PRD ADM-02, persist a small record of sensitive actions such as ownership transfer, role removal, deletion or moderation. Capture actor ID, action, target ID, time and a minimal description of the change. Exclude credentials, private URLs, contact details and file contents. A dedicated audit dashboard is outside the pilot.

## 9. Website and private media

### Publishing

Store draft configuration and a published snapshot separately. Start with template choices such as Traditional Indian, Modern Minimal and Floral. Preview requires organizer permission. Publish only approved names, story, welcome text, theme, public photos, countdown and selected event details. Recheck current publication and event visibility at read time.

Accept valid YouTube Live links per ceremony. Render a link to YouTube only while published. Unpublishing removes public access without revoking invitations. The public response never includes guest records, private album keys, QR credentials or RSVP URLs.

### Upload and download

Keep gallery images, receipts and public site assets in distinct storage paths and permission scopes. Use generated object names. An event QR code starts an upload for its ceremony only. Organizers can print or download the QR code, disable contributions and delete photos.

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Next.js media service
    participant M as Atlas
    participant R as Private R2
    B->>A: Request upload for one image
    A->>M: Verify scope and reserve storage
    A-->>B: Upload ID and short-lived PUT URL
    B->>R: Upload to temporary object
    B->>A: Finalize upload ID
    A->>R: Read and validate uploaded bytes
    A->>M: Recheck active grant and event
    A->>R: Store verified image under a fresh key
    A->>M: Commit ready metadata and actual size
    A-->>B: Return accepted image or specific error
```

1. Display supported formats and limits before selection. Proposed pilot values are JPEG, PNG and WebP, 10 MB per photo, 20 per selection and 1 GB of gallery storage per wedding. At 3 MB per original, 1 GB fits about 333 originals before previews. Confirm limits against a representative album.
2. Reserve quota atomically. Issue a short-lived PUT for a unique temporary object. Limit browser CORS to approved origins and methods. Cap concurrent uploads and attempts by grant. A direct upload can consume staging space before validation, so bound temporary storage and sweep abandoned files.
3. Inspect actual size, image signature, decode result and pixel dimensions. Reject corrupt or oversized images individually. Save only the verified bytes to a distinct final key. A still-valid PUT must never overwrite a published photo. Generate optimized previews and strip location metadata from previews.
4. At commit, recheck the grant version, expiry, event and workspace state. For organizer uploads, recheck membership and permissions instead of the QR grant. Publish each valid photo immediately after automated validation. Completion is idempotent by upload ID. Release failed reservations and clean up orphan objects. Show progress, errors and retry per file.
5. Check current gallery access and image status on every download authorization. Issue a short-lived GET for one object. A revoked gallery link cannot request more URLs. An already issued R2 URL can remain usable until expiry, and a downloaded file cannot be recalled. Keep that interval short and explain this to organizers.

### Retention

Calculate `galleryExpiresAt` from the wedding date and the chosen six- or twelve-month interval in its time zone. Display the exact date. Proposed warnings are 30, 7 and 1 day before expiry. Keep these distinct from manually triggered RSVP reminders.

At expiry, block new gallery reads, download grants and uploads even if cleanup is delayed. A daily job deletes originals and previews, retries partial failures and removes media records after object deletion succeeds. This policy leaves receipts, website assets, guest lists and RSVP data intact.

## 10. Ownership and deletion

| Action | Required behavior |
| --- | --- |
| Transfer ownership | Current owner confirms their password and nominates an active member. The recipient must accept. Until then the original owner remains responsible. |
| Accept transfer | Recheck the parties and workspace. Demote the original owner, promote the recipient and close the request in a transaction. Reject stale or competing requests. |
| Delete an owner account | Require completed transfer for an existing workspace. A sole owner must first invite a successor. Deleting a personal account cannot silently delete a wedding. |
| Non-owner deletes their account | Revoke sessions and membership. Clear or reassign open tasks and preserve shared records with a neutral former-member label. |
| Request workspace deletion | Owner confirms password and the affected wedding. Set `PENDING_DELETION` and `purgeAt` for 30 days later. Immediately hide the website, disable private access and stop outgoing batches. |
| Restore workspace | During the recovery window, the authenticated owner can restore through a dedicated recovery route. Keep old links revoked, publishing off and cancelled mail paused until explicitly reauthorized. |
| Permanently purge | After the deadline, reject restores. Delete scoped R2 objects and dependent documents in resumable batches. Delete the workspace last and retain only the minimum cleanup evidence. |

Keep pending-deletion membership slots reserved to prevent a restore from creating two active weddings for a user. Normal gallery expiry still applies during the recovery window. Explain that restoration cannot recover previously expired or independently deleted photos.

## 11. Deployment and recovery

### Environments and delivery

| Resource | Development | Production |
| --- | --- | --- |
| Application | Local Next.js with fictional data | Vercel production deployment |
| Atlas | `mmm_dev` with restricted development credentials | `mmm_prod` with separate least-privilege credentials |
| R2 | `mmm-dev` with test objects | `mmm-prod` with private production objects |
| Email | Local capture or approved test inboxes | Verified domain with sending limits |
| Scheduling | Manually invoke protected handlers with test credentials | Daily Vercel Cron using a production-only secret |

Keep secrets in local ignored environment files and Vercel server-side settings. Validate required values at startup. Examples include `MONGODB_URI`, `APP_ORIGIN`, `CRON_SECRET`, the link encryption key, R2 credentials and the email API key. Never expose secrets through `NEXT_PUBLIC_` variables. Preview builds must use isolated test resources and disabled real email.

**Deployment sequence.** Install from the lockfile, type-check, lint and build. Verify database indexes and any backward-compatible data changes. Run the manual checklist with fictional data. Deploy the same revision to production and smoke-test login, scoped reads and cron authorization without emailing guests. If a release fails, pause affected jobs and restore the previous compatible deployment. Review database changes separately before resuming.

**Scheduling.** Configure daily GET handlers at `/api/cron/email` and `/api/cron/maintenance`. Authenticate the Vercel bearer secret and reject missing or invalid credentials. Use a short run lease and bounded work per invocation. Vercel classifies Cron Jobs as a legacy feature. Keep the schedule configuration separate from the processor for future migration. Record start, completion, processed count and errors. Resume from durable job states after a timeout. An interrupted purge must tolerate an already deleted object.

**Cost and scale.** For planning, 100 weddings with 1,000 parties and three assignments each produce 100,000 guest records and 300,000 assignment records. These estimates still need load testing. Measure data and index size, query latency, function duration, pooled connections, email backlog and R2 usage before expanding. Reuse a bounded Mongoose connection pool across warm invocations. Page lists and keep photo bytes outside Atlas. Place compute and Atlas near each other where available.

Review hosting eligibility and costs before commercial use. Consider more frequent scheduling when delayed sends affect a wedding, larger Atlas capacity when connections or indexes become limiting, and separate image processing if measured runtimes exceed the function budget. Keep job logic callable outside the scheduler so its replacement does not change email rules.

### Diagnostics and failure handling

Use `console.info`, `console.warn` and `console.error` through a small logger. Include timestamp, request ID, severity, module, operation, duration and safe error code. Log route templates only. Keep private links, cookies, request bodies, provider credentials and signed object URLs out of logs. Vercel Hobby retains runtime logs for one hour. Review persistent batch and job summaries when investigating older problems.

| Failure | Visible behavior | Recovery |
| --- | --- | --- |
| Atlas unavailable | Show a retryable error and preserve form edits. Deny access if authorization cannot be verified. | Retry with the same operation key and check the saved result. |
| Email quota reached or cron missed | Show queued counts and last completed run. | Resume when quota permits. Recheck eligibility before sending. |
| File uploaded but finalization failed | Show pending or failed on that file only. | Retry the upload ID, then remove expired temporary objects. |
| Discovery unavailable | Show saved vendors and manual entry. | Retry discovery independently. |
| Stale or conflicting edit | Show the current record and explain which field changed. | Let the user review and resubmit without silently overwriting. |

### Backup and restore drill

Before accepting real wedding data, assign a backup owner and test an actual restore. Free-tier hosting alone does not establish a recovery plan. Atlas M0 offers an optional backup subscription. If the pilot stays free, use controlled, encrypted database exports stored separately and test them in isolation.

1. For a consistent pilot export, briefly pause writes and job processing. Capture data, index definitions, a timestamp and a manifest of active R2 objects. A database backup contains references only. Arrange a separate protected object copy before promising media recovery.
2. Restore to an isolated database with outbound email, cron and real public access disabled. Verify indexes and reconcile counts, expense totals and file references against the manifest.
3. Reapply membership removals, account disables, link revocations and deletions since the backup using separately retained change records. If current state is uncertain, keep access disabled pending owner verification. Invalidate restored sessions, recovery tokens and old private links.
4. Reconcile provider outcomes before resuming unsent jobs. Verify a removed member remains blocked and expired pictures stay unavailable. Record the backup age, actual restore duration and any unrecovered changes before reopening access.

Agree on acceptable data loss and downtime before the first live wedding. Start by testing daily exports and a same-day restore. These are proposed operating targets.

## 12. Manual release checks

Use fictional data, two isolated weddings and separate browser profiles. Record the build, environment, tester, time, expected result, actual result and pass or fail. Keep credentials and personal details out of screenshots. These checks describe application tests to perform when the features exist.

### Pilot run

- [ ] **1. Set up.** Create wedding A and invite a co-organizer. Both see the same three events. An account from wedding B cannot read or change A, even with a known record ID.
- [ ] **2. Assign.** Assign Rajesh and Neha to Haldi, Wedding and Reception. Assign Amit only to Wedding and Reception. Confirm eight active assignments.
- [ ] **3. Invite.** Preview recipients and send to controlled inboxes. In signed-out browsers, verify each link shows only that party's events. A copied link alone does not increment the sent count.
- [ ] **4. Respond.** Enter the [sample replies](#6-attendance-and-dashboard). Refresh and verify 2, 10 and 4 people. Change Rajesh's Wedding count to 3 twice. Refresh and verify 2, 8 and 4.
- [ ] **5. Follow up.** Preview pending Haldi parties. Only Neha qualifies. Confirm one reminder and verify only her inbox receives it. In a separate run, have her reply before the job starts and verify the job skips her.
- [ ] **6. Revoke.** Replace an invitation. The old link and an already open page lose access. The replacement shows saved replies. Remove a member and confirm the next protected request fails.

**Release gate.** All six steps must pass. Block the pilot on any private data exposure, lost reply, unintended reminder or incorrect event count. Complete the restore drill before live data. Ask five test guests to reply for two events on phones. The provisional usability target is four finishing unaided within two minutes.

### PRD acceptance coverage

| PRD checks | Manual verification beyond the happy path |
| --- | --- |
| AC-01, AC-02, AC-03 | Reject a second workspace, cancelled invite and stale member access. Changing a family side grants no additional permissions. |
| AC-04, AC-05, AC-06 | Public listing grants no RSVP. Remove one assignment and verify only its event changes. Block ceremony deletion while expenses or albums are attached. |
| AC-07 | Preview two valid and one invalid CSV row. Confirm twice using the same import. Exactly two records exist. |
| AC-08, AC-09, AC-10, AC-11 | Save a partial reply. Preview pending parties. Test the deadline, revoked link and a mixed batch. Retry only failures. |
| AC-12, AC-13 | Verify ₹4,75,000 total, ₹1,25,000 for Reception and both family totals. Remove a vendor and simulate a discovery outage. Preserve expenses. |
| AC-14, AC-15, AC-16 | Repeat the headcount edit. Complete three of four tasks for 75% progress. An overdue completed task clears its overdue flag. Check empty states. |
| AC-17, AC-18 | Inspect public responses for private data. Unpublish and retest the invitation. Upload two valid images and one unsupported file to Haldi, delete one and verify only one remains. |

For each release, repeat affected checks at 360 px and on desktop. Also test password-reset replay, simultaneous RSVP edits, duplicate cron calls, a provider timeout after acceptance, disabled QR uploads mid-transfer, ownership transfer rejection, restoration on day 29 and an expired recovery window. Use controlled test dates for time-dependent checks.

## 13. Technical references

Provider behavior and quotas are planning inputs as of 26 December 2026. Recheck limits before the pilot and before commercial use. The PRD governs product behavior. The following primary references support implementation choices.

| Area | Reference |
| --- | --- |
| Application | [Next.js server data access and Route Handlers](https://nextjs.org/docs/app/guides/backend-for-frontend) · [Vercel function limits](https://vercel.com/docs/functions/limitations) |
| Database | [Mongoose transactions](https://mongoosejs.com/docs/transactions.html) · [MongoDB unique indexes](https://www.mongodb.com/docs/manual/core/index-unique/) · [TTL cleanup](https://www.mongodb.com/docs/manual/tutorial/expire-data/) · [Atlas free cluster backups](https://www.mongodb.com/docs/atlas/backup/cloud-backup/free-cluster-backup/) |
| Account protection | [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [Sessions](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) · [Recovery](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) · [CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) |
| Media | [R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) · [OWASP file upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) |
| Email | [Resend quotas](https://resend.com/pricing) · [Idempotency window](https://resend.com/docs/dashboard/emails/idempotency-keys) · [Sender restrictions](https://resend.com/docs/api-reference/errors) |
| Operations | [Vercel Cron limits](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing) · [Cron authentication and failures](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs) · [Runtime log retention](https://vercel.com/docs/logs/runtime) |
