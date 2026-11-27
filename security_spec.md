# TypeFlow Firestore Security Specification

## 1. Data Invariants
1. **Owner & Admin PII Isolation**: `/users/{userId}` documents contain personal email, status, and activity metadata. Only the authenticated verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) or an authorized Admin (`kushal.choudhary8949@gmail.com` verified or listed in `/admins/{uid}`) may read them. Public leaderboard collections (`/weeklyCompetitions`, `/weeklyCompetitions/{weekId}/entries`, `/weeklyWinners`, `/weeklySettings`) contain zero PII (no emails).
2. **Anti-Privilege-Escalation**: Non-admin users cannot set `role: "admin"` during creation, cannot mutate `role` during updates, cannot create or publish `/weeklyWinners`, and cannot clear `status: "suspended"` on their own `/users/{userId}` document.
3. **Suspended Account Enforcement**: Users whose `/users/{userId}.status == "suspended"` are blocked from updating their profile, submitting new `/testResults`, posting `/activityEvents`, or participating in `/weeklyCompetitions/{weekId}/entries`.
4. **Verified Leaderboard Entry Binding**: A `/weeklyCompetitions/{weekId}/entries/{userId}` record cannot be created or updated unless the parent competition is `'active'`, the parent `/users/{userId}` exists and is not suspended, `bestWpm <= 260`, and the referenced `users/{userId}/testResults/{bestResultId}` exists with matching `wpm`, `accuracy`, and `sessionType == 'test'`.
5. **Pre-Publication Privacy & Historical Immutability**: `/weeklyWinners/{winnerId}` documents are readable by public users **only** when `status == "published"`. Once a week's competition or winner record reaches `status == "published"`, non-admins cannot read drafts and published historical records are locked against silent modification or deletion.
6. **Notification Isolation & Immutable Audit**: `/userNotifications/{notificationId}` may only be created by admins, read/listed strictly by the matching `userId` owner (or admin), and updated by the owner solely to mark `read` / `readAt`. `/auditLogs/{logId}` is append-only for admins (`update` and `delete` denied).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated or ordinary user attempting `get`/`list` on `/users/{otherUid}`, `/activityEvents`, or `/auditLogs`.
2. Ordinary user attempting `create`/`update` on `/weeklySettings/config` to change prize amounts or lower `minAccuracy`.
3. Ordinary user attempting `get` or `list` on `/weeklyWinners` where `status == "pending_approval"` or `"approved"` before admin publication.
4. Ordinary user attempting `create` or `update` on `/weeklyWinners/{winnerId}` to crown themselves champion.
5. Ordinary user writing `/weeklyCompetitions/2026-W48/entries/{userA}` with `bestWpm: 250` pointing to a non-existent or mismatched `bestResultId` (score spoofing).
6. Suspended `userA` attempting to submit `/users/userA/testResults/res1` or update `/weeklyCompetitions/2026-W48/entries/userA`.
7. Ordinary user attempting to write `/weeklyCompetitions/2026-W47/entries/userA` after the competition week status is closed/published.
8. Admin or user attempting to mutate or delete a `published` `/weeklyWinners/{winnerId}` record to alter historical prizes or scores.
9. Authenticated `userB` attempting `get` or `list` on `/userNotifications` belonging to `userA`.
10. Authenticated `userA` updating `/userNotifications/{notifId}` to alter `prizeTitle`, `rank`, or `wpm` instead of only `read`/`readAt`.
11. Unverified email account matching `kushal.choudhary8949@gmail.com` (`email_verified == false`) attempting admin read/write (email spoofing).
12. Authenticated `userA` injecting shadow fields (`isVerified: true`) or oversized IDs into any collection.
