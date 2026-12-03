# StoreFront Vault — Django Backend Guide

Your Django application lives in **`vault_backend.py`** alongside **`requirements.txt`**.

## 1. Database Models (`storefront_vault`)
- **`VaultClient`**: Stores client `vault_id` (e.g., `SFV-UK-84920`), `full_name`, `email`, `account_type`, `company_name`, `preferred_currency` (`GBP` or `USD`), `cash_balance_gbp`, and `kyc_verified`.
- **`MineralHolding`**: Links allocated bullion, alluvial gold nuggets, GIA diamonds, rubies, or rare earth lots to a `VaultClient` with `lot_title`, `vault_location`, `quantity_spec`, `valuation_gbp`, and `status`.
- **`PaymentTransaction`**: Tracks UK (`£ GBP`: Faster Payments, CHAPS, Card) and US (`$ USD`: Fedwire, ACH, Stripe) settlements with `reference`, `region`, `payment_rail`, `amount_display`, `gbp_equivalent`, `status`, and `settled_at`.
- **`AuditEntry`**: Records authentication, real-time webhook credits, client mineral allocations/deposits, and treasury approvals.

## 2. API & Real-Time Payment Endpoints
- `GET /api/health/` — Service and database row counts.
- `POST /api/auth/register/` — Registers or updates a `VaultClient`.
- `POST /api/auth/login/` — Authenticates/fetches a `VaultClient` session.
- `POST /api/payments/create/` — Creates a UK or US `PaymentTransaction` (and immediately credits `cash_balance_gbp` for instant rails).
- `POST /api/payments/webhook/` — Real-time payment webhook endpoint for bank/Stripe/OpenBanking confirmations that marks transactions `Settled (Real-Time)` and credits client cash in real time.
- `POST /api/admin/payments/approve/` — Treasury approval endpoint to settle pending payments.
- `POST /api/admin/holdings/allocate/` — Allocates or registers a `MineralHolding` lot for a client.

## 3. Hidden Django Admin (`/admin/`)
- Running `python vault_backend.py runserver 0.0.0.0:8000` automatically creates the SQLite database (`storefront_vault.sqlite3`) and a default superuser (`admin` / `vaultadmin2026`).
- Sign in at **`http://127.0.0.1:8000/admin/`** to inspect clients, holdings, audit logs, and run the **"Approve & Settle Selected UK/US Payments"** action.