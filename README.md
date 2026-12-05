# Hardware Store (Next.js + MongoDB + Cloudinary)

Storefront and admin panel for a bathroom accessories and hardware shop, in one Next.js 14 app.

## Quick start

```bash
npm install
cp .env.example .env.local     # then fill in the values
npm run seed                   # creates the admin user and a small sample catalog
npm run dev                    # http://localhost:3000
```

Admin login: the `ADMIN_EMAIL` / `ADMIN_PASSWORD` from your env file, then open `/admin`.

## Setup checklist

1. **MongoDB Atlas**: create a free cluster, copy the connection string into `MONGODB_URI`.
2. **Cloudinary**: copy cloud name, API key and secret. The importer stores only cropped product
   photos there. PDF data is sent to the server in temporary 4 MB chunks, assembled for Gemini,
   then removed from MongoDB after processing.
3. **Gemini API key** (only for PDF import): set `GEMINI_API_KEY` and, optionally,
   `GEMINI_MODEL` and `GEMINI_FALLBACK_MODEL`. Imports accept PDFs up to 100 MB and split them
   into page ranges below Gemini's 50 MB per-file limit. If the primary model stays overloaded,
   extraction retries with the fallback model. If Gemini returns truncated or invalid structured
   output, the importer automatically retries using smaller PDF sections.
4. Edit seller details (GSTIN, address, state) in `src/lib/store.ts`. They print on invoices.
5. Set a strong `JWT_SECRET`.

## What is included

**Storefront**: hero banner slider, shop by finish, category and subcategory menu, product listing with
category / brand / finish / price filters and search, product page with finish and size variants, guest cart
(browser storage), checkout that asks the shopper to register or log in, order history, GST invoice (CGST+SGST
or IGST depending on state, printable as PDF).

**Admin** (`/admin`): dashboard (revenue, orders by status, 14-day chart, top products, low stock), orders with
status workflow, products with variants/specs/images, categories + subcategories, brands, hero banners,
PDF import.

**PDF import flow**: upload a brochure up to 100 MB in dynamically counted 4 MB chunks > the server
assembles it temporarily and splits it into Gemini-compatible page ranges > Gemini extracts products
and image bounds > temporary chunks and Gemini files are deleted > individual product photos are cropped
as compressed JPEGs and uploaded to Cloudinary > existing products are skipped by title or SKU > new
products are saved as **drafts**
(category and brand auto-matched by name) > you review and fix in Products > Drafts > publish individually
or use "Publish ready drafts".

## Security and correctness choices

- Prices, GST and totals are recalculated on the server at checkout. The browser cart is never trusted.
- Stock is reserved with an atomic `updateOne` so two buyers cannot take the last unit. Cancelling returns stock.
- Orders store a snapshot of product name, price and GST, so later edits never change old invoices.
- `/admin`, `/checkout`, `/account` are protected by middleware, and every admin API re-checks the role.
- Passwords hashed with bcrypt; sessions are signed JWTs in an httpOnly cookie.
- Uploads are signed server-side and limited to known folders.

## Not built yet (suggested next steps)

- **Online payments**: add Razorpay order creation in `/api/orders` plus a webhook route to mark orders paid.
  Checkout currently supports cash on delivery only.
- Phone OTP login, order emails/WhatsApp, Shiprocket, coupons, returns/refunds, reviews, bulk enquiry form.
- Move PDF import to a background job (Inngest / Trigger.dev) for very large catalogues. Currently it runs in a
  single request (limit 300 s) which is fine for brochures up to a few dozen pages.
- Role-based permissions beyond admin/manager (both can use the whole admin panel right now).
- Automated tests.

## Folder map

```
src/app/(store)/      storefront pages
src/app/admin/        admin pages
src/app/api/          route handlers (auth, orders, admin CRUD, upload signing, import)
src/app/invoice/      printable GST invoice
src/models/           Mongoose schemas
src/lib/              db, auth, cloudinary, pdf-import, helpers
src/components/       shared UI (cart, forms, admin tables)
src/scripts/seed.ts   admin + sample data
```
