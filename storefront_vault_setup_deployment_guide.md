# StoreFront Vault — Full-Stack Custody, Mineral Allocation & Real-Time Payments

## Project Structure
Place all files inside one folder (with your 5 `.jfif` images inside `assets/`):

- `index.html` — Public showcase, mineral & gemstone gallery, auth modal, Client Portal, and hidden Treasury Admin view.
- `styles.css` — Sovereign navy/gold styling, metallic typography, and mineral card animations.
- `app.js` — Frontend client portal state, UK (`£ GBP`) & US (`$ USD`) payment forms, webhook simulation, mineral allocation/deposit logic, and Django REST synchronization.
- `vault_backend.py` — Complete Django database models (`VaultClient`, `MineralHolding`, `PaymentTransaction`, `AuditEntry`), real-time webhook API (`/api/payments/webhook/`), and Django Admin (`/admin/`).
- `requirements.txt` — Python packages (`Django>=5.0,<6.0`, `stripe>=8.0.0`).
- `assets/` — Place `731483164525015497_2.jfif`, `731483164525015497.jfif`, `592364157239029937.jfif`, `730990583314381791.jfif`, `892064638693457802.jfif`, and `460141286945785165.jfif` here.

## Quick Start (Local Machine)

1. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Start the Django backend (auto-creates SQLite tables & admin user `admin` / `vaultadmin2026`):**
   ```bash
   python vault_backend.py runserver 0.0.0.0:8000
   ```

3. **Serve the frontend files (`index.html`, `styles.css`, `app.js`, `assets/`):**
   ```bash
   python -m http.server 5500
   ```
   Open `http://localhost:5500` in your browser.

## Access & Testing
- **Client Portal**: Click **Create Account**, **Log In**, or **Launch Sample Client Portal** — opens straight to **Overview**.
- **Real-Time Payments**: Go to **Shipping & Payment**, choose **UK Payments (£ GBP)** or **US Payments ($ USD)**, submit a payment, or click **Test Real-Time Bank/Stripe Webhook**.
- **Mineral Allocation & Deposit**: Open **Allocate & Deposit** to allocate from your cash balance or register a physical mineral/bullion deposit.
- **Hidden Admin Portal**: Click **Treasury Desk Sign-In** in the footer and enter `VAULT-ADMIN-2026`, or visit `http://127.0.0.1:8000/admin/` (`admin` / `vaultadmin2026`).