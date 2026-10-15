# Administrator Provisioning & Account Governance

## Zero Default Credentials Guarantee
In accordance with application security requirements:
- **No hardcoded administrative credentials exist** in the repository or code bundles.
- **No default admin accounts** are pre-seeded in the database.

---

## Initial Setup Wizard (Self-Locking)
When the application is started with an empty database:
1. The backend verifies whether `SELECT COUNT(*) FROM users WHERE role = 'admin'` equals zero.
2. If zero, the application activates the **First-Time Deployment Setup Wizard** at the root of the portal.
3. The company director / owner submits:
   - Full Legal Name
   - Corporate Email Address
   - Master Password (enforces min 10 characters, mixed case, numbers)
   - Dealership / Headquarters coordinates
4. The server creates the primary administrator account (`status = 'approved'`, `role = 'admin'`), records an immutable `auth.initial_admin_provisioned` audit log, and permanently disables the `/api/auth/setup-admin` endpoint.
5. Any subsequent attempts to call `/api/auth/setup-admin` return `403 Forbidden: Initial administrator provisioning is already completed and permanently disabled.`

---

## Administering Additional Users
Once logged in as an administrator:
1. Navigate to **Clients & KYC** (`/admin-clients`).
2. Review registration requests (`status: pending`).
3. View uploaded dealer certificates or trade licenses.
4. Set custom deposit requirements (default is ¥100,000 JPY; can be raised to ¥300,000 or ¥500,000 for high-volume traders).
5. Set optional client-specific export commissions.
6. Approve or reject with recorded reasons.
7. If a client defaults or breaches compliance, click **Suspend Account** to immediately invalidate all active sessions.
