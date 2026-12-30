Version 1.0 / 25 December 2026 / Based on approved feature scope v3.0

An Indian wedding can have a different guest list, headcount and venue for every ceremony. Make My Marriage gives the couple and both families one place to coordinate those details. Each primary invitee can reply for their whole party without an account.

## What a successful wedding looks like

The organizers can tell the caterer how many people to expect at each event, see what each family has spent and know who owns the remaining tasks. Guests can find the right invitation, change a response and share photographs from their phones.

## Proposed release plan

Build the invitation and attendance workflow first. A solo developer can test it with a family while continuing to build the rest of the approved product. The release split below is a recommendation. All 15 modules remain in scope.

| **Release**             | **What ships**                                                                                                                                 | **Completion test**                                                                                     |
|-------------------------|------------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------|
| **Pilot MVP**           | Accounts, shared workspace, ceremonies, primary invitees, private RSVP links, email invitations, manual reminders and an attendance dashboard. | Two organizers coordinate three events and obtain correct headcounts after guests revise their replies. |
| **Planning release**    | Expense tracker, My Vendors, tasks, fuller dashboard, CSV tools and receipts.                                                                  | Both families see the same spending totals and can track assigned work.                                 |
| **Guest experience**    | Public website templates, YouTube links, private gallery, downloads and event QR uploads.                                                      | A guest can contribute and download photos without exposing an album publicly.                          |
| **Discovery and admin** | Nearby vendor search and platform administration screens.                                                                                      | Discovery failures leave saved vendors usable. Admin actions stay separate from wedding roles.          |

## Product boundaries

The first audience is couples and families planning one wedding. Professional planner accounts, wedding switching, accommodation and transport are excluded. The project is portfolio-first. Pricing, subscriptions and native apps are deferred.

The release plan, permission matrix and operational defaults are proposals for review. The product decisions in scope v3.0 remain the baseline.

# 1. Accounts, workspace and permissions

Modules 01 and 02 cover account access and family collaboration. The couple shares one workspace with invited family members. A guest never needs a workspace account.

## Joining a wedding

**ACCT-01 Registration and recovery.** Support email registration, verification, sign-in, sign-out, password change and reset. A signed-in member can update profile and account details. Used or expired recovery links cannot change a password.

**WORK-01 Setup.** The creator enters the couple’s names, wedding title, date and location. They can add a cover image and couple photographs, then edit the details. The date drives the wedding countdown.

**WORK-02 Membership.** Invite members by email with a role and optional family side. The recipient can accept or decline. A pending invitation grants no access. Show current members, allow role changes and revoke access when a member is removed.

## Proposed permissions for registered members

| **Action**                              | **Owner** | **Co-organizer** | **Family member**          |
|-----------------------------------------|-----------|------------------|----------------------------|
| **Manage members and roles**            | Yes       | No               | No                         |
| **Edit wedding details and ceremonies** | Yes       | Yes              | View only                  |
| **Manage guests, RSVP links and email** | Yes       | Yes              | No                         |
| **View spending for both families**     | Yes       | Yes              | Yes                        |
| **Record and correct expenses**         | Yes       | Yes              | Own entries only           |
| **Manage vendors**                      | Yes       | Yes              | View only                  |
| **Assign and update tasks**             | Yes       | Yes              | Update assigned tasks only |
| **Publish the site and manage albums**  | Yes       | Yes              | No                         |

## Access checks

**AC-01** A member of wedding A who opens a workspace invitation to wedding B cannot join B or create a second workspace. The original membership stays active. No wedding switcher appears.

**AC-02** After removal, a member’s next request for protected wedding information fails, even from an already open tab. A declined or cancelled invitation cannot be reused.

**AC-03** A family member can see both families’ spending. Changing the family label never grants access to membership, publishing or invitation controls.

# 2. Ceremonies and guest records

Modules 04 and 05 define who is invited to each ceremony. The primary invitee is the contact for a party. The party’s size can vary from one ceremony to another.

## Event details and assignments

**EVT-01 Ceremonies.** Create, edit or delete events. Offer Roka, Engagement, Haldi, Mehndi, Sangeet, Cocktail, Wedding and Reception as suggestions. Allow custom names and multiple events on the same day.

**EVT-02 Schedule.** Capture date, start and end time, venue, address, map link, description, dress code, instructions and optional YouTube Live URL. Show the time zone. Reject an end time before the start. Use India Standard Time by default.

**EVT-03 Relationships.** Each event can have its own guest list, replies, tasks, vendors, expenses, photo album and upload QR code. Website publication is a separate choice. A public listing grants no RSVP rights.

## Guest list operations

**GST-01 One record per party.** Store the primary name, email, phone, family side, category, event assignments and notes. Organizers can add, edit, remove, search and filter records. Do not collect separate spouse or child records.

**GST-02 Contact details.** Require a name. An email address is required for email delivery. A guest without email can still receive a copied invitation link through a channel the organizer chooses.

**GST-03 CSV tools.** Preview imports, identify invalid rows and flag likely duplicates for review. Let the organizer confirm valid rows before saving. Export the filtered guest list without private link credentials.

## Acceptance checks and proposed change rules

| **Check**            | **Expected result**                                                                                                                                  |
|----------------------|------------------------------------------------------------------------------------------------------------------------------------------------------|
| **AC-04 Assignment** | An organizer assigns one invitee to Haldi and Reception. The private page shows those two events even if Wedding is publicly listed.                 |
| **AC-05 Removal**    | Removing Reception from that invitee hides it from their link and removes their response from current Reception totals. Haldi stays unchanged.       |
| **AC-06 Deletion**   | Show affected records before deleting an event. Require linked expenses and albums to be detached or reassigned first. Never silently delete either. |
| **AC-07 Import**     | A file with two valid rows and one invalid row identifies the error. Confirming the valid rows creates exactly two records.                          |

# 3. Invitations, email and RSVP

Modules 06 and 14 track email delivery separately from guest responses. The product excludes card design, WhatsApp integration and SMS.

## Organizer workflow

**INV-01 Personal links.** Organizers set a deadline and generate one link per invitee. They can copy it into WhatsApp, resend it, revoke it or replace it. Replacement invalidates the old URL and keeps saved replies.

**MAIL-01 Invitations.** Send a simple email with the couple’s names, an invitation message and the personalized RSVP link. Support individual and bulk sends. Show the recipient count before sending and a result per recipient afterward.

**MAIL-02 Reminders.** Organizers filter by event or pending reply, preview recipients and manually send individual or bulk reminders. Only account actions trigger verification, password reset and member invitation emails.

**MAIL-03 Failures.** Show missing addresses separately from failed sends. Report a successful handoff as sent, without implying delivery. Allow retry for failed recipients without resending successful messages.

## Guest workflow

**RSVP-01 Event responses.** Without signing in, a guest replies separately to each assigned event. “Attending” requires a positive whole number including the primary invitee. There is no organizer-defined cap. “Declined” counts as zero. Unanswered events stay pending.

**RSVP-02 Changes.** Show the saved reply. Allow edits until the deadline. A later submission replaces the previous count for that party and event. A repeated submission must never add the same attendees twice.

## Acceptance checks

| **Check**               | **Expected result**                                                                                                           |
|-------------------------|-------------------------------------------------------------------------------------------------------------------------------|
| **AC-08 Partial reply** | A guest accepts Haldi for 3 and leaves Wedding unanswered. The guest appears in Wedding’s pending list only.                  |
| **AC-09 Reminder**      | Filtering for pending Wedding replies excludes accepted and declined parties. No email is sent until the organizer confirms.  |
| **AC-10 Deadline**      | After the displayed deadline, the guest can read a saved reply but cannot change it. A revoked link reveals no guest details. |
| **AC-11 Mixed batch**   | One invalid address does not block valid recipients. Retrying the failed row leaves all successful recipients untouched.      |

# 4. Expense tracking and vendors

Modules 07 and 08 answer two questions for the families. How much have we spent, and which vendors have we selected for each ceremony?

## Actual spending

**EXP-01 Expense entry.** Record title, amount in INR, date, category and the family that paid. An entry can include notes, a receipt, an event and a vendor. Allow authorized members to add, edit or delete an entry.

**EXP-02 Summaries.** Show total spend and totals by family, category, event and vendor. Filter by date and export matching records. Count each expense once, including entries with both an event and a vendor. Unassigned entries still count toward overall spend.

**EXP-03 Boundaries.** Each record has one paying family. Both sides can see both totals. Exclude budgets, recommendations, payment schedules, splitting, installments, outstanding balances, settlements and payment processing.

## Worked acceptance example

| **Expense**     | **Event** | **Paying side** | **Amount (INR)** |
|-----------------|-----------|-----------------|------------------|
| **Venue**       | Wedding   | Bride           | 2,00,000         |
| **Catering**    | Wedding   | Groom           | 1,50,000         |
| **Photography** | Reception | Bride           | 50,000           |
| **Decoration**  | Reception | Groom           | 75,000           |

**AC-12** The four entries total INR 4,75,000. The bride’s family paid INR 2,50,000 and the groom’s family paid INR 2,25,000. Filtering for Reception returns INR 1,25,000. Linking photography to a vendor leaves all these amounts unchanged.

## Selected vendors and discovery

**VEN-01 My Vendors.** Add a business manually or save a discovery result. Store category, name, phone, email, address, website, notes and assigned events. Search, filter, edit or remove entries. Track Shortlisted, Contacted, Booked or Rejected status.

**VEN-02 Discover Vendors.** Search nearby businesses by area, name and category. Show available ratings, contact details and map links. Google Places is a candidate provider. Vendor accounts, marketplace transactions and in-app reviews are excluded.

**AC-13** During a discovery outage, an organizer can still add and edit a vendor manually. Removing a saved vendor preserves expenses already recorded against it.

# 5. Dashboard, attendance and tasks

Modules 03 and 09 help both families see the next ceremony, the work that is overdue and the latest confirmed headcount.

## How the dashboard counts people

**DASH-01 Overview.** Show a countdown, upcoming ceremonies, event count, primary invitees and invitations sent. Count a primary invitee once for the wedding. Count a successful first invitation email once per invitee. Resends and reminders do not increase that figure. Copying a link alone does not prove it was sent.

**DASH-02 Event counts.** For each event, show invited parties, attending parties, declines, pending replies and confirmed people. Count the latest saved response for each assigned party. Uninvited parties are excluded from all counts for that ceremony.

| **Primary invitee**  | **Haldi** | **Wedding** | **Reception** |
|----------------------|-----------|-------------|---------------|
| **Rajesh Sharma**    | 2         | 5           | 4             |
| **Neha Gupta**       | Pending   | 3           | Declined      |
| **Amit Verma**       | Uninvited | 2           | Pending       |
| **Confirmed people** | 2         | 10          | 4             |

**AC-14** Wedding has 3 attending parties and 10 confirmed people. Haldi has 1 pending party. Reception has 1 decline and 1 pending party. Counts across ceremonies cannot establish a unique wedding-wide headcount.

**AC-15** Rajesh changes Wedding from 5 to 3. The total becomes 8. Sending the same response again keeps it at 8. Haldi and Reception remain unchanged.

## Tasks and responsibilities

**TASK-01 Checklist.** Start with editable suggestions such as confirming catering, preparing the guest list and booking photography. Organizers can remove suggestions or add custom tasks with a title, description, category, priority, assignee, due date and optional ceremony.

**TASK-02 Progress.** Support To Do, In Progress and Completed. Offer My Tasks and All Tasks, with filters by event, assignee and status. A task is overdue when its due date has passed and it is still incomplete.

**DASH-03 Planning summary.** Show total spending by family, booked vendors and pending, overdue and completed work. Count a vendor once even if booked for several events.

**AC-16** Completing 3 of 4 tasks shows 75% progress. Completing an overdue task clears its overdue status. With no tasks, show an empty checklist prompt.

# 6. Public website, private photos and livestream

Modules 10–13 give guests four ways to participate without signing in. Each link grants only the access described below.

| **Entry point**         | **What the visitor can do**                                        | **What stays separate**                                                 |
|-------------------------|--------------------------------------------------------------------|-------------------------------------------------------------------------|
| **Public website**      | Read published wedding details and follow published YouTube links. | No guest list, personalized RSVP links, private albums or upload links. |
| **Invitation URL**      | View assigned events and submit or revise one party’s replies.     | No access to other invitations or guest records.                        |
| **Private gallery URL** | Browse event albums and download photographs.                      | No permission to upload or delete photos.                               |
| **Event QR code**       | Upload photos to the specified ceremony.                           | No permission to browse the gallery or select another event.            |

## Website and livestream

**WEB-01 Publish.** Choose a ready-made template, edit colors and text, and add names, photographs, story, welcome message, countdown and selected event details. Preview, publish, share or unpublish the site. Proposed starting themes are Traditional Indian, Modern Minimal and Floral.

**LIVE-01 Watch.** Save, edit or remove a YouTube Live URL per ceremony. Show it on the public page only when published. Opening the link takes guests to YouTube. The product does not broadcast, host or record video.

## Gallery and QR uploads

**GAL-01 Organizers.** Create event albums, upload multiple photos, view, download and delete images. Share a private gallery URL and revoke or regenerate it. Anyone with a valid link can download photos, including a person who receives a forwarded link.

**QR-01 Guest contributions.** Generate a printable, downloadable QR code for each event. Organizers can disable uploads. Guests select multiple images and see progress and failures. Each successful photo appears immediately in its event album without manual approval. Organizers may delete it afterward.

**AC-17** A fresh visitor to the public site cannot obtain a private URL from the page. Unpublishing removes public access without invalidating private invitations.

**AC-18** Upload two valid photos and one unsupported file through the Haldi QR code. Show both successes in Haldi immediately and identify the rejected file. After an organizer deletes one photo, the gallery offers only the remaining photo for download.

# 7. Administration, privacy and reliability

Module 15 covers platform operations. The following controls are proposed release requirements. Protections for each feature apply as soon as that feature ships, even when dedicated administration screens come later.

## Platform responsibilities

**ADM-01 Administration.** A separate platform administrator can review registered accounts, workspace metadata and storage usage, disable or reactivate accounts, maintain templates and checklist suggestions, and handle reported content.

**ADM-02 Limits.** Administrative privileges do not convey wedding membership. Restrict moderation access to reported items. Record who performed a sensitive action, what changed and when. Exclude private link values from activity records.

## Quality requirements and verification

| **Area**                | **Proposed acceptance condition**                                                                                                                                                                     |
|-------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **Workspace isolation** | Using a resource identifier from another wedding returns no private data and makes no change. Enforce membership and role checks on every protected operation, including exports and downloads.       |
| **Private links**       | Use distinct, unguessable, revocable links for invitations, gallery access and uploads. A replaced link stops working immediately. Do not publish private URLs in search listings, logs or analytics. |
| **Photo handling**      | Validate image type and size before accepting a file. Display upload rules before selection. Reject invalid files individually. Disabling an event QR code prevents further uploads to that event.    |
| **Reliability**         | Repeated clicks or retries do not duplicate an expense, RSVP or email batch. Failed submissions show a retry option and never display a false success.                                                |
| **Mobile usability**    | At a width of 360 pixels, complete RSVP and photo upload without horizontal scrolling. Support keyboard navigation, visible focus, labels and text feedback for errors.                               |
| **Data recovery**       | Before accepting real wedding data, restore a test backup and reconcile guest assignments, responses and expense totals. Confirm that a removed member remains blocked.                               |

## Residual risks

A forwarded private link grants its holder access until revoked. Revocation cannot recall files already downloaded. Warn organizers when copying a link. Immediate guest photo publication also allows unwanted images to appear briefly. Keep deletion and upload disabling easy to find.

# 8. Pilot validation and release decisions

The pilot should establish whether two families can coordinate a multi-event wedding and trust the attendance figures. Use fictional data for the portfolio demo. The following test defines when the pilot is ready.

## End-to-end pilot test

| **Step**               | **Expected evidence**                                                                                                                             |
|------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------|
| **1. Set up**          | An owner creates a wedding and invites a co-organizer. Both see the same events. A user from a second test wedding cannot access them.            |
| **2. Assign guests**   | Use the three-party example on page 6. Assign Rajesh and Neha to all events and Amit only to Wedding and Reception.                               |
| **3. Invite**          | Send simple invitations to test inboxes. Open each private link in a signed-out browser. Check that guests see only assigned events.              |
| **4. Collect replies** | Reproduce the example. Verify headcounts of 2, 10 and 4. Change Rajesh’s Wedding count and confirm that only that event drops to 8.               |
| **5. Follow up**       | Preview pending recipients for Haldi. Only Neha qualifies. Send one manual reminder. Check that the other two parties receive nothing.            |
| **6. Revoke**          | Replace one invitation URL. The old link fails and the new one retains that party’s answers. Remove a member and verify immediate loss of access. |

## Measures for the first pilot

**Release gate.** All six steps must pass. Block the pilot if a private record is exposed, a response is lost, a reminder reaches an unintended recipient or an event count is incorrect.

**Usability target.** Ask five test invitees to respond for two events on their phones. Aim for at least four to finish unaided within two minutes. Record where anyone gets stuck. This target is provisional.

**Response coverage.** For each ceremony, divide accepted plus declined parties by assigned parties. Show “No assigned guests” when the guest list is empty. Track email failures separately so organizers can identify who needs follow-up.

## Decisions before implementation

Confirm the proposed pilot boundary and role matrix first. Before enabling media or discovery, select the external providers, upload limits, storage allowance and retention period. The business model can remain open through the pilot.
