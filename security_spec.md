# BudgetFlow Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}`, `/users/{userId}/preferences/budget`, and `/users/{userId}/expenses/{expenseId}` is readable, creatable, updatable, and deletable ONLY by the authenticated verified user whose `request.auth.uid == userId`.
2. **Verified Identity**: Access requires either `request.auth.token.email_verified == true` (Google Sign-In) or a verified Firebase Phone Auth token (`request.auth.token.firebase.sign_in_provider == 'phone' && request.auth.token.phone_number is string`).
3. **Immutable Identity & Timestamps**: `uid` / `ownerId` and `createdAt` can never change after document creation. `createdAt` and `updatedAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on update.
4. **No Orphaned Subcollections**: Creating a budget preference or expense document requires the parent `/users/{userId}` document to exist.
5. **Bounded Strict Schema**: Unknown/shadow fields are rejected on create (`hasAll` + `hasOnly`) and on update (`affectedKeys().hasOnly(...)`). All strings, numbers, and document IDs are strictly type- and size-bounded.
6. **Secure List Queries**: `allow list` on `/users/{userId}/expenses` enforces `resource.data.ownerId == request.auth.uid` so queries cannot bypass ownership. `/users` and `/users/{userId}/preferences` deny list operations entirely.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)
1. **Unauthenticated read/write**: Reading or writing `/users/alice/expenses/exp-1` with `auth == null`.
2. **Cross-user get (PII leak)**: User `bob` calling `get` on `/users/alice` or `/users/alice/expenses/exp-1`.
3. **Cross-user list**: User `bob` querying `/users/alice/expenses` with `where('ownerId', '==', 'alice')`.
4. **Identity spoofing on create**: User `alice` creating `/users/alice/expenses/exp-1` with `ownerId: "bob"`.
5. **Shadow/ghost field injection**: User `alice` creating `/users/alice` with extra field `isAdmin: true` or `role: "admin"`.
6. **Unverified email spoofing**: Auth token with `email: "mannptl261@gmail.com"`, `email_verified: false`, `sign_in_provider: "password"`.
7. **Immutable field tampering on update**: User `alice` updating `/users/alice/expenses/exp-1` to change `ownerId` or `createdAt`.
8. **Client-forged timestamp**: User `alice` creating `/users/alice/expenses/exp-1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
9. **Value poisoning (invalid amount / huge string)**: User `alice` creating an expense with `amount: -500` or `title: "a".repeat(500)` or `note: "x".repeat(2000)`.
10. **Invalid enum injection**: User `alice` creating an expense with `category: "Crypto"` or `currency: "BTC"`.
11. **ID poisoning**: User `alice` creating `/users/alice/expenses/bad$id!with*invalid chars` or an ID longer than 128 chars.
12. **Orphaned expense write**: User `alice` creating `/users/alice/expenses/exp-1` before `/users/alice` exists.
