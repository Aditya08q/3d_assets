# The 3D print shop and its admin panel

The shop sells ready-to-order prints. It appears in three places that all read the same catalog:

| Where | What |
|---|---|
| Main site, 3D Printing section (`components/PrintShop.tsx`) | A rail of featured products, the categories and "Browse the shop" |
| `/shop`, `/shop/<id>` (`app/(shop)/shop`) | The full shop: search, filters, sorting, live 3D view, cart |
| `/admin` (`app/(shop)/admin`) | Add, edit, copy, hide, reorder, reprice and delete products; categories; the notice line |

`app/(site)` and `app/(shop)` are separate root layouts, so neither one's CSS reaches the other. Links between them are plain `<a>` tags (a full page load).

## 1. Set it up

1. In `web/`, run `npm run admin:password` and choose a password of 12 characters or more. It prints two settings.
2. Put them in `web/.env.local` on your computer, or in the host's environment settings. Restart the site.
3. Open `/admin`.

| Variable | Needed | What it does |
|---|---|---|
| `ADMIN_PASSWORD_HASH` | for `/admin` | scrypt hash of the password. Without it, the panel is switched off |
| `ADMIN_SESSION_SECRET` | for `/admin` | Signs the sign-in cookie. 32 characters or more |
| `SHOP_DATA_DIR` | on a live host | Folder for the saved catalog and uploads. It must be on a disk that survives a deploy |

Lost the password? Run step 1 again. A new hash also signs out every open session.

## 2. Where the catalog is kept

`lib/shop/seed.json` ships with the code (62 products). The first save in the admin panel writes a full copy to `SHOP_DATA_DIR/catalog.json`, and the site uses that copy from then on; later edits to the seed no longer show. The last 30 versions are kept in `backups/`, which is what "Undo last change" uses. Uploads go to `media/`, named by a hash of their contents. Without `SHOP_DATA_DIR`, everything goes to `web/scratch/shop` (gitignored), which suits a local computer only.

**Hosting.** The file store needs one Node server with a permanent disk. Vercel and similar hosts have a read-only disk: the shop works there, but the panel cannot save and says so. To run on one, or on several servers, replace `lib/shop/server/store.ts` with a database version; nothing else reads or writes the catalog.

**Size.** The browser gets 24 products at a time, and search, sorting and paging run on the server. The limit is 5,000 products (`LIMITS` in `lib/shop/schema.ts`).

## 3. Code map

| File | Does |
|---|---|
| `lib/shop/types.ts`, `schema.ts`, `licences.ts` | The catalog's shape, the validation every save passes, and the licences that allow selling prints |
| `lib/shop/price.ts`, `query.ts` | Every price rule; search, sorting, paging |
| `lib/shop/server/store.ts` | Reading, saving, undo, uploads |
| `lib/shop/server/password.ts`, `session.ts`, `api.ts` | Password and token checks, sign-in, the checks around each admin endpoint |
| `app/api/admin/*`, `app/api/shop/products`, `app/media/[file]` | Admin endpoints, public product list, uploaded files |
| `lib/shop/engine/forge.mjs` (typed by `forge.d.mts`), `stage.ts`, `view.ts`, `pack.ts` | Our own parametric models, the 3D view, and turning an STL/OBJ into a light mesh file |
| `public/shop-assets` | Photos and the light 3D files of the products we ship |

The engine is downloaded only when a 3D view comes near the screen.

## 4. Products designed by other people

Each one must have the design's name, the designer, a link and a licence from the list in `licences.ts`. NonCommercial licences are not on it. The product page shows the credit. NASA models never use NASA's name in the product title, its logo, or wording that suggests endorsement.

## 5. Security

- **Sign-in:** one owner account. Five wrong passwords lock that address out for 15 minutes, and checks run one at a time. The lockout counter is in memory, so a restart clears it, and it relies on the host's proxy setting `X-Forwarded-For`.
- **Session:** 8 hours, signed with HMAC-SHA256, in a `__Host-` cookie that is `HttpOnly`, `Secure` and `SameSite=Strict`.
- **Every admin endpoint** checks that the request came from this site and that the owner is signed in, caps the body while reading it, and validates every field again. Admin pages check the sign-in on their own as well.
- **Uploads:** pictures are recognised by their first bytes (WebP, JPEG, PNG; no SVG), served with a fixed type, `nosniff` and a sandbox policy. The browser re-encodes them first, which removes location data. STL/OBJ files are never sent: only the light mesh made from them.
- **Customers:** the cart stays in the browser tab (`sessionStorage`), because it can hold a typed name. A photo chosen for the photo lamp never leaves the device. Checkout is off and no order is sent anywhere.

## 6. Checks

`tests/shop.test.mjs` (validation, prices, 3,000-product search, password and token rules) and `tests/shop.server.test.mjs` (the production server: closed when signed out, cross-site requests refused, add/edit/hide/delete/undo reach the shop, bad uploads refused).
