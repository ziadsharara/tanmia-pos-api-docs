# Authentication

Use `POST /auth/login` with a username and password to obtain a JWT. Send the token from `data.token` as the bearer credential on protected routes:

```http
Authorization: Bearer <token>
```

The backend verifies the token and loads the user's authorities (`ADMIN` or `CASHIER`) from their account. The token lifetime is configured via `app.jwt.expiration` in milliseconds.

## Public vs Protected Endpoints

- **Public (no JWT required):**
  - `POST /auth/login`
  - `GET /network/ping`, `POST /network/pair`, `POST /network/heartbeat`, `POST /network/unpair` (used by client laptops on the local router before signing in against the Host database)
- **ADMIN only:**
  - User registration (`POST /auth/register`), user listing/deletion (`GET /users`, `DELETE /users/{id}`), and password resets (`PUT /users/change-password`)
  - Fair Settings writes (countries, currencies, fairs, and booths)
  - Book catalog writes & Excel import
  - Invoice cancellation (`DELETE /invoices/{invoiceId}`)
- **ADMIN or CASHIER:**
  - Creating, viewing, editing, and printing invoices
  - Registering and previewing returns
  - Library accounts, payments, coupon collections, reports, Excel exports, and LAN Host management
