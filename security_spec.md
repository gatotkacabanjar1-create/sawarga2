# Security Specification — SAWARGA SEJAHTERA Cloud Backup (Firestore)

## Data Invariants
1. Default-deny catch-all (`match /{document=**} { allow read, write: if false; }`).
2. All cloud backup collections contain sensitive civic/PII data (resident overrides, phone numbers, PIN overrides, complaints, audit logs) and are strictly **verified-admin only** (`request.auth != null && request.auth.token.email_verified == true && (request.auth.token.email == 'nagamijaya@gmail.com' || exists(/databases/$(database)/documents/admins/$(request.auth.uid)))`).
3. Every document carries an immutable `ownerUid` matching `request.auth.uid` on create and unchanged on update.
4. List queries strictly enforce `isAdmin() && existing().ownerUid == request.auth.uid`.
5. Every document ID matches `^[a-zA-Z0-9_\-]+$` with `size() <= 128`.
6. Every string, map, and list field enforces explicit type and upper-bound `.size()` limits.
7. Every create/update enforces strict key allowlists (`hasAll`/`hasOnly` on create, `affectedKeys().hasOnly(...)` on update) and server timestamp `request.time` for `updatedAt` (and `createdAt` on `/admins`).
8. ChangeRequest status transitions to terminal states (`APPROVED`, `REJECTED`) lock non-admin updates (and only verified admins can access these collections).

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/sawarga_overrides/row-1`.
2. Signed-in non-admin user read/list on `/sawarga_account_overrides`.
3. Email spoofing: `email == 'nagamijaya@gmail.com'` with `email_verified == false`.
4. Self-assigned admin: non-admin creating `/admins/{ownUid}` with `email: 'attacker@example.com'`.
5. Shadow field injection on `/sawarga_overrides/row-1`: extra field `isVerified: true`.
6. Identity spoofing: creating `/sawarga_tickets/tkt-1` with `ownerUid: 'other-uid'`.
7. ID poisoning: creating `/sawarga_overrides/` with 500-char ID or spaces/slashes.
8. Value poisoning: updating `sawarga_tickets/tkt-1` with `keluhan` > 4000 chars or boolean.
9. Client timestamp forgery: setting `updatedAt` to a past timestamp instead of `request.time`.
10. Invalid enum: creating `/sawarga_change_requests/chg-1` with `status: 'BYPASSED'`.
11. Unbounded array attack: creating `/sawarga_audit_logs/aud-1` with `changes` length 200.
12. Owner overwrite on update: updating `/sawarga_meta/latest` changing `ownerUid` to another UID.
