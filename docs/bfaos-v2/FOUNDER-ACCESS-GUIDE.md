# Bhavya OS — Founder Access Guide

## Overview

Bhavya OS uses role-based access control (RBAC) to govern access to protected
administrative surfaces. The `/os` administrative area and its sub-routes are
restricted to users with specific roles:

| Role                                          | Can Access                                                |
| --------------------------------------------- | --------------------------------------------------------- |
| `admin`                                       | All OS surfaces (`/os`, `/os/admin`, `/os/mission`, etc.) |
| `trustee`                                     | `/os` and most sub-routes (except admin-only)             |
| `staff`                                       | `/os` and most sub-routes (except admin-only)             |
| `educator`, `researcher`, `builder`, `mentor` | Not `/os`                                                 |
| `student`                                     | Not `/os`                                                 |

By default, new users register with the `student` role. **No admin user is
created automatically.** A Founder account must be explicitly bootstrapped.

**Current status (2026-12-10).** The production database contains the founder
admin account and login has been verified end to end: sign-in redirects to `/os`
and the operator panels load. One platform limitation remains: see D-11 in the
Troubleshooting table below.

---

## Prerequisites

Before you can access `/os`, you must have an account with the `admin` role.
There are two ways to establish this:

### Option A: Bootstrap via environment variable (first-time setup)

If no admin exists yet, the bootstrap endpoint creates one. If the email was
already registered before bootstrap, that account is promoted to admin instead.

**Prerequisites:**

- Access to the server environment where the app is deployed
- Ability to set environment variables

**Steps:**

1. Set the following environment variables in your deployment environment. The
   password line below is a placeholder — never paste a real password into this
   repository, and never commit one to version control:

   ```bash
   export ADMIN_EMAIL="founder@bhavya-foundation.org"
   export ADMIN_PASSWORD="<strong-password-at-least-8-chars>"
   export ADMIN_NAME="Founder Name"
   ```

2. Run the bootstrap script:

   ```bash
   node apps/ai-institute/scripts/bootstrap-admin.mjs
   ```

   Expected output:

   ```
   INFO: No users exist. Creating first user as admin.
   SUCCESS: Admin user created.
     Email: founder@bhavya-foundation.org
     Role: admin
   ```

3. The build identity endpoint (`GET /api/build-identity`) will now reflect the
   commit that includes this change. Deploy the updated code to production.

4. Sign in at `https://bhavya-foundation.thebhavyafoundation.workers.dev/login`
   using the email and password you provided.

5. Navigate to `https://bhavya-foundation.thebhavyafoundation.workers.dev/os`
   to access the admin dashboard.

### Option B: Bootstrap via API (if users already exist)

If users already exist in the database but no admin has been created:

1. An existing admin must create a new admin via the API:

   ```bash
   curl -X POST https://bhavya-foundation.thebhavyafoundation.workers.dev/api/auth/bootstrap \
     -H "Content-Type: application/json" \
     -H "Cookie: session-token=<existing-admin-session-token>" \
     -d '{
       "email": "founder@bhavya-foundation.org",
       "password": "<strong-password>",
       "name": "Founder Name"
     }'
   ```

2. Sign in at `https://bhavya-foundation.thebhavyafoundation.workers.dev/login`
   using the email and password you provided.

3. Navigate to `https://bhavya-foundation.thebhavyafoundation.workers.dev/os`
   to access the admin dashboard.

---

## Security Notes

- The bootstrap endpoint (`POST /api/auth/bootstrap`) is **unauthenticated only
  while no admin exists in the database**. Registration may run first, so a
  non-admin user can already exist; in that case the endpoint promotes the
  supplied email to admin and sets the supplied password rather than failing.
- The bootstrap script reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` from environment
  variables. **Do not commit these values to version control.**
- The admin password is hashed with PBKDF2-HMAC-SHA256 (100,000 iterations,
  16-byte random salt) before storage. The plaintext password is never stored.
  Older bcrypt hashes are still accepted and are rewritten to PBKDF2 on the
  next successful sign-in.
- After the first admin is created, the bootstrap endpoint returns `403` if
  called again — the window closes permanently.
- To change the admin password, use the sign-in flow with password reset, or
  have an existing admin update the user's credentials.

---

## Troubleshooting

| Symptom                                          | Cause                                                                                                                                                                                                                                                | Resolution                                                                                                                                             |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Admin user already exists`                      | An admin already exists                                                                                                                                                                                                                              | Use the existing admin credentials to sign in                                                                                                          |
| `403` from bootstrap                             | Bootstrap already completed                                                                                                                                                                                                                          | An admin exists; create further admins from `/os/admin`                                                                                                |
| `Invalid email or password`                      | Wrong credentials                                                                                                                                                                                                                                    | Use the correct email/password or reset via the login flow                                                                                             |
| `503 Worker exceeded resource limits` on sign-in | D-11: the Workers Free plan allows 10 ms CPU per request. The old bcrypt hash needs roughly 400–700 ms on the JavaScript path; once the account has signed in successfully under the PBKDF2 version, the hash is upgraded and the problem disappears | Retry once or twice. A successful sign-in rewrites the stored hash to PBKDF2. If sign-in still fails after several attempts, contact the administrator |

---

## What You Can Do in `/os`

Once authenticated as an admin, you can access:

| Route           | Purpose                                                |
| --------------- | ------------------------------------------------------ |
| `/os`           | Mission Control dashboard — overview of all operations |
| `/os/admin`     | Admin dashboard — user management, content moderation  |
| `/os/mission`   | Mission Control — job management, decisions, approvals |
| `/os/github`    | GitHub repository intelligence                         |
| `/os/knowledge` | Knowledge management                                   |
| `/os/dashboard` | Dashboard overview                                     |

If you cannot access `/os` after following these steps, contact the system
administrator to verify your account has the `admin`, `trustee`, or `staff`
role.
