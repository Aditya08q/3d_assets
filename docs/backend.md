# Backend: database, orders, alerts, traffic

What runs behind the site, how to try it with stand-ins, and what to replace before launch.

## 1. Try it on your own computer (no accounts needed)

```bash
cd web
npm ci
npm run admin:password      # add the two lines it prints to web/.env.local
npm run dev                 # or: npm run build && npm run preview
```

This is **test mode**. A yellow "Test mode" label shows on every page.

| Part | Stand-in | Real one |
|---|---|---|
| Database | A small Postgres inside the site, files in `web/scratch/db` | `DATABASE_URL` |
| Email alerts | Printed in the terminal, not sent | `RESEND_API_KEY`, `ALERT_EMAIL_TO` |
| Payment | `/pay/<id>`: "Payment works" or "Payment fails", charges nobody | Not built yet (§5) |

**Why it cannot pass as real:** test mode switches itself off as soon as `DATABASE_URL` points at another computer, whatever `MARK_TEST_MODE` says. `npm start` never turns it on. Orders made in test mode are marked TEST for good, and the database itself refuses a pretend payment on a real order. The stand-in database is a development dependency, so `npm ci --omit=dev` leaves it out.

One gap to know about: a live site whose database is on the *same* computer would still obey `MARK_TEST_MODE=on`. Never set it there. The label and the TEST marks would still show.

## 2. Settings

| Name | Needed | What it is |
|---|---|---|
| `DATABASE_URL` | Live | Postgres address. On Supabase, use the pooler address |
| `DATABASE_CA_CERT` | If the database uses its own certificate | The certificate text. Certificates are always checked |
| `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET` | Live | From `npm run admin:password` |
| `RESEND_API_KEY`, `ALERT_EMAIL_TO` | For alerts | Resend key, and where alerts go |
| `ALERT_EMAIL_FROM` | With your own domain | Sender on a domain verified at Resend |
| `SITE_URL` | Optional | Puts a link to the Orders page in alerts |
| `TRUSTED_PROXIES` | If more than one proxy is in front | `2` for Cloudflare plus the host. Default `1`. Wrong values make strangers share one limit |
| `WEB_CONCURRENCY` | Optional | Web processes, one per processor core. Default `1`; allow 500 MB of memory for each |
| `DATABASE_POOL` | Optional | Connections per process. Default `10` |

## 3. Go live

1. Create the database, set `DATABASE_URL`, and run `npm run db:setup`. Run it again after every update that adds a step to `db/schema.ts`; it only adds what is missing.
2. Set the other names above on the host. Build with `npm ci && npm run build`, start with `npm start`.
3. Point the host's health check at `/api/health`.
4. Turn off "sample prices" in the admin panel once the prices are real, and replace the placeholder email and phone in `components/sections/Contact.tsx`.
5. Send yourself one enquiry and one order, then delete them in the Orders page.

**Host:** a Node server that is always on, with at least 1 GB of memory. The page cache (§6) lives in `server.mjs`, so hosts that run each request as a separate function (Vercel) would work without it and rebuild every page.

**Backups:** products, photos and orders are all in the database. Free database plans often have no backups; check before taking real orders.

## 4. Orders and enquiries

- The contact form and the shop's checkout both post to `/api/orders`. The owner reads them at `/admin/orders`: search, status, a private note, delete.
- The price is worked out on the server from the catalog. If it differs from what the customer saw, the order is refused and the cart is refreshed.
- Pressing Send twice, or trying again after a lost connection, saves one order.
- Limits: 10 messages per visitor in 10 minutes and 5,000 a day for the whole site (`app/api/orders/route.ts`), plus a hidden field that catches simple bots.
- Alerts name the order and its total, never the customer. Orders close together share one email. A failed alert is tried again with the next order or when the Orders page is opened.
- Enquiries are deleted after 12 months. Orders stay until the owner deletes them. `/privacy` tells customers this; change both together (`KEEP_ENQUIRIES` in `lib/orders/store.ts`).

## 5. Payment

Without test mode, checkout saves the order and says that the studio will confirm price, delivery and payment. Real payment needs a Razorpay adapter: create a payment link for the order, and mark the order paid only from Razorpay's signed webhook. Build it against a Razorpay test account, add a `paid` state in a new step of `db/schema.ts`, and send customers to that link where `/pay/<id>` is used now.

## 6. Traffic

Every page needs its own security nonce, so Next.js builds it for each visitor. The home page is 745 KB of HTML: with 1,000 visitors at once, none was finished within 10 seconds. `server.mjs` now keeps each finished public page for up to a minute (`lib/server/pageCache.mjs`) and only swaps in a new nonce per visitor. A saved catalog change shows at once on the process that saved it and within a few seconds on others. If the database goes away, pages keep showing the last catalog; orders are refused with a message.

`npm run preview` in one terminal and `npm run load-test` in another repeats the test. It can only reach your own computer. Results on 2026-12-27, one web process, local Postgres, test tool on the same 4-core machine:

| Test | Result |
|---|---|
| 1,000 visitors browsing, searching and ordering for 30 s | 29,692 requests, 0 failed. Home page: half within 0.5 s, 95 of 100 within 1.2 s |
| 1,000 people asking for the home page again and again without pause | About 1,000 pages a second, 0 failed |
| 1,000 orders in the same instant | All 1,000 saved, slowest 1.5 s |

What limits it: one processor core for pages, then the line. A first visit to the home page needs 132 KB of HTML plus its files, so a CDN in front helps most after that. The numbers leave out internet distance and a remote database.

## 7. Checks

`tests/orders.test.mjs`, `tests/orders.server.test.mjs`, `tests/pageCache.test.mjs`. Server tests use the stand-in database; `TEST_DATABASE_URL` runs them on a real local Postgres (its tables are emptied).
