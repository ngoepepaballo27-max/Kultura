# KULTURA — Private Event Platform

Production-grade private event system with invitation-only access, QR ticket validation, and a closed-loop credit system (Kultura Balance).

## Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 14 App Router + TypeScript |
| Database | Supabase (Postgres + RLS) |
| Auth | Supabase Auth (JWT) |
| Email | Resend + React Email |
| Payments | Paystack |
| QR Scanning | html5-qrcode (camera) |
| QR Generation | qrcode (server-side) |
| Deploy | Vercel |

---

## Setup

### 1. Supabase

1. Create project at [supabase.com](https://supabase.com)
2. In **SQL Editor**, run these files **in order**:
   - `supabase/schema.sql`
   - `supabase/rls.sql`
   - `supabase/functions.sql`
3. Create your first event:
   ```sql
   INSERT INTO events (name, slug, event_date, venue)
   VALUES ('KULTURA 001', 'k001', '2025-03-15 20:00:00+02', 'Cape Town');
   ```
4. Copy the event UUID — set it as `NEXT_PUBLIC_EVENT_ID`

### 2. Staff Accounts

Create staff via **Supabase Auth → Users → Invite**, then set their role:

```sql
-- Gate staff
UPDATE profiles SET role = 'staff_gate' WHERE email = 'gate@yourstaff.com';

-- Vendor staff
UPDATE profiles SET role = 'staff_vendor' WHERE email = 'vendor@yourstaff.com';

-- Admin
UPDATE profiles SET role = 'admin' WHERE email = 'admin@yourteam.com';
```

> **Never assign roles via the frontend or API.** Direct SQL only.

### 3. Paystack

1. Create account at [paystack.com](https://paystack.com)
2. Under **Settings → API Keys & Webhooks**, copy your keys
3. Set webhook URL: `https://kultura-eight.vercel.app/api/wallets/topup/confirm`

### 4. Resend

1. Create account at [resend.com](https://resend.com)
2. Verify your sending domain
3. Copy your API key

### 5. Local Development

```bash
git clone <repo>
cd kultura
npm install
cp .env.example .env.local
# Fill in all values in .env.local
npm run dev
```

### 6. Deploy to Vercel

```bash
vercel deploy
```

Add all environment variables in **Vercel → Project → Settings → Environment Variables**.

**Critical:** Verify `SUPABASE_SERVICE_ROLE_KEY` does **not** have a `NEXT_PUBLIC_` prefix.

---

## Routes

### Public
| Route | Description |
|---|---|
| `/apply` | Application form |
| `/ticket/[token]` | Guest ticket with entry QR |
| `/topup/[walletToken]` | Load Kultura Balance |
| `/wallet-qr/[token]` | Wallet QR for vendor scanning |
| `/selected/[token]` | Acceptance landing page |

### Staff (requires auth)
| Route | Role | Description |
|---|---|---|
| `/gate/scan` | staff_gate | Entry QR scanner |
| `/vendor/pos` | staff_vendor | POS terminal |

### Admin (requires auth)
| Route | Description |
|---|---|
| `/admin/applications` | Review + accept/reject |
| `/admin/wallets` | View balances + refunds |
| `/admin/audit` | Full audit log |

### API
| Endpoint | Auth | Description |
|---|---|---|
| `POST /api/applications` | Public | Submit application |
| `POST /api/applications/accept` | Admin | Accept or reject |
| `POST /api/tickets/validate` | Gate/Admin | Scan entry ticket |
| `POST /api/wallets/charge` | Vendor/Admin | Charge wallet |
| `GET /api/wallets/balance` | Guest/Admin | Get balance |
| `POST /api/wallets/topup/initiate` | Public | Start Paystack payment |
| `POST /api/wallets/topup/confirm` | Paystack webhook | Credit wallet |
| `POST /api/admin/wallets/refund` | Admin | Refund wallet |

---

## Security Model

- **QR codes** contain only a random 64-char hex token — no name, email, or balance
- **charge_wallet()** uses `SELECT FOR UPDATE` — prevents concurrent double-charges
- **topup_wallet()** checks for duplicate payment references — idempotent
- **Service role key** never exposed to browser (no `NEXT_PUBLIC_` prefix)
- **Roles** are always read from the `profiles` table — never trusted from JWT claims
- **RLS** enforces access at the database level — wrong role = no rows returned
- **Gate scans** log every attempt including failures with raw token for forensics
- **Audit logs** are append-only and cover every sensitive action

---

## Pre-Event Checklist

- [ ] Run schema, RLS, and functions SQL in Supabase
- [ ] Create event row + set `NEXT_PUBLIC_EVENT_ID`
- [ ] Create and role-assign all staff accounts
- [ ] Switch Paystack to live mode + update env vars
- [ ] Set Paystack webhook URL to production URL
- [ ] Verify `SUPABASE_SERVICE_ROLE_KEY` not in browser bundle: `grep -r "service_role" .next/static/`
- [ ] Run concurrent charge test: `Promise.all([charge(40), charge(40)])` on R50 wallet — only one must succeed
- [ ] Run concurrent scan test: two devices, same QR simultaneously — only one must return VALID
- [ ] Send yourself a test acceptance email and verify all links work
- [ ] Brief gate staff on scanner flow (5-min demo)
- [ ] Brief vendor staff on POS flow (enter amount → scan → confirm)
- [ ] Have admin laptop with Supabase dashboard open during event for emergency overrides
