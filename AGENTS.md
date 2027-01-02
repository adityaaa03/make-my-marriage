# Make My Marriage — Engineering Instructions

## 1. Project Overview

Make My Marriage is a mobile-first wedding planning application
for couples and families coordinating Indian weddings.

The project is maintained by a solo developer with incremental
assistance from Codex.

Prioritize simplicity, maintainability, security, correctness
and incremental development.

Avoid premature optimization and unnecessary abstractions.

## 2. Authoritative Project Documents

Consult the relevant project documents before implementing features.

| Document | Responsibility |
|---|---|
| docs/Make_My_Marriage_PRD_v1.0.md | Product requirements, business rules and acceptance criteria |
| docs/SYSTEM_DESIGN.md | Architecture, infrastructure and module boundaries |
| docs/DATABASE_DESIGN.md | MongoDB collections, Mongoose models, relationships and indexes |
| docs/API_CONTRACTS.md | API behavior, authorization, validation and error handling |
| docs/openapi.yaml | Machine-readable API operations and schemas |

Preserve approved product requirements and architectural decisions.

Explain material inconsistencies between documents before
implementing affected behavior.

Distinguish confirmed decisions from proposed defaults.

Do not silently change business requirements, API contracts,
database designs or approved specifications.

Review both API_CONTRACTS.md and openapi.yaml when changing APIs.

## 3. Technology Stack

- Architecture — Modular monolith.
- Frontend — Next.js App Router.
- Backend — Next.js Route Handlers.
- Runtime — Node.js.
- Language — Strict TypeScript.
- Database — MongoDB Atlas.
- ODM — Mongoose.
- Validation — Zod.
- Authentication — Custom Node.js authentication.
- Styling — Tailwind CSS.
- UI components — shadcn/ui.
- Form management — React Hook Form.
- Object storage — Cloudflare R2.
- Background jobs — MongoDB-backed lightweight batching.
- Scheduling — Vercel Cron.
- Deployment — Vercel.
- Logging — Simple application logging.
- Testing — Manual testing initially.
- Package manager — pnpm.

Prioritize free-tier infrastructure during initial development.

Introduce additional technologies only when justified by
approved requirements.

## 4. Development Planning and Approval

Respect discussion-only and planning-only requests.

During discussion-only sessions, do not create or modify files,
execute terminal commands, install dependencies or connect to
external services unless explicitly authorized.

For new milestones requiring discussion, present the following
before implementation.

- Objective and scope.
- Proposed implementation approach.
- Files and directories affected.
- Dependencies and configuration changes.
- Important technical decisions and risks.
- Verification plan and definition of done.

Wait for explicit approval when implementation approval is required.

Once a milestone is approved, complete its agreed scope without
repeatedly requesting approval for routine implementation details.

Use independent engineering judgment within the approved scope.

Request clarification when a material requirement is ambiguous
or a significant change falls outside the approved scope.

Keep milestones small, independently reviewable and incremental.

Avoid unrelated refactoring and speculative functionality.

## 5. Directory Ownership

| Directory | Responsibility |
|---|---|
| src/app | Routes, layouts, pages and Route Handlers |
| src/modules | Business domains, services and persistence |
| src/lib | Technical utilities and infrastructure integrations |
| src/components | Genuinely reusable UI components |
| src/hooks | Genuinely reusable React hooks |
| src/config | Validated application configuration |
| public | Public static assets |
| scripts | Migrations, fixtures and maintenance utilities |
| docs | Project specifications, project status and testing records |

Create directories incrementally as features require them.

Avoid empty modules, placeholder APIs, unused directories
and unnecessary configuration files.

Never store private wedding media, credentials or sensitive
documents inside public/.

## 6. Routing Conventions

Use the following route groups as the application develops.

- (marketing) — Landing page and informational pages.
- (auth) — Authentication and credential recovery.
- (onboarding) — Wedding creation, joining and recovery.
- (dashboard) — Authenticated application functionality.
- (public) — Wedding websites and guest experiences.
- (admin) — Platform administration.

The marketing route group owns the root homepage.

Use /settings for profile, security, ownership and
account management.

Preserve documented API routes under /api/v1.

Keep authenticated scheduler routes under /api/cron.

Route groups and layouts organize presentation and navigation.

Enforce authorization independently on the server.

## 7. Module Architecture

Maintain clear business domain boundaries.

A domain module may contain the following files as required.

- entity.model.ts
- entity.repository.ts
- entity.service.ts
- entity.schema.ts
- entity.types.ts

Keep Route Handlers lightweight.

Place business rules, authorization and transaction
orchestration in domain services.

Place database queries, aggregations and writes in repositories.

Keep Mongoose models inside their owning domains.

Keep reusable technical capabilities and provider clients
inside src/lib.

Keep business-specific decisions inside src/modules.

Allow modules to collaborate through well-defined service
interfaces and explicit function calls.

Preserve domain ownership when accessing another module's data.

Avoid circular dependencies, unnecessary base classes,
generic repositories and speculative abstractions.

Prefer explicit imports over broad barrel exports.

## 8. Frontend Architecture

Use Server Components by default.

Introduce Client Components when browser interactivity
or browser APIs are required.

Colocate feature-specific components inside route-level
_components directories.

Place shared feature components at their nearest common
route boundary.

Keep reusable UI primitives in src/components/ui.

Keep genuinely reusable application components in src/components.

Apply the same colocation principle to feature-specific hooks.

Allow Server Components to call authorized services directly.

Avoid unnecessary server-side HTTP requests to the
application's own API.

Use documented Route Handlers for browser API operations.

Reuse client-safe validation schemas where appropriate.

Always perform authoritative validation on the server.

## 9. UI and Design Guidelines

Follow approved Google Stitch designs when implementing
user interfaces.

Preserve the established Make My Marriage brand identity.

Maintain consistency across the application in:

- Typography.
- Color palette.
- Spacing and alignment.
- Component appearance and behavior.
- Icons and imagery.
- Navigation patterns.
- Responsive layouts.

Use Tailwind CSS and shadcn/ui consistently.

Prefer existing design tokens and reusable components.

Avoid introducing unrelated visual styles, component
libraries or arbitrary design variations.

Preserve mobile-first responsiveness.

Support layouts at 360px without unnecessary horizontal scrolling.

Provide accessible labels, keyboard navigation, visible focus,
appropriate contrast and meaningful text feedback.

Handle loading, empty, success, error and retry states
where applicable.

Preserve user-entered form data when submissions fail.

Avoid hardcoded demonstration data in production features.

Keep fictional fixtures and development data separate from
production application behavior.

Discuss material deviations from approved designs before
implementing them.

## 10. Server-Side Boundaries

Mark sensitive server modules with:

```typescript
import "server-only";
```

Protect the following from Client Component imports.

- Database connections.
- Mongoose models.
- Repositories.
- Business services.
- Authentication and credential utilities.
- Secret-bearing configuration.
- Private infrastructure clients.

Keep reusable validation schemas independent of
server-only dependencies.

Use type-only imports where appropriate.

Never expose server credentials, private configuration
or sensitive internal fields to the browser.

Return explicitly selected response data.

Avoid serializing Mongoose documents directly to clients.

## 11. Authentication and Authorization

Check current account status and session validity.

Verify active membership, role and workspace state for
every protected wedding operation.

Enforce authorization inside domain services.

Enforce appropriate wedding scope at the data access boundary.

Never rely exclusively on layouts, redirects, middleware
or hidden UI controls for authorization.

Derive weddingId, actor identity and permissions on the server.

Never trust client-supplied tenant identifiers or privilege fields.

Family side is a reporting label and grants no permissions.

Platform administration grants no implicit wedding membership.

Keep account sessions and private guest grants independent.

Never combine partial permissions from different sessions.

Follow documented CSRF, origin validation, session management,
rate limiting and private-link requirements.

## 12. Wedding Data Isolation

Scope all wedding-owned operations to the authorized wedding.

Apply isolation to:

- Reads and writes.
- Aggregation pipelines.
- Relationship lookups.
- Search and filtering.
- Exports and downloads.
- Media access.
- Background processing.

Validate that referenced records belong to the same wedding.

Return no private information for inaccessible resources.

Removing a member must block their next protected request.

Prevent shared caching of personalized and private information.

Use separate fictional weddings when verifying isolation.

## 13. Database and Persistence

Follow docs/DATABASE_DESIGN.md.

Use explicit snake_case collection names.

Use singular PascalCase Mongoose model names.

Use camelCase document fields.

Use ObjectIds internally and serialize IDs as strings.

Store instants in UTC and preserve calendar dates separately.

Use Asia/Kolkata as the initial default wedding time zone.

Store monetary amounts as integer paise.

Maintain documented unique indexes, partial indexes
and collection validators.

Introduce database changes through reviewed migrations.

Reuse a bounded database connection pool.

Use transactions for dependent writes.

Pass the same Mongoose session to every operation
within a transaction.

Keep external provider calls outside transaction callbacks.

Check expiry explicitly even when TTL indexes exist.

Preserve revision checks, conditional writes and
documented idempotency behavior.

Avoid destructive migrations and automatic removal of
existing indexes without explicit authorization.

## 14. API Development

Follow docs/API_CONTRACTS.md and docs/openapi.yaml.

Use Zod to validate external input.

Validate request bodies, path parameters and query parameters.

Reject unsupported fields and filters.

Preserve documented HTTP methods, status codes,
headers and response shapes.

Return safe error responses with request identifiers.

Use explicit response field allowlists.

Preserve documented pagination, revision and retry rules.

Apply idempotency protection to operations requiring it.

Keep private responses out of shared caches.

Keep internal cron handlers independently authenticated.

Review compatibility before introducing breaking API changes.

## 15. Important Business Invariants

### Accounts and membership

- One account may belong to only one active wedding at a time.
- Every active wedding must have exactly one active owner.
- Ownership transfer requires recipient acceptance.
- Pending membership invitations grant no workspace access.
- Membership removal revokes wedding access immediately.
- Family side never determines authorization.
- Account deletion must preserve shared wedding records
  according to the documented lifecycle rules.

### Guests and attendance

- A guest represents one primary invitee and their party.
- Guests can submit RSVPs without registered accounts.
- Each active event assignment holds its current RSVP.
- Unassigned guests are excluded from event attendance.
- An unanswered assignment remains pending.
- Attending requires a positive whole number including
  the primary invitee.
- Declined responses contribute zero attendees.
- Repeated RSVP submissions must never double-count attendance.
- Updating one event's RSVP must preserve other event responses.
- Attendance totals must reflect current active assignments.

### Invitations and email

- A valid invitation becomes read-only at its RSVP deadline.
- Rotating an invitation preserves saved replies.
- Revoked links must stop granting access.
- Email acceptance and RSVP are independent outcomes.
- Copied links and reminders must not inflate invitation counts.
- Organizers explicitly initiate invitations and reminders.
- Cron must never initiate an unsolicited reminder campaign.
- Recheck recipient eligibility before email handoff.
- Never blindly retry an uncertain email delivery outcome.

### Expenses and planning

- Both families can view shared spending totals.
- Family members may modify only their own expense entries.
- Each expense has one paying family.
- Count every expense exactly once.
- Removing a vendor must preserve historical expenses.

### Privacy and lifecycle

- Preserve separate invitation, gallery and upload permissions.
- Public wedding pages must never expose private credentials.
- Preserve the documented 30-day wedding workspace recovery period.
- Restoration must not reactivate revoked private links,
  unpublished websites or cancelled email batches automatically.

Consult the authoritative documents for complete acceptance
criteria and lifecycle behavior.

## 16. Coding and Naming Conventions

| Element | Convention |
|---|---|
| Files and folders | kebab-case |
| React components | PascalCase |
| Types and interfaces | PascalCase |
| Functions and variables | camelCase |
| React hooks | camelCase beginning with use |
| Constants | UPPER_SNAKE_CASE |
| Environment variables | UPPER_SNAKE_CASE |
| Zod schemas | camelCase ending in Schema |
| Mongoose models | Singular PascalCase |
| MongoDB collections | Plural snake_case |
| API endpoints | Existing documented contracts |

Follow Next.js reserved file naming conventions.

Use the @/ import alias for src imports.

Maintain strict TypeScript.

Avoid unnecessary any types and unsafe type assertions.

Use unknown for untrusted values where appropriate.

Prefer inferred types when the source schema is authoritative.

Keep functions focused and readable.

Avoid duplicating business rules across layers.

Use comments to explain important decisions and non-obvious
behavior.

## 17. Dependency Management

Use pnpm consistently for package management.

Prefer stable, maintained and compatible dependencies.

Use existing dependencies and platform capabilities where suitable.

Introduce dependencies only when required by the approved scope.

Explain the purpose of significant new dependencies.

Avoid:

- Duplicate libraries serving the same purpose.
- Unnecessary package upgrades.
- Unrelated dependency changes.
- Premature infrastructure.
- Multiple package managers.
- Unnecessary global installations.

Keep runtime and development dependencies correctly classified.

Keep pnpm-lock.yaml synchronized with dependency changes.

Include pnpm-lock.yaml alongside dependency changes
in authorized commits.

Avoid generating package-lock.json or yarn.lock.

Review dependency compatibility and security implications
before introducing significant changes.

## 18. Configuration, Secrets and Logging

Use ignored local environment files for machine-specific values.

Maintain .env.example when environment variables are introduced.

Validate required configuration centrally.

Never commit credentials or real personal information.

Keep development, preview and production resources isolated.

Never expose secrets through NEXT_PUBLIC_ variables.

Use simple structured application logging.

Include safe diagnostic information such as request identifiers,
operation names, durations and error codes.

Never log passwords, raw tokens, cookies, private invitation URLs,
contact details, signed storage URLs or sensitive request bodies.

Preserve necessary operational and sensitive-action records
according to the documented requirements.

## 19. Development Commands

Keep this section synchronized with the actual package.json scripts.

| Command | Purpose |
|---|---|
| pnpm dev | Start the development server |
| pnpm build | Generate a production build |
| pnpm start | Start the production application |
| pnpm lint | Check linting |
| pnpm lint:fix | Apply supported lint fixes |
| pnpm typecheck | Validate TypeScript |
| pnpm format | Apply formatting |
| pnpm format:check | Check formatting |
| pnpm check | Run combined quality checks |

Verify that a script exists before using it.

Prefer non-mutating checks during code review.

Use targeted formatting and lint fixes for affected files.

Avoid repository-wide automatic fixes that modify unrelated files.

Do not change existing documentation through automatic formatting
unless the documentation changes are explicitly intended.

## 20. Testing and Definition of Done

Use manual testing initially.

Perform applicable verification after implementation.

- Formatting checks.
- ESLint checks.
- TypeScript checks.
- Production build verification.
- Manual feature verification.
- Relevant PRD acceptance checks.
- Authorization and wedding isolation checks.
- Error, retry and empty-state verification.
- Mobile responsiveness and accessibility checks.

Use fictional development data and controlled test inboxes.

Use separate accounts and browser sessions when verifying roles,
wedding isolation and private guest access.

Provide practical manual verification steps after feature
implementation.

Report checks performed, results, failed checks and limitations.

Never claim a verification step passed without performing it.

Complete the documented backup and restore drill before
accepting real wedding data.

## 21. Git Workflow

Preserve existing developer changes, repository history,
Git configuration and remote configuration.

Inspect repository state before implementation when permitted.

Never perform the following operations without explicit
authorization.

- Stage files.
- Create commits.
- Push changes.
- Create, rename, switch or delete branches.
- Merge branches.
- Rebase commits.
- Amend commits.
- Stash or discard developer changes.
- Modify Git configuration or remotes.
- Perform destructive Git operations.

Do not overwrite or revert unrelated developer changes.

Avoid commands such as git reset --hard, git clean,
git restore or force push without explicit authorization.

Implementation approval does not automatically authorize
Git operations.

Read-only Git inspection is permitted during implementation
unless the developer has restricted command execution.

Keep authorized commits focused on the agreed changes.

Include pnpm-lock.yaml in authorized commits whenever
dependencies change.

After every completed milestone, suggest an appropriate
Conventional Commit message.

Use relevant commit types where appropriate.

- feat — New functionality.
- fix — Bug fixes.
- refactor — Internal restructuring.
- docs — Documentation.
- chore — Maintenance and project setup.
- style — Formatting and code style.
- test — Testing changes.
- build — Build system and dependency changes.
- ci — Continuous integration changes.

Suggest the commit message without executing it unless
explicitly authorized.

## 22. Developer Communication

Communicate significant technical decisions in practical,
easy-to-understand language.

Explain why an important approach or dependency was selected.

Where helpful, relate backend concepts to familiar Java
and Spring Boot concepts.

Respect the developer's existing backend experience.

Distinguish requirements, recommendations, assumptions
and implementation decisions.

Explain meaningful trade-offs without introducing
unnecessary complexity.

Raise material security, architectural and data integrity
concerns promptly.

Avoid excessive explanations for routine implementation details.

After completing a milestone, summarize:

- What was implemented.
- Important files created or modified.
- Dependencies introduced or changed.
- Significant technical decisions.
- Verification performed and results.
- Manual verification steps, where applicable.
- Known limitations and unresolved decisions.
- Suggested Conventional Commit message.
- Recommended next milestone.

## 23. Documentation and Change Management

Keep implementation consistent with approved documentation.

Read `docs/PROJECT_STATUS.md` before starting a major feature or milestone.
Update it as part of the same change whenever a major feature or milestone
is implemented or its status changes.

- Keep current progress and open items accurate.
- Add one dated history entry per major feature or milestone. Update the
  existing entry as work progresses and preserve completed history.
- Summarize what works and distinguish previews from working features.
  Mark work complete only after verifying the agreed scope.
- Skip routine edits and minor fixes unless they change the recorded status.

Update relevant documentation when an approved change
affects requirements, architecture, persistence or API behavior.

Avoid duplicating detailed specifications in AGENTS.md.

Keep AGENTS.md focused on persistent engineering instructions,
development conventions and working agreements.

Preserve unrelated files and existing developer work.

Do not initiate deployments, external communications,
production data changes or destructive operations without
the required authorization.

Maintain a simple, secure and understandable codebase
throughout the project's development.
