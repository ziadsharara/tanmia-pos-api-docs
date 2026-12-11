# Quickstart

Run the Spring Boot app with its local MySQL and JWT configuration. Use an existing test account and replace the example values below.

```bash
curl --request POST http://localhost:8185/api/pos/auth/login \
  --header 'Content-Type: application/json' \
  --data '{"username":"cashier-demo","password":"replace-with-test-password"}'
```

In Windows PowerShell, use `Invoke-RestMethod`.

```powershell
$body = @{ username = 'cashier-demo'; password = 'replace-with-test-password' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri 'http://localhost:8185/api/pos/auth/login' -ContentType 'application/json' -Body $body
```

A successful login returns HTTP `200`. The access token is in `data.token`. Invalid credentials return `401` with `status: false`.

Run the example from a terminal. Browser CORS permits `localhost`, `127.0.0.1`, `[::1]`, and private LAN subnets (`192.168.*`, `10.*`, `172.*`) on any port so paired laptops on the same router can connect cleanly.

## Fair booths, receipts, and concurrency

- Add booths when creating a fair (`booths: [...]`) or later via `POST /settings/fair/{fairId}/booths`. When a fair defines booths, `boothId` is required on `POST /invoices/create`, and invoice lists/details include `userName`, `boothId`, and `boothName`.
- **Thermal & color receipt printing:** Call `POST /invoices/{invoiceId}/print-receipt?fair_id=...` to print an 80mm receipt (`WINDOWS_DRIVER`, `ESCPOS_RAW`, or `ESCPOS_LAN`). With `app.printer.color-mode=AUTO`, color printers receive full Tanmia branding while monochrome thermal printers (such as Xprinter XP-350BM) receive high-contrast black-and-white output. Inspect the exact bitmap with `GET /invoices/{invoiceId}/receipt-preview?fair_id=...&color=true|false` or check installed printers via `GET /invoices/printers`.
- **Multi-cashier concurrency safety:**
  - Stock deductions and restorations run in deterministic ascending `bookId` order to prevent InnoDB deadlocks when multiple cashiers sell overlapping books simultaneously.
  - `PUT /invoices/{invoiceId}` accepts `expectedEditCount` and returns `409 invoice.edit.concurrent.conflict` if another user modified the invoice first.
  - Book updates and imports acquire `PESSIMISTIC_WRITE` locks on `books_stock`, and `DELETE /books/{bookId}` blocks deletion (`409 books.delete.in.use`) if the book has sales or invoice lines in the fair.
  - Lock timeouts or integrity races return `409 concurrent.lock.conflict` / `409 data.integrity.conflict`.

## Offline LAN device pairing

Multiple laptops in the same booth share one database over an offline router:

1. On the **Host** laptop, open **ربط الأجهزة** (`/devices`) or call `POST /network/host/enable`. It displays the Host's `IP:8185` address and a 6-digit pairing code.
2. On each **Client** laptop, enter the Host `IP:8185` and 6-digit pairing code (from `/devices` or the Login screen). The client calls `GET /network/ping` and `POST /network/pair`, then switches its API base URL to `http://<HOST_IP>:8185/api/pos` and sends a heartbeat (`POST /network/heartbeat`) every 15 seconds.

## Desktop installer & updates

The Windows installer (`Tanmia-POS-Setup-<version>.exe`) bundles the backend JAR, built React PWA, a slim Java 21 runtime (`jlink`), and the native `TanmiaPOS.exe` launcher (splash screen, standalone PWA window on port `8186`, system tray menu, MySQL/Spooler auto-start & watchdog). On first Host setup it tests existing MySQL credentials or downloads and configures MySQL 8.0 automatically; subsequent installer versions perform safe in-place upgrades without touching `C:\ProgramData\Tanmia POS\` or customer data.

## Library accounts

Open `/libraries` in the revamp frontend after selecting an active fair. The page uses the signed-in session and only offers currencies with an account for the selected library. Creating the first library credit invoice in a currency opens that account.

The [Library Accounts section](/) documents the library chooser, account summary, statement, invoices, and payments. All library-account operations require a bearer token from an admin or cashier. Use the same `fair_id` and `currency_id` throughout an account workflow.

Example of a one-day statement:

```bash
curl 'http://localhost:8185/api/pos/libraries/4/statements?fair_id=4&currency_id=1&from=2026-12-09&to=2026-12-09&page=0&size=25' \
  --header 'Authorization: Bearer <token>'
```

Dates are inclusive. Omit both for all records. The statement filters on movement date, the invoice list on invoice business date, and payments on payment date. The statement calculates both period balances and the running balance shown after each movement.

| Movement | Effect on the amount owed by the library |
|---|---|
| Library credit invoice | Adds the invoiced amount |
| Payment received | Subtracts the amount received |
| Book return | Subtracts the value of the books returned |
| Money paid back to the library | Adds the payout to the balance |

For example, returning books worth 200 and paying back 50 reduces the balance by 150. The accounts summary displays both amounts independently.

### Verify locally

If the local demo fair `معرض تجربة حسابات المكتبات` is available, choose it in Settings and open `حسابات المكتبات`. An example account, `مكتبة الأفق (تجربة)`, has separate EGP and USD balances. The demo has records dated 6–9 December 2026. Check the three tabs, change the date range and currency, and register a small payment to verify the balance and statement update. Demo IDs can differ between installations.

The live screen uses the backend. `/libraries-preview` is a separate development-only preview. Library account workbooks are available from the Reports dashboard. For a library invoice in the refunds screen, leave the payout amount empty to apply the return to the account only. Enter a positive payout to select a refund method. For a payment whose outcome is unclear, inspect the payments tab before repeating it.

Use the edit and delete actions in the Payments tab. Editing from 200 to 250 lowers the account balance by 50 and shows a credit of 250 in the statement. Deleting that payment increases the balance by 250 and removes the associated statement credit. Old payments without a matching statement entry return HTTP `409`.

## Reports and Excel

Open `/reports-dashboard` and choose a fair in the report bar. The bar defaults to the active fair, if there is one. Changing it updates only the reports, their currencies and Excel exports. The frontend uses `VITE_REVAMP_API_BASE_URL`, which defaults to `http://localhost:8185/api/pos`.

All five endpoints require an admin or cashier bearer token. JSON responses use `{ message, status, data }`. Dates use `YYYY-MM-DD` and both endpoints of a date range are inclusive. The lists use zero-based pages. The interface loads five rows per page and keeps pagination on the server.

| GET endpoint | Parameters in addition to `fair_id` | Returns |
|---|---|---|
| `/reports/dashboard` | `currency_id`, optional `from` and `to` | Sales, library balances through `to`, gifts, collected, refunded, net, daily movement totals, and payment-method totals |
| `/reports/movements` | `currency_id`, optional `scope`, `from`, `to`, `payment_method`, `library_id`, `book_id`, `page`, and `size` | A page of movement details for the chosen scope |
| `/reports/top-books` | `currency_id`, optional `from`, `to`, `page`, and `size` | Up to 20 books ranked by copies sold minus copies returned for direct sales |
| `/reports/library-balances` | `currency_id`, optional `to`, `search`, `page`, and `size` | Library balances as of the end date, searchable by name |
| `/reports/export` | `report_type`, conditional `currency_id` and `library_id`, optional `from` and `to` | An XLSX attachment with the matching report |

The daily report sets the same day in `from` and `to`. The library balances and their dashboard drill-down use the complete account history through `to`. Select a card, day, payment method, book, or library to drill into its matching movements. The movement table shows the names and saved quantities of books on the current page. It loads each invoice or return once per page from `/invoices/{id}` or `/refunds/{id}`. Return rows show the actual returned quantities.

### Excel downloads

Open **تصدير Excel**, choose a workbook, then select **تحميل Excel**. The workbook covers all matching pages. Use the export options to see the file type, period, and currency. A chart or ledger selection can preselect a workbook such as the daily report or a single-library report. Named workbooks have their own scope. The **بنود الفواتير** sheet in invoice workbooks includes invoice number, book name, book code, and the quantities issued and returned.

- Summary and ranking formats are `DASHBOARD`, `DAILY`, and `TOP_BOOKS`. `DAILY` requires a single date.
- Direct-sales formats are `DIRECT_CASH`, `DIRECT_VISA`, `DIRECT_INSTAPAY`, and `DIRECT_VODAFONE_CASH`.
- Other formats are `GIFTS`, `REFUNDS`, `LOCAL_CURRENCY`, `DOLLAR`, and `COUPONS`. The frontend sends the fair's local or configured dollar currency ID when applicable.
- Library formats are `ALL_LIBRARIES` and `ONE_LIBRARY`. The frontend omits `currency_id` to include every currency. `ONE_LIBRARY` passes the selected `library_id`. These workbooks include balances, statement entries, invoices, and payments through the chosen end date.

```bash
curl 'http://localhost:8185/api/pos/reports/export?fair_id=1&report_type=ONE_LIBRARY&library_id=4&to=2026-12-09' \
  --header 'Authorization: Bearer <token>' \
  --output library-account.xlsx
```

Run the current Spring Boot backend with the reporting views listed in its SQL initialization settings. The development-only `/reports-preview` route provides the demo separately.

## Backend setup notes

- New fairs initialize `lastInvoiceNumber` to zero in Java. A MySQL column default does not take effect when the insert explicitly supplies NULL.
- If the installation uses the existing Spring SQL initializer, include `classpath:db/library-entry-business-dates.sql` after Hibernate creates the schema. It fills missing ledger dates using the linked invoice's business date for invoice movements and the record's creation date when the original date is unavailable.
- The current MySQL schema uses `LIBRARY` in `invoices.invoice_type`, a unique key on `libraries.name`, and the current `payments` model. Check old installations for legacy values or saved data before applying schema changes.
