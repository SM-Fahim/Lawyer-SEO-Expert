# Handoff

Updated 2026-11-09 evening. Branch `rebuild` = `main`. **A push to `main` deploys production** (Workers Builds); any other branch builds a preview.

## State

**Live since 2026-11-09.** The Worker `lawyerseoexpert-site` owns the apex through the route `lawyerseoexpert.com/*` (version `792f3619`, from `d5c602f`). `LIVE` is `"true"`, `workers_dev` is `false` (the router's noindex depends only on `LIVE`, so the workers.dev host would have served indexable copies). WordPress no longer serves the apex or `www`: since `c5e3ee2` (version `03f1bf34`) the route `www.lawyerseoexpert.com/*` is this Worker's too, and the router sends every `www` request to the apex in one 301. DNS for the apex and `www` was not changed.

Checked after launch:
- `node scripts/verify-live.mjs lawyerseoexpert.com`: all OK, 75 checks, on 2026-11-09 after `0427c2d` (that commit fixed the script, not the site: `/kit/` and `/variants/` are 404 on production by design, and `/login/` is a redirect).
- Old WordPress URLs from `src/data/redirects.ts` 301 in one hop to a 200 page, query string kept.
- `/intake` and `/intake/*` still reach `rudin-intake-staging` (same answer as before launch).
- `www` answers with the Worker's 301 to the apex, path and query kept. A legacy WordPress URL or shortlink on `www` goes straight to its new page. `www/intake` still reaches Rudin. `http://www` takes two hops, because the zone's Always Use HTTPS answers before the Worker.
- `robots.txt`, `sitemap-index.xml` and the IndexNow key file are 200 with no noindex. IndexNow: all 34 sitemap URLs sent on 2026-11-09, answer 202.

Cloudflare, as set up for launch:
- D1 `lse-site` (production) has migrations 0001 to 0003 recorded as applied. `lse-site-preview` had the same tables but no record; the three migrations were recorded on 2026-11-09 after its schema was checked against production.
- Secrets on the Worker: `IP_SALT`, `TURNSTILE_SECRET`, `GA4_API_SECRET`, `REDDIT_CAPI_TOKEN`, `META_CAPI_TOKEN` (proven in Meta Test Events).
- Turnstile widget "lawyerseoexpert.com", Managed (as LCME's), hostnames apex, `www` and the workers.dev host. Site key in `src/data/site.ts`.
- Email Sending on `notify.lawyerseoexpert.com` only. Its 6 DNS records all sit under `notify.` (43 records before, 49 after). Sender `leads@notify.lawyerseoexpert.com`. One test lead arrived at fahim@legalcmoexpert.com with DKIM, SPF and DMARC passing, Turnstile ok, and the lead's address as Reply-To. Only `fahim@wpseogeeks.com` is a verified destination address; mail to `fahim@legalcmoexpert.com` works because `notify.` is onboarded, and counts toward the Workers Paid plan's 3,000 included sends a month.
- Tracking (GA4, tag gateway, Meta, Reddit, Search Console): `docs/tracking.md`.
- Workers Builds is connected (2026-11-09), set the same as LCME's: production branch `main`, build `npm ci && npm run check && npm run build`, deploy `npx wrangler deploy`, preview builds on with `npx wrangler preview`, root `/`, build cache on, API token "legalcmoexpert-site build token". `npx wrangler deploy` from `site/` still works as a fallback. Proven 2026-11-09: a push to `main` deployed in about 1.5 minutes. A push to `rebuild` serves its preview at `https://rebuild-lawyerseoexpert-site.fahim-afd.workers.dev/` (noindex). `wrangler rollback` is refused by auto mode, so the owner runs it.

The site: 34 indexable pages in the sitemap, built from the design system (`docs/design-system.md`). `/privacy-policy/` and `/terms-and-conditions/` launched with marked placeholders (`data-placeholder`; 10 and 8), the owner's default. A strict build (`STRICT_REDIRECTS=1 npm run build`) fails only on those. Open TODOs are marked `TODO(`.

## Next steps

1. Done 2026-11-09: privacy and terms name Ergonomc LLC (Wyoming) with its Sheridan address, Wyoming law; the strict build passes. A cron deletes leads after 730 days to match the policy. The company phone (+1 (929) 312-6528, shared with LCME) is on these two pages only, with the owner's OK: `leakAllowedByFile` in `scripts/unique-config.json` allows it in those two dist files and nowhere else. It is plain text, not a link, because a link label would match LCME's.
2. After 48 hours: `node scripts/broken-report.mjs` and read Workers Logs for `_failed` events. Watch Search Console coverage and the redirects.
3. Done: `www` is on the Worker (see State).
4. Done: `META_CAPI_TOKEN` is set.
5. Workers Builds: now that `main` equals `rebuild`, it can be connected with `main` as the production branch (build `npm ci && npm run check && npm run build`, deploy `npx wrangler deploy`, preview `npx wrangler preview`). Until then, never let an old `main` build reach this Worker. Check a branch reaches its Preview, and prove rollback once.
6. The consultant page's own-SERP capture still shows the old LCME-style title (`src/data/proof.ts`). Recapture once Google shows LSE's new title.
7. Keep `check-unique` clean. Refresh the snapshot when LCME ships (`npm run refresh-lcme-snapshot`, commit).
8. One Calendly test booking then cancel, with the owner's OK, proves `bookings` and `schedule_call`.

## Owner steps still open

Account `afdd6dc89aef390d5327db09d0c00b8f`, zone `lawyerseoexpert.com`. Auto mode refuses deploys, D1 writes, `wrangler secret put`, Email Sending setup and DNS changes: give the owner the `!` command.

1. Retire WordPress (owner's call, after step 3 above): LCME's order was the `www` rule, then `AAAA @ 100::` proxied and remove the apex A record, then remove the install. Keep `mail.`, the cPanel records, `status.`, `alerts.`, `admin.`, `recordings.`, the verification TXT records and the `/intake` routes.
2. `hello@lawyerseoexpert.com` must exist as a cPanel mailbox or forwarder.
3. Bing Webmaster Tools (see `docs/tracking.md`).
4. Uptime: `/api/health` returns 503 with `outboxStuck: true` after 15 minutes of an unsent lead. `status.lawyerseoexpert.com` is the existing `uptime-monitor` Worker; point a check at `/api/health` if it doesn't already.

## Traps

From LCME (all apply):
1. `compatibility_date` newer than the UTC date breaks the deploy (code 10021). It is `2026-11-08`.
2. `wrangler deploy` replaces the Worker's routes: list only this Worker's.
3. Never call the origin IPs. 1 request per second, through Cloudflare only.
4. Tests must never read production settings: `vitest.config.ts` and `tests/e2e/serve.mjs` pin `LIVE` false. Keep that when adding a setting.
5. An opt-out cookie (`lse_notrack`) silently stops all tracking. Test with `?notrack=0`.
6. Previews do not inherit secrets or vars. `IP_SALT` missing means no rate limit. Blank pixel and email vars on Previews are by design.
7. Production means exactly the two apex hosts. `next.<domain>` must not track or use the real Turnstile key.
8. Reddit pixel is shared with WordPress's plugin during the overlap (doubled Page Visits).
9. GA4 does not dedupe event IDs, so conversions come only from the Worker (`ga4_sent` table, migration 0002).
10. Cloudflare injects the Google tag only for browser requests. Automated browser runs on the live site count in GA4 unless `/analytics/` and Google's hosts are blocked.
11. Auto mode refuses pushes to `main`, production D1 reads, `wrangler tail`, `wrangler secret put` and Email Sending setup. Hand the owner the `!` command.
12. A push can fail to reach its Preview with no sign. Check the Preview's HTML has the change.
13. Rename an endpoint only after `npm run check-blocklists`.
14. Git Bash rewrites arguments that start with `/` (use `MSYS_NO_PATHCONV=1`), heredocs lose backslashes, multi-line `sed` once broke a build. Use Edit and Write.
15. The PC runs short of memory: one Playwright or Vitest worker, one dev server, at most 3 agents. Keep TypeScript on 6.
16. Turnstile may show a checkbox. Agents do not click it. As of Dec 17, require a successful server check before storage, email or tracking. The live verdict must match the apex and the lead action. Missing tokens and outages show a retry and email fallback. Preview has a test widget and needs its own test secret for successful submissions.
17. While `LIVE` is not `true`, the Worker adds `X-Robots-Tag: noindex` to everything.

Specific to LSE's zone (`research/CLOUDFLARE-ZONE.md`):
- `mail.lawyerseoexpert.com` is the cPanel mail server (A record, DNS only). Email Sending goes on `notify.lawyerseoexpert.com`. Check nothing else uses `notify.` first.
- A wildcard A record `*.lawyerseoexpert.com` points at the cPanel origin, so any new name already resolves there. Add Email Sending's records on `notify.` without touching the wildcard.
- `status.lawyerseoexpert.com` is the Worker `uptime-monitor`. `alerts.lawyerseoexpert.com` and `send.alerts` carry Resend DKIM and SPF for uptime alerts. Leave all of them alone. Do not connect `uptime-monitor` to Workers Builds.
- Apex mail records (SPF, DKIM `default._domainkey`, DMARC `p=none`) belong to cPanel mail. Leave them. Keep the three `google-site-verification` TXT records, the Google Workspace recovery record and the Pinterest verification.
- `/intake` and `/intake/*` (apex and `www`) are routed to a different Worker, `rudin-intake-staging`. This site must never create pages or redirects under `/intake`. `check-dist` and `tests/worker/redirects.test.ts` fail if it does, and `wrangler.jsonc` lists only `lawyerseoexpert.com/*` for this Worker. After launch, check `/intake` is not shadowed by this Worker.
- `dev.` and `dms.` subdomains return 526 and are not part of the Worker. Leave them unless the owner says.
- `check-unique`'s leak list bans the LCME Calendly slug except in the one shared URL. Changing the Calendly URL later means editing `leakAllowedContexts`.
