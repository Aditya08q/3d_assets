# The 3D print shop and its admin panel

The shop sells ready-to-order prints. It appears in three places that all read the same catalog:

| Where | What |
|---|---|
| Main site, 3D Printing section (`components/PrintShop.tsx`) | A rail of featured products, the categories and "Browse the shop" |
| `/shop`, `/shop/<id>` (`app/(shop)/(store)/shop`) | The full shop: search, filters, sorting, live 3D view, cart |
| `/gifts/<id>`, `/order/<token>`, `/track`, `/contact`, `/shipping`, `/refunds`, `/terms`, `/privacy` (`app/(shop)/(store)`) | Festival pages, the customer's order page, and the pages the law and payment companies ask for |
| `/admin` (`app/(shop)/admin`) | Add, edit, copy, hide, reorder, reprice and delete products; categories; the notice line; orders; gift pages; reviews; visitor numbers; shop details (business, WhatsApp, delivery, gift wrap, coupons) |

`app/(site)` and `app/(shop)` are separate root layouts, so neither one's CSS reaches the other. Links between them are plain `<a>` tags (a full page load).

## 1. Set it up

1. In `web/`, run `npm run admin:password` and choose a password of 12 characters or more. It prints two settings.
2. Put them in `web/.env.local` on your computer, or in the host's environment settings. Restart the site.
3. Open `/admin`.

| Variable | Needed | What it does |
|---|---|---|
| `ADMIN_PASSWORD_HASH` | for `/admin` | scrypt hash of the password. Without it, the panel is switched off |
| `ADMIN_SESSION_SECRET` | for `/admin` | Signs the sign-in cookie. 32 characters or more |

Lost the password? Run step 1 again. A new hash also signs out every open session.

## 2. Where the catalog is kept

In the database ([`backend.md`](backend.md)). `lib/shop/seed.json` ships with the code (84 products, 1 of them hidden) and shows until the first save in the admin panel; later edits to the seed no longer show. Each save is a new row, and the last 30 are kept for "Undo last change". Uploaded pictures and models are rows too, named by a hash of their contents. Without a database the shop works but the panel cannot save, and says so.

**Size.** The browser gets 24 products at a time, and search, sorting and paging run on the server. The limit is 5,000 products (`LIMITS` in `lib/shop/schema.ts`).

## 3. Code map

| File | Does |
|---|---|
| `lib/shop/types.ts`, `schema.ts`, `licences.ts` | The catalog's shape, the validation every save passes, and the licences that allow selling prints |
| `lib/shop/price.ts`, `query.ts` | Every price rule; search, sorting, paging |
| `lib/shop/total.ts` | What an order costs: products, coupon, gift wrap, delivery. The cart and the server both use it |
| `lib/shop/server/seo.ts` | Titles, link previews and product data for Google. Off in test mode and while prices are samples |
| `lib/shop/server/store.ts` | Reading, saving, undo, uploads |
| `lib/shop/server/password.ts`, `session.ts`, `api.ts` | Password and token checks, sign-in, the checks around each admin endpoint |
| `app/api/admin/*`, `app/api/shop/products`, `app/media/[file]` | Admin endpoints, public product list, uploaded files |
| `lib/shop/engine/forge.mjs` (typed by `forge.d.mts`), `stage.ts`, `view.ts`, `pack.ts` | Our own parametric models, the 3D view, and turning an STL/OBJ into a light mesh file |
| `public/shop-assets` | Photos and the light 3D files of the products we ship |

The engine is downloaded only when a 3D view comes near the screen.

## 4. Products designed by other people

Each one must have the design's name, the designer, a link and a licence from the list in `licences.ts`. NonCommercial licences are not on it. The product page shows the credit. NASA models never use NASA's name in the product title, its logo, or wording that suggests endorsement.

## 5. Security

- **Sign-in:** one owner account. Five wrong passwords lock that address out for 15 minutes, and checks run one at a time. The count is in the database, so a restart does not clear it. It relies on the host's proxy setting `X-Forwarded-For` (`TRUSTED_PROXIES` in `backend.md`).
- **Session:** 8 hours, signed with HMAC-SHA256, in a `__Host-` cookie that is `HttpOnly`, `Secure` and `SameSite=Strict`.
- **Every admin endpoint** checks that the request came from this site and that the owner is signed in, caps the body while reading it, and validates every field again. Admin pages check the sign-in on their own as well.
- **Uploads:** pictures are recognised by their first bytes (WebP, JPEG, PNG; no SVG), served with a fixed type, `nosniff` and a sandbox policy. The browser re-encodes them first, which removes location data. STL/OBJ files added in the panel are never sent: only the light mesh made from them.
- **Customers:** the cart stays in the browser tab (`sessionStorage`), because it can hold a typed name. A photo chosen for the photo lamp is sent when the lamp goes into the cart, re-encoded first, which removes its location. Coupon codes are checked by the server and never listed in the browser. Checkout sends the order to `/api/orders` ([`backend.md`](backend.md) §4).

## 6. Checks

`tests/shop.test.mjs` (validation, prices, 3,000-product search, password and token rules) and `tests/shop.server.test.mjs` (the production server: closed when signed out, cross-site requests refused, add/edit/hide/delete/undo reach the shop, bad uploads refused).
