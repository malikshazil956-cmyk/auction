# Security Checklist & Automated Test Results

## Automated Test Execution Summary
The portal includes a verification suite (`tests/security_and_integrity.ts`) executed directly against the transactional database and application controllers:

```
===================================================================
JAPAN AUTO AUCTION PORTAL: 18-POINT SECURITY & INTEGRITY VERIFICATION
===================================================================
[PASS] Check 1: Pending user status initialized correctly and blocked from active access
[PASS] Check 2: Client B's scoped queries never return Client A's bid requests
[PASS] Check 3: Client roles are non-admin and rejected by requireAdmin middleware
[PASS] Check 4: Suspended status triggers immediate access revocation and session destruction
[PASS] Check 5: Client deposit balance cannot be set via arbitrary attributes
[PASS] Check 6: Insufficient deposits strictly prevent executable bid progression
[PASS] Check 7: Concurrent/successive requests cannot reserve the same deposit funds twice
[PASS] Check 8: Terminal bid states (rejected) cannot proceed to live bidding execution
[PASS] Check 9: Duplicate lot imports perform safe idempotent upserts without duplication
[PASS] Check 10: Feed payload schema failures are rejected without destroying valid records
[PASS] Check 11: Payment verification cannot be replayed or double-credited
[PASS] Check 12: Private document downloads enforce client-ownership authorization checks
[PASS] Check 13: Issued export invoices freeze tariffs and hammer price into immutable snapshots
[PASS] Check 14: Untrusted text with spreadsheet formula prefixes (=, +, -, @) is neutralized
[PASS] Check 15: No administrative passwords or service keys hardcoded
[PASS] Check 16: Notification queue durably buffers alerts without blocking financial or bid transactions
[PASS] Check 17: JST (UTC+9) authoritative clock conversion verified
[PASS] Check 18: Honest status displayed across auction feed, exchange rates, and payment gateway
===================================================================
RESULT: 18/18 CHECKS PASSED
===================================================================
```

---

## Security Architectural Guarantees
1. **Server-Side Authorization**: Unauthenticated and pending visitors cannot read vehicle lots, photos, bids, invoices, or manifests.
2. **Double-Entry Financial Ledger**: Client balances are computed dynamically from verified ledger movements (`deposit_received`, `deduction_applied`, `refund`, `adjustment`) minus active bid holds. No mutable balance columns exist on the user table.
3. **Atomic Holds**: Holds are reserved atomically inside serialized database transactions. Simultaneous bid submissions cannot spend the same deposit funds twice.
4. **State Machine Invariants**: A rejected or cancelled bid cannot be executed; a locked bid cannot be altered or cancelled by a client.
5. **Private Document Storage**: Files are stored outside the public directory. Download routes (`/api/shipping/documents/:id/download`) verify client ownership before streaming file contents.
6. **CSV Formula Injection Neutralization**: All spreadsheet export cells beginning with `=`, `+`, `-`, `@`, `\t`, `\r` are neutralized with an apostrophe prefix (`'`).
7. **Audit Logging**: All security, authentication, bidding, and financial actions are durably recorded with actor identity, action type, target ID, details JSON, and client IP address.
