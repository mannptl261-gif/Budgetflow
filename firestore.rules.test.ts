/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Security Rules Test Suite Documentation (Phase 0 TDD)
 *
 * Verifies the "Dirty Dozen" adversarial payloads defined in security_spec.md
 * against firestore.rules when run with the Firebase Local Emulator Suite
 * (`@firebase/rules-unit-testing`).
 *
 * To run locally:
 *   npm install -D @firebase/rules-unit-testing vitest
 *   firebase emulators:exec --only firestore "npx vitest run firestore.rules.test.ts"
 */

export const DIRTY_DOZEN_CASES = [
  {
    id: 1,
    name: 'Unauthenticated read/write to /users/alice/expenses/exp-1',
    expect: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-user get (bob reading /users/alice PII or /users/alice/expenses/exp-1)',
    expect: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user list (bob querying /users/alice/expenses)',
    expect: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity spoofing (alice creating expense with ownerId: "bob")',
    expect: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow/ghost field injection (isAdmin: true / role: "admin" on profile)',
    expect: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unverified email spoofing (email_verified: false, non-phone provider)',
    expect: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable field tampering (changing ownerId or createdAt on update)',
    expect: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client-forged timestamp (createdAt != request.time)',
    expect: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Value poisoning (amount <= 0, title > 120 chars, note > 500 chars)',
    expect: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Invalid enum injection (category: "Crypto", currency: "BTC")',
    expect: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'ID poisoning (invalid characters or ID > 128 chars)',
    expect: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Orphaned expense write (creating expense before /users/{uid} exists)',
    expect: 'PERMISSION_DENIED',
  },
] as const;
