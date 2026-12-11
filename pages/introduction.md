# Tanmia POS API

Tanmia POS is an offline-first point-of-sale system built for **Dar Tanmia Publishing & Distribution** at book fairs.

- **Local backend base URL:** `http://localhost:8185/api/pos`
- **Desktop PWA frontend:** `http://localhost:8186` (installed via `Tanmia-POS-Setup.exe`) or `http://localhost:5173` (development)

## Core modules

- **Authentication & Users:** JWT bearer login (`/auth/login`), user registration, listing, password reset, and deletion (`/users`).
- **Fair Settings & Booths:** Multi-currency fairs, countries, currencies, and per-fair exhibition booths (`/settings/fair/{fairId}/booths`).
- **Books & Excel Import:** Per-fair stock, multi-currency pricing, template download, validation preview, and transactional import.
- **Invoices & Receipt Printing:** Direct, library credit, and gift invoices with cashier & booth attribution, optimistic concurrency protection (`expectedEditCount`), colored A4 PDF printing, and automatic 80mm thermal/color receipt printing (`/invoices/{invoiceId}/print-receipt`, `/receipt-preview`, `/printers`).
- **Returns & Coupon Collections:** Partial and full returns with preview (`/refunds/preview`), plus single and FIFO bulk coupon collections (`/invoices/coupon-collections`).
- **Library Accounts & Reports:** Debit/credit statements, running balances, payment editing/deletion, interactive reports dashboard, and two-sheet Excel workbooks with frozen header rows.
- **Offline LAN Device Pairing:** Multi-laptop Host/Client pairing over a local router with 6-digit pairing codes, live device tracking, and 15-second heartbeats (`/network/*`).

Start with the [quickstart](/quickstart), review [authentication](/authentication), or browse the [API reference](/).
