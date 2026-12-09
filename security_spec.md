# Security Specification — Sanderverse Cloud Save & Live Updates

## 1. Data Invariants
- Every `/playerSaves/{userId}` document is strictly private to `request.auth.uid == userId` (`ownerId == request.auth.uid`). No cross-user read, list, or write is permitted.
- `ownerId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
- All strings and arrays enforce strict upper bounds to prevent Denial-of-Wallet resource exhaustion.
- No PII (email, phone, address) is stored in `/playerSaves/{userId}`; authentication credentials remain isolated inside Firebase Auth.
- `/appReleases/{releaseId}` is read-only for clients (`get` only, no unbounded collection scraping) and writable exclusively by the verified admin (`beisander2@gmail.com` with `email_verified == true` or `/admins/{uid}`).

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/playerSaves/uidA`.
2. Authenticated user B reading `/playerSaves/uidA`.
3. Authenticated user A creating `/playerSaves/uidA` with `ownerId: "uidB"`.
4. Shadow field injection (`isAdmin: true`) during create or update of `/playerSaves/uidA`.
5. Oversized `displayName` (> 80 chars) or `outfit` (> 40 chars).
6. Oversized `injuries` array (> 3 items) or `gallery` (> 64 items).
7. Client-forged `createdAt` or `updatedAt` timestamp (not equal to `request.time`).
8. Mutating immutable `ownerId` or `createdAt` on update.
9. Invalid document ID path (`userId` > 128 chars or containing spaces/special chars).
10. Non-admin user creating or updating `/appReleases/current`.
11. Spoofed admin email with `email_verified: false` attempting write to `/appReleases/current`.
12. Blanket `list` query against `/playerSaves` by any signed-in user.
