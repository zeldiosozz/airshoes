# Standalone Bovant storefront

## Run locally

Install dependencies with `npm install`, then run `npm run dev` and open http://localhost:3000. For a production preview, run `npm run build` followed by `npm run start`.

## Route map

| Source feature | Local route |
| --- | --- |
| Home | `/` |
| Product | `/products/[handle]` |
| Collection | `/collections/[handle]` |
| All products | `/collections/all` |
| Contact | `/pages/contact` |
| Search | `/search?q=…` |
| Cart and checkout | `/cart`, `/checkout` |
| Account | `/account` |
| Store policies | `/policies/[handle]` |

The catalog contains 221 products and eight collections. Product media and the site assets are served from `public/sites/bovant`. The catalog and policy text live in `src/components/sites/bovant/catalog`. The source image map is in `catalog-assets.json`. The import script refreshes public catalog data and images from the source when explicitly run.

## Local interactions

Search, collection filters, sorting, pagination, product options, image zoom, quick add, cart quantities and checkout run locally. Cart state is saved in browser storage. Contact submissions, accounts, sessions and cash-on-delivery orders are stored under `.bovant-data` on the server. The directory is ignored by Git. Local checkout records orders and does not charge a payment method or send email. Account recovery and email verification are not connected. File storage is intended for a single local server and needs a persistent database and appropriate security controls before public deployment.

Internal storefront links use local routes. The social icons retain their original external destinations.

## Verification

Run `npm run check` for lint, TypeScript and the production build. Run `python3 scripts/verify-bovant.py` to check catalog references. With the app running, add `--base http://127.0.0.1:3000` to check every catalog route and rendered links.

Desktop product, collection and contact layouts were reviewed in the browser alongside the source. Local interactions were exercised for product options, cart, quick add, sorting, filters, pagination, search and account navigation. Product and collection layouts share templates across the catalog. Checkout and account behavior use local storage and server records and may differ from the source Shopify services.
