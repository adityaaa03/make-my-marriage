# Make My Marriage — Project status

## Current progress

**Milestone 02 is complete.** The app runs locally with a responsive
marketing homepage at `/`. Visitors can explore the sample wedding,
navigate between sections and expand the FAQ.

The dashboard, invitations and RSVPs use fictional data. Visitors cannot
yet create a wedding, sign in or submit a response. Account, contact and
legal actions currently show coming-soon messages. Database persistence
and business APIs are still pending.

## Milestone history

“Complete” means the agreed scope was implemented and verified locally.

| Milestone | Date | Status | What changed |
| --- | --- | --- | --- |
| 00 — Project scaffold and development tooling | 2026-12-30 | Complete | Set up Next.js App Router, React, strict TypeScript, Tailwind CSS, Node.js 24, pnpm, ESLint and Prettier. Added local development and verification scripts. |
| 01 — Shared server infrastructure | 2026-12-30 | Complete | Added startup configuration validation, request IDs, structured logging, input validation and safe HTTP responses for future API routes. |
| 02 — Marketing homepage | 2027-01-02 | Complete | Replaced the placeholder with the Stitch-based homepage, responsive navigation, sample dashboard, six feature cards, planning steps, guest previews, interactive FAQ and footer. |

## Open items

- Replace the coming-soon messages as the corresponding features become available.
- Before public launch, confirm usage rights for the Stitch photographs and review feature claims against what users can access.

See the [README](../README.md) for local setup and the [product requirements](Make_My_Marriage_PRD_v1.0.md) for the full product scope.
