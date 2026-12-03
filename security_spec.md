# Security Specification: Synergy System Cloud State & Workouts

## 1. Data Invariants
- Each user profile `/users/{userId}` belongs strictly to `request.auth.uid == userId`.
- User data documents at `/users/{userId}/data/{docId}` can only be read and written by the authenticated owner (`request.auth.uid == userId`).
- Logged micro-workouts at `/users/{userId}/workouts/{workoutId}` require `incoming().userId == request.auth.uid == userId`.
- Users cannot read or write data belonging to other users.
- Unauthenticated requests are rejected across all paths.
- All IDs must be valid alphanumeric strings up to 128 chars (`isValidId`).

## 2. The "Dirty Dozen" Threat Scenarios
1. Unauthenticated user reading another user's state -> DENIED.
2. User A updating `/users/userB/data/appState` -> DENIED.
3. User A creating a workout under `/users/userB/workouts/w1` -> DENIED.
4. Setting a 2MB payload into stateJson beyond size limits -> DENIED.
5. Injected special characters or path traversal into userId or docId -> DENIED.
6. User attempting to forge another user's userId inside workout record -> DENIED.
7. Unauthenticated user listing workouts -> DENIED.
8. User trying to write to non-existent root collection -> DENIED (default deny).
9. Updating immutable fields on workout or profile -> DENIED.
10. Attempting to bypass auth via custom token headers -> DENIED.
11. Querying without owner check -> DENIED.
12. Attempting to tamper with system administration -> DENIED.
13. User A creating or reading `/users/userB/weekly_submissions/2026-W49` -> DENIED.
14. Injecting shadow/ghost fields (`isAdmin: true`) into weekly or monthly submission documents -> DENIED (`hasOnly` gate).
15. Writing invalid `weekId` / `monthId` format or oversized `snapshotJson` (>750KB) -> DENIED.
16. Rewriting or mutating an immutable `userId` field on a weekly or monthly submission -> DENIED.

