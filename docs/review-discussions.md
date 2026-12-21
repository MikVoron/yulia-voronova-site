# Recipe review discussions

Each user keeps one editable rated review per recipe. Discussion messages have no stars and do not contribute to review counts or average ratings. Editing a review preserves its ID, original creation date, author reply and discussion. Quick star changes omit `text` and preserve the existing review text; an explicit text edit may clear it.

Registered users can add multiple messages under any review and edit/delete their own messages. Administrators can delete messages from other users. Authentication checks blocked accounts; moderation checks the current database role. Deleting a review also deletes its discussion, with an explicit warning in the UI.

Comment edits use `PUT /content/review-comments/:id`, matching the API's existing CORS method allowlist. Browser writes use `Auth.api` and the API hostname; the same-origin `/api` proxy is read-only. Native integration tests load the actual CORS methods from `server/index.js` and verify the edit preflight. The initial live verification found that `PATCH` was absent from that allowlist; the PUT correction and cache version `20261026-put` address that issue.

The existing single author reply and its helpful reactions remain in their original tables. They appear in the same chronological discussion as new messages and can still be edited. Administrators select their account or Yulia Voronova when creating each discussion message. Multiple messages can be attributed to Yulia in one discussion; the original account ID remains responsible for edits and deletion. Migration 084 adds nullable `as_author`, preserving historical automatic Yulia attribution for existing messages and older clients. Explicit attribution requires the current administrator role and is included in the idempotency check. The shared component is used by recipe pages and review modals on category and ingredient pages.

Replies to a named reviewer begin with their bold name or nickname and a comma. When the reviewer responds in their own thread, the server derives `replyToName` from the most recent other participant before that message, including existing replies from Yulia. A reviewer's addition before any other participant has replied needs no greeting. The API distinguishes missing names from display labels, including a nickname explicitly chosen as “Аноним”. A manually typed greeting is emphasized once. The message text remains independently editable. The separate review form appears above the discussion list, each reply identifies its intended recipient, and people who have not yet reviewed can go directly to their own review form. Client versions use `20261221-review-recipient`.

`scripts/install-review-recipients-20261115.py` installs eight named runtime files with pinned payload hashes and protected backups, checks API and public rendered/static responses, and rolls back those files on failure. It reuses checksum-pinned helpers from `install-review-identity-20261115.py`, installs/restarts the API before publishing the frontend, and performs no migrations, dependency installs or account/content writes. `--check` and `--verify` are read-only. Linux guard/rollback checks: `python3 scripts/__tests__/test_install_review_recipients.py`.

The 2026-11-15 identity fix changes only `server/src/review-discussions.js` at runtime. It preserves like fields and uses the same personal identity when creating, loading, and embedding discussion messages. No migration or frontend replacement is required. The scoped installer `scripts/install-review-identity-20261115.py` pins the manifest and payload hashes, accepts only the exact identity patch, refuses unexpected production changes, creates a protected file backup, restarts the existing API, and verifies installed bytes, permissions, health, process UID/GID and public discussion responses. Failed installation verification restores only that file. `--check` and `--verify` are read-only; installation requires interactive sudo.

Regression coverage: `server/__tests__/review-discussion-identity.test.mjs` verifies personal admin identity and preserved likes in create/list/summary paths. Browser fixtures cover recipe, category and ingredient views, including 320px and desktop. On Linux, run `python3 scripts/__tests__/test_install_review_identity.py` for eight temporary-file installer guard/rollback checks. No test comments are posted to production.

The initial review response includes up to five messages per review, fetched in one batch query, plus `commentCount`. Further pages contain at most 20 messages. The cursor is a comment ID within that review. A newly posted message appears immediately without advancing the cursor past unread messages. Each submission has a UUID request ID, unique per user, to prevent duplication on a network retry. Requests with a reused ID and different content or review are rejected.

## Files and deployment order

1. Apply `server/migrations/041_review_comments.sql` before installing the API. It creates only the new table, its index and grants, and can be rerun.
2. Install `server/src/review-discussions.js` with the updated `server/src/routes/content.js`, then use the established API release procedure.
3. Install `platform/review-discussions.js`, `platform/review-discussions.css`, and the updated recipe/category/ingredient HTML and page JS together.
4. Verify anonymous reading and a real authenticated discussion on desktop and mobile, including unchanged rating/count, moderation, legacy author replies and helpful reactions. Local fixtures do not prove production installation.

Rollback: restore the prior frontend and API together. Keep the additive comments table so messages are preserved. The API update requires the migration; publishing frontend assets alone does not enable writes.

The scoped release uses `scripts/build-review-discussions-release.cjs` to package exact committed Git blobs for 11 named files. `scripts/install-review-discussions-20261026.py check --manifest-sha <hash>` verifies staging and current production hashes without sudo. Its `apply` phase requires interactive sudo, validates the existing avatar module and DB prerequisites, creates a protected full DB dump and file checkpoint, dry-runs the additive migration with rollback, applies it, installs and checks the API before publishing frontend assets, and verifies the installed hashes. Failures roll back only the files installed by this run and retain the additive table. It restarts only the existing `smartplate-api` PM2 entry and never edits its profile/environment or the release/recovery subsystem. Keep the root-owned checkpoint for recovery; task scratch files and staging can be removed after live verification.

Installer guard and rollback tests: `python3 scripts/test-review-discussions-release.py` (temporary files only).

## Verification

Existing regression tests:

```powershell
cd server
node node_modules/vitest/vitest.mjs run __tests__/content.test.mjs __tests__/review-replies-ui.test.mjs __tests__/review-avatars.test.mjs
```

Browser scenarios use the actual three HTML/JS pages with local API fixtures. They cover desktop/mobile, owner/other/admin/guest, escaped text, an uncertain network outcome followed by retry, editing/deletion, pagination after posting, and editing the original review without creating another rating:

```powershell
node scripts/test-review-discussions-browser.cjs
```

The PostgreSQL integration script exercises actual SQL, JWT middleware and handlers, migration reruns, role grants, validation, ownership, anonymous avatar assignment, pagination, review editing and unchanged legacy data. It supports a disposable native PostgreSQL cluster with no TCP listener via `scripts/test-review-discussions-postgres.sh`. Never use a production connection string. No production environment file is loaded.

Native multiconnection verification passed on 2026-10-26 in a disposable PostgreSQL 16 cluster on the VPS, after explicit authorization to transfer the test package. Final test files passed SHA-256 checks. Two overlapping authenticated requests with one request ID returned 200/201 and created one message. The same integration script passed migration reruns, database role grants, JWT authentication, blocked-user handling, validation, ownership, admin moderation, pagination, unchanged ratings, review editing, legacy reply/reaction preservation, cascade deletion and PUT CORS preflight against the methods declared by the actual API entry point. Audit writes and the database module are replaced with isolated test dependencies; no production database or email is used.

Final checks: 56 focused Vitest cases, 8 installer guard/rollback cases, 7 fixture-backed browser scenarios, and the native PostgreSQL/CORS integration script passed. The disposable clusters and test packages were removed.

## Production verification, 2026-10-26

Runtime commit `e1f8969c81744e6b08b1a40a4eff9f7df7e3869d` was pushed to main and installed with `REVIEW_DISCUSSIONS_RELEASE_OK`. All 11 installed hashes matched its manifest. API health returned `status: ok, db: ok`; the API runs as UID/GID 997 with PID 883914.

Sixteen public response hash checks passed across the canonical plate domain and the legacy app domain, including its redirect and the exact server-rendered category document. Live API responses include `comments`/`commentCount`; the discussion page is readable; anonymous create/edit requests through the API hostname return 401; PUT CORS preflight permits the method. The same-origin `/api` proxy remains read-only.

The live recipe `cutlets-chicken-nuggets-cornflakes` was checked at 390 and 1366 px: the discussion and preserved author reply/helpful reaction render, guest reply links retain the recipe return URL, no horizontal overflow and no JavaScript page errors. Marker: `REVIEW_DISCUSSIONS_LIVE_OK`. Authenticated create/edit/delete behavior was tested with fixtures and the isolated PostgreSQL integration, without posting artificial production messages.

Protected rollback checkpoints are retained at `/root/smartplate-rollbacks/review-discussions-20261026-1wr7oweg` (initial release) and `/root/smartplate-rollbacks/review-discussions-20261026-3ow44gjp` (PUT correction). They contain DB dumps and file snapshots. Release staging, task scratch data and the temporary worktree can be removed after these checks; functional sources and regression tests remain in Git. Unrelated dirty-checkout changes and the release/recovery subsystem remain outside this release.
