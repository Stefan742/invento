# Test site on Railway

**Address:** https://sklopi.up.railway.app (set up 2026-12-09, Railway Trial, owner's account).
It is a **test site**: hidden from search engines, sample content, no email.

## What runs where

| Part | Railway | Notes |
|---|---|---|
| Project | `sklopi`, environment `production` | |
| Site | service `web`, EU West (Amsterdam), 1 replica | Railpack builds `pnpm build`, starts with `pnpm start` |
| Database | service `Postgres` (PostgreSQL 18), EU West | its own 500 MB volume |
| Photos | volume `web-volume` mounted at `/app/media` | Payload writes uploads to `<app>/media`; survives redeploys |
| Migrations | pre-deploy command `pnpm migrate` | runs before every deploy; a failure stops the deploy |
| Health check | `/api/health` (200 when the database answers), timeout 300 s | |

The trial allows **one region per service**. Both services are pinned to EU West
(`europe-west4-drams3a`); a second region makes deploys fail with "Your plan can only deploy to a
single region".

## Variables on `web`

| Variable | Value |
|---|---|
| `DATABASE_URI` | `${{Postgres.DATABASE_URL}}` (private network) |
| `PAYLOAD_SECRET` | random 64 hex characters, generated at setup, never printed |
| `NEXT_PUBLIC_SITE_URL` | `https://sklopi.up.railway.app` |
| `NOINDEX` | `true`: robots.txt disallows all, noindex meta + `X-Robots-Tag` on everything. **Remove at launch.** |
| `SHOW_PLACEHOLDERS` | `true` so the sample kits show. **Set to `false` at launch.** |
| `CLIENT_IP_HEADER` | `x-real-ip` (Railway's edge sets it; checked live: faked `X-Real-IP` / `X-Forwarded-For` do not reset the order limit) |
| `TRUSTED_PROXY_HOPS` | `1` |
| `ORDER_RATE_LIMIT` | `5` |
| `PORT` | `8080` (the generated domain targets this port) |

Not set yet: `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, `ORDER_NOTIFY_EMAIL` (needs a domain), `S3_*`.

## Deploying a change

From `invento-web/`, logged in with `railway login`:

```
railway up --service web --ci
```

This uploads the folder (minus `.gitignore` and `.railwayignore`), builds and deploys. Every push
to GitHub does **not** deploy yet; connect the repo in the Railway dashboard (service → Settings →
Source) to get that.

## How the content got there

The database started empty. The sample content was loaded once by temporarily setting the start
command to `pnpm seed && pnpm start` (the seed must run on the server so its photos land on the
volume; `railway ssh` would need an SSH key on the account). The start command is back to
`pnpm start`. The seed skips anything that already exists.

The sample photos' "SAMPLE PHOTO" label shows as empty boxes: the container has no fonts, so the
text could not be drawn. They are placeholders to be replaced by real photos anyway.

## For the real launch

1. Owner approves Hobby ($5/month) before the trial credit or the 30 days run out.
2. Domain: `railway domain <your-domain> --service web`, then the DNS records it prints.
3. Change `NEXT_PUBLIC_SITE_URL`, remove `NOINDEX`, set `SHOW_PLACEHOLDERS=false`.
4. Resend: verify the domain, set `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, `ORDER_NOTIFY_EMAIL`.
5. Backups (see `docs/HOSTING.md`), then a test order end to end.
