# Security Specification & Hardened Rules Audit

## 1. Data Invariants
1. A public user may only create a `bookings/{bookingId}` document with `status == 'pending'`, no payment fields, `createdAt == request.time`, and an atomic `calendar/{eventDate}` transition to `status == 'pending'` matching that `bookingId`.
2. A public user can never read, list, update, or delete any `bookings/{bookingId}` or `contactInquiries/{inquiryId}` document (strict PII isolation).
3. A public user can never overwrite a `calendar/{dateId}` document that is already `pending`, `booked`, or `unavailable`.
4. Only verified administrators (`isAdmin()`) may confirm (`booked`), cancel (`available`), or block (`unavailable`) calendar dates, or mutate `projects`, `services`, `pricing`, `siteContent`, `users`, and `admins`.
5. Public `list` queries on `projects`, `services`, and `pricing` strictly enforce `resource.data.visibility == true` or `resource.data.active == true` inside the rule itself.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated `get` / `list` on `/bookings` -> `PERMISSION_DENIED`.
2. Public `create` on `/bookings/{id}` with `status: "booked"` (skipping admin verification) -> `PERMISSION_DENIED`.
3. Public `create` on `/bookings/{id}` with an extra shadow field `isVerified: true` or `paymentStatus: "paid"` -> `PERMISSION_DENIED`.
4. Public `create` on `/bookings/{id}` without atomically setting `/calendar/{eventDate}` to `pending` -> `PERMISSION_DENIED`.
5. Public `update` on `/calendar/{dateId}` when `existing().status == "booked"` -> `PERMISSION_DENIED`.
6. Public `create` on `/calendar/{dateId}` with invalid date ID format or 1.5KB junk ID -> `PERMISSION_DENIED`.
7. Signed-in non-admin `create` on `/admins/{uid}` attempting privilege escalation -> `PERMISSION_DENIED`.
8. Signed-in non-admin `update` on `/users/{uid}` changing `role` to `"admin"` -> `PERMISSION_DENIED`.
9. Unauthenticated `list` on `/projects` without `visibility == true` constraint -> `PERMISSION_DENIED`.
10. Unauthenticated `create`/`update` on `/pricing/{itemId}` attempting to tamper with sample rates -> `PERMISSION_DENIED`.
11. Email spoofing check where `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
12. Public `create` on `/bookings/{id}` with spoofed client-provided `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`.
