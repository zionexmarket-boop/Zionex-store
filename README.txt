# ZIONEX MARKET — shared visitor counter

This project contains:
- `index.html` — your storefront, with its existing six product cards and checkout UI.
- `api/visitors.js` — Vercel serverless endpoint that increments shared counters in Upstash Redis.

## Install on GitHub

1. Open your `Zionex-store` GitHub repository.
2. Upload/replace `index.html` at the repository root.
3. Create a folder named `api` at the repository root.
4. Inside `api`, create `visitors.js` and paste the code from this package.
5. Commit the changes to the `main` branch.

Your repository layout must be:

    index.html
    api/
      visitors.js

## Vercel environment variables

In Vercel → your `zionex-store` project → Settings → Environment Variables,
make sure these names exist:

- `KV_REST_API_URL`
- `KV_REST_API_TOKEN`

Use the values created by the Upstash integration. Do not put these secrets in
`index.html`, GitHub, screenshots, or chat. Do not use the read-only token.

Make sure the variables are enabled for Production (and Preview if you want
preview deployments to use the counter). After adding/changing variables,
redeploy the project.

## What the counter measures

This implementation counts page loads (visits), not unique people. Each page
load increments today's shared count and the all-time shared count. The daily
counter uses UTC dates. The all-time counter is stored in Redis without expiry.

## Important

The checkout QR and Xaman links are unchanged from the supplied storefront
file. The "I HAVE COMPLETED THE PAYMENT" button is only a customer-submitted
notice; it does not verify an XRPL payment on-chain.
