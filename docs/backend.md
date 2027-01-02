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
| Payment | `/pay/<id>`: "Payment works" or "Payment fails", charges nobody. With Razorpay test keys: Razorpay's own test page | Razorpay live keys (§5) |
| Emails to customers | Written but not sent; read them in `/admin/orders` | `RESEND_API_KEY`, `ALERT_EMAIL_FROM`, `SITE_URL` (§4) |
| Photos and 3D files | In the stand-in database | In `DATABASE_URL` (§4) |
| Delivery charge, days, business details | Samples and "Not added yet", set in `/admin/details` | The same page |

**Why it cannot pass as real:** test mode switches itself off as soon as `DATABASE_URL` points at another computer, whatever `MARK_TEST_MODE` says. The one exception is a public test site, which sets `MARK_TEST_SITE=on` (§8). `npm start` never turns it on. Orders made in test mode are marked TEST for good, and the database itself refuses a pretend payment on a real order. The stand-in database is a development dependency, so `npm ci --omit=dev` leaves it out.

One gap to know about: a live site whose database is on the *same* computer would still obey `MARK_TEST_MODE=on`. Never set it there. The label and the TEST marks would still show.

## 2. Settings

| Name | Needed | What it is |
|---|---|---|
| `DATABASE_URL` | Live | Postgres address. On Supabase, use the pooler address |
| `DATABASE_CA_CERT` | If the database uses its own certificate | The certificate text. Certificates are always checked |
| `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET` | Live | From `npm run admin:password` |
| `RESEND_API_KEY`, `ALERT_EMAIL_TO` | For alerts | Resend key, and where alerts go |
| `ALERT_EMAIL_FROM` | With your own domain | Sender on a domain verified at Resend |
| `SITE_URL` | Live | The site's https address. Needed for customer emails, real payment, the sitemap and Google |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | For payment | From the Razorpay dashboard. `rzp_test_` keys work only in test mode, `rzp_live_` keys only outside it |
| `RAZORPAY_WEBHOOK_SECRET` | For live payment | The secret you typed when adding the webhook |
| `RAZORPAY_LIVE` | For live payment | `on`, set by you after a full purchase with test keys worked |
| `MARK_TEST_SITE` | Only on the public test site | `on` keeps test mode with a database elsewhere (§8). Never set it on the real shop |
| `UPLOADS_MB` | Optional | Space for customers' files. Default `600`. Uploads stop there, so orders always fit |
| `TRUSTED_PROXIES` | If more than one proxy is in front | `2` for Cloudflare plus the host. Default `1`. Wrong values make strangers share one limit |
| `WEB_CONCURRENCY` | Optional | Web processes, one per processor core. Default `1`; allow 500 MB of memory for each |
| `DATABASE_POOL` | Optional | Connections per process. Default `10` |

## 3. Go live

1. Create the database, set `DATABASE_URL`, and run `npm run db:setup`. Run it again after every update that adds a step to `db/schema.ts`; it only adds what is missing.
2. Set the other names above on the host. Build with `npm ci && npm run build`, start with `npm start`.
3. Point the host's health check at `/api/health`.
4. In the admin panel, fill in **Shop details** (business, delivery, gift wrap), turn off "sample prices" under Categories once the prices are real, and read the four policy pages. They are drafts until you agree with them.
5. Send yourself one enquiry and one order, then delete them in the Orders page.

**Host:** a Node server that is always on, with at least 1 GB of memory. The page cache (§6) lives in `server.mjs`, so hosts that run each request as a separate function (Vercel) would work without it and rebuild every page.

**Backups:** products, photos and orders are all in the database. Free database plans often have no backups; check before taking real orders.

## 4. Orders and enquiries

- The contact form and the shop's checkout both post to `/api/orders`. The owner reads them at `/admin/orders`: search, status, a private note, delete.
- The price is worked out on the server from the catalog. If it differs from what the customer saw, the order is refused and the cart is refreshed.
- Pressing Send twice, or trying again after a lost connection, saves one order.
- Limits: 10 messages per visitor in 10 minutes and 5,000 a day for the whole site (`app/api/orders/route.ts`), plus a hidden field that catches simple bots.
- Alerts name the order and its total, never the customer. Orders close together share one email. A failed alert is tried again with the next order or when the Orders page is opened.
- **Files** (`lib/orders/files.ts`): a photo (8 MB) is sent when its product goes into the cart, a 3D file (20 MB) when a brief is sent. One visitor can store 60 MB a day, so nobody can use up the space alone; people who share one internet address share this. After that the order can be sent without the file. Types are read from the contents. An order claims each file once; only the signed-in owner can download it. Deleted after 2 days if nobody orders, or 60 days after the order is finished.
- **The customer's order page** `/order/<token>` shows status, parcel, price and payment, but no name, phone or address. `/track` finds it from the reference and phone number, 10 tries per visitor in 15 minutes.
- **Emails to customers** (`lib/orders/mails.ts`): received, paid, on its way, cancelled. Queued with the order, tried up to 10 times, and sent only from your own verified domain. They repeat nothing the customer typed.
- **Reviews**: a customer writes them from their order page once the order is Done, and they show after the owner approves. Test reviews never show on a live site.
- **Visitor numbers** (`lib/server/visits.ts`, `/admin/visitors`): counts per day of pages, visits, sources and steps. No cookie, address, device or id is stored, and Do Not Track and Global Privacy Control are respected.
- Enquiries are deleted after 12 months. Orders stay until the owner deletes them. `/privacy` tells customers this; change both together (`KEEP_ENQUIRIES` in `lib/orders/store.ts`). The clean-up (`instrumentation.ts`) runs when the server starts and every hour, and does not need email or new orders. If it fails, the server's log says so.

## 5. Payment

`lib/orders/pay.ts` picks one of three: the dummy page (test mode), Razorpay, or none (the order is saved and you arrange payment). The Orders page says why when keys are set but not used.

With Razorpay, each order gets one payment link. Customers pay on Razorpay's page, so no card or UPI detail reaches this site. An order becomes paid only after the server asks Razorpay for the link and the state, amount and currency match, whether the hint came from the customer returning or from the webhook. Cancelling an order closes its link. **Refunds are made by hand** in the Razorpay dashboard.

**It has been tested against a stand-in that follows Razorpay's documentation, not against Razorpay itself.** To switch it on:

1. Open a Razorpay account and copy the test keys into `web/.env.local`. Run `npm run preview`, place an order and pay it with Razorpay's test card.
2. When Razorpay has approved the business, set the live keys, `SITE_URL` and a webhook to `<SITE_URL>/api/pay/razorpay` for the event `payment_link.paid`, with its secret in `RAZORPAY_WEBHOOK_SECRET`.
3. Set `RAZORPAY_LIVE=on`, buy something small yourself and refund it.

## 6. Traffic

Every page needs its own security nonce, so Next.js builds it for each visitor. The home page is 745 KB of HTML: with 1,000 visitors at once, none was finished within 10 seconds. `server.mjs` now keeps each finished public page for up to a minute (`lib/server/pageCache.mjs`) and only swaps in a new nonce per visitor. A saved catalog change shows at once on the process that saved it and within a few seconds on others. If the database goes away, pages keep showing the last catalog; orders are refused with a message.

`npm run preview` in one terminal and `npm run load-test` in another repeats the test. It can only reach your own computer. Results on 2026-12-27, one web process, local Postgres, test tool on the same 4-core machine:

| Test | Result |
|---|---|
| 1,000 visitors browsing, searching and ordering for 30 s | 29,692 requests, 0 failed. Home page: half within 0.5 s, 95 of 100 within 1.2 s |
| 1,000 people asking for the home page again and again without pause | About 1,000 pages a second, 0 failed |
| 1,000 orders in the same instant | All 1,000 saved, slowest 1.5 s |

After the shop features of the same day (delivery, uploads, visit counts), 1,000 visitors for 35 s: 37,290 requests, 0 failed; home page 95 of 100 within 1.7 s.

What limits it: one processor core for pages, then the line. A first visit to the home page needs 132 KB of HTML plus its files, so a CDN in front helps most after that. The numbers leave out internet distance and a remote database.

On Render's free plan (512 MB, a tenth of a processor core), measured on 2027-01-02 on a cloud machine held to those limits, with the database on the same machine:

| Visitors arriving within 5 s | Home page, half / 95 of 100 | Failed |
|---|---|---|
| 5 | 2 ms / 0.1 s | 0 |
| 20 | 0.7 s / 1.9 s | 0 |
| 50 | 2.6 s / 11.6 s | 0 |

Memory reached 241 MB with visitors and 356 MB with six 20 MB uploads at once. The processor is the limit, not memory. Render's processor, the internet and a remote database will change the times.

## 7. Checks

`tests/orders.test.mjs`, `tests/orders.server.test.mjs`, `tests/features.server.test.mjs`, `tests/pageCache.test.mjs`. Server tests use the stand-in database; `TEST_DATABASE_URL` runs them on a real local Postgres (its tables are emptied).

## 8. Public test site (Render and Supabase, both free)

`render.yaml` describes it. It runs in test mode: the yellow label is on every page, payment is pretend, customer emails are not sent, and search engines are asked not to list it. Use a database of its own, never the one for the real shop.

1. **Supabase:** create a project in Singapore, or another region in Asia, with a password of letters and numbers only. Under **Connect**, copy the **Session pooler** or **Transaction pooler** address and put the password in it. In the Database settings, under SSL Configuration, download the certificate. On a Mac, copy it as one line, ready to paste: `awk '{printf "%s\\n", $0}' ~/Downloads/prod-ca-2021.crt | pbcopy` (use the file's own name).
2. **Admin password:** in `web/`, run `npm run admin:password` and keep the `ADMIN_PASSWORD_HASH` line. Render makes the session secret itself.
3. **Render:** open `https://render.com/deploy?repo=https://github.com/Aditya08q/3d_assets/tree/dev` and fill in the three values it asks for: `DATABASE_URL`, `DATABASE_CA_CERT` (the copied line) and `ADMIN_PASSWORD_HASH` (only the part after `=`).
4. Open `/api/health` on the new address. It should say `"database":"ok"`.

New versions go up only when the owner presses **Manual Deploy**.

**Limits of the free plans (checked 2027-01-02):** the site sleeps after 15 minutes without visitors, and the next visitor waits about a minute. Render includes 5 GB of traffic a month, and a visit to the home page, the shop and one product is up to about 3 MB. Supabase holds 500 MB, makes no backups and pauses after a week without use.
