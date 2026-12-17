# Security Specification (`security_spec.md`)

## 1. Data Invariants

1. **Default Deny**: All unspecified Firestore paths deny read and write access.
2. **No PII Storage**: Neither `participants` nor `questionStats` stores email addresses, phone numbers, home addresses, or passwords.
3. **Immutable Participant Identity**: Once created, `role`, `studentId`, `name`, `isTestAccount`, and `createdAt` can never be modified.
4. **Initial Score Zero-State**: Every newly created participant MUST start with `-1` for all four subject scores, `totalScore == 0`, `completedCount == 0`, and `completedAll == false`.
5. **Single-Attempt Subject Lock**: A subject score can transition from `-1` to a valid multiple of 10 (`0..100`) at most once. Already-completed subjects cannot be overwritten.
6. **Terminal State Locking**: Once `completedCount == 4` (`completedAll == true`), non-admin updates are permanently rejected.
7. **Mathematical Integrity**: `totalScore` MUST equal the sum of non-negative subject scores, `completedCount` MUST equal the count of non-negative subject scores, and `completedCount` MUST increment by exactly 1 on each update.
8. **QuestionStat Monotonic Increment**: `questionStats/{questionId}` can only initialize at `totalAttempts == 1` and only increment by `+1` on either `correctCount` or `wrongCount` per transaction.
9. **Server Timestamps**: `createdAt` and `updatedAt` MUST equal `request.time`.
10. **Path Variable Hardening**: All single-document operations enforce `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Shadow Field Injection on Create**: Creating a participant with an extra `"isAdmin": true` field -> MUST FAIL (`hasOnly` check).
2. **Pre-Inflated Initial Score**: Creating a participant with `koreanScore: 100, totalScore: 100` -> MUST FAIL (must start at `-1` and `0`).
3. **Invalid Score Step (Non-Multiple of 10)**: Updating `koreanScore: 95` -> MUST FAIL (`s % 10 == 0`).
4. **Score Out of Bounds**: Updating `mathScore: 150` -> MUST FAIL (`<= 100`).
5. **Total Score Mismatch**: Setting `koreanScore: 80` while claiming `totalScore: 400` -> MUST FAIL (sum invariant).
6. **Retaking Completed Subject**: Updating `koreanScore` from `60` to `100` -> MUST FAIL (`existing().koreanScore == -1`).
7. **Mutating Terminal Participant**: Updating any field after `completedCount == 4` -> MUST FAIL (terminal state lock).
8. **Identity Tampering**: Changing `studentId` or `name` during an update -> MUST FAIL (`affectedKeys().hasOnly(...)` + immutability check).
9. **Client-Forged Timestamp**: Submitting a client Date instead of `serverTimestamp()` -> MUST FAIL (`request.time` check).
10. **ID Poisoning**: Creating a document with a 200-char or symbol-injected ID -> MUST FAIL (`isValidId`).
11. **QuestionStat Counter Jump**: Updating `correctCount` from `1` to `999` -> MUST FAIL (`+1` monotonic rule).
12. **Public Deletion Attack**: Calling `deleteDoc` on `/participants/student_10315` as an unauthenticated user or unverified email -> MUST FAIL (`isAdmin()` requires verified admin email).
