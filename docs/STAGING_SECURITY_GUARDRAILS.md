# Staging security guardrails — Task A

Implemented against release baseline `58983ad4d05688c335d730eb163c16eb6f78ee06`
on `sprint-7.28-full-platform-release-readiness`. These changes are not a deployment
or proof of production readiness.

## Backend environment contract

- Set `APP_ENV=staging` and `NODE_ENV=production` for staging. `DEPLOYMENT_ENV`,
  if provided, should agree with `APP_ENV`.
- Environment names are trimmed and case-normalized. Unknown names fail closed.
- An explicit production APP/DEPLOYMENT marker wins; otherwise any staging marker
  selects staging, followed by NODE production. A development default cannot
  downgrade staging/production security. With no markers, local development remains
  the default; deployment operators must supply the correct markers.
- Staging and production require explicit `JWT_ACCESS_SECRET`,
  `JWT_REFRESH_SECRET` and `OTP_HASH_SECRET`. Empty values and known development
  defaults/placeholders are rejected. This check does not assess entropy: generate
  independent strong secrets in the hosting secret manager.
- `OTP_PROVIDER` must be explicitly non-mock in staging/production. This only
  validates configuration intent: the current adapter still rejects ALL real
  delivery attempts until Task B implements the selected provider. Do not use an
  invented provider name to claim that OTP works.
- Mock delivery and response `developmentOtp` are permitted only in explicit
  development/test runtime modes. Staging/production also reject an adapter result
  marked `mocked` before creating an OTP challenge.
- `CORS_ORIGINS` must be a nonempty comma-separated list of exact HTTPS origins
  with DNS hostnames. No wildcards, IP literals, local/internal names, credentials,
  paths, query strings or fragments. Use canonical origins without a trailing slash.
  Native requests without an Origin header remain subject to normal authentication;
  CORS is not an API access-control boundary.
- Prisma development seed protection now includes staging. The legacy `db:seed`
  command also runs an environment preflight before invoking SQL. Direct database
  tools can bypass application wrappers; protect database credentials and never seed
  staging manually with development data. Provision the staging administrator
  separately. No seed, migration or database write was executed for verification.

## Admin and Merchant deployment contract

Both panels require `NEXT_PUBLIC_AFFARIO_API_BASE_URL` at production build/start,
and whenever an environment marker selects staging/production. A server-only
`AFFARIO_API_BASE_URL` does not satisfy the build guard.

Use an explicit HTTPS URL with a DNS hostname, without whitespace, credentials,
query or fragment. Local/internal names and IP literals are rejected. Ordinary
`next dev` remains compatible with local API fallback when not deployment-marked.
The small guard is colocated in each panel so each can be built independently.

The URL checks are syntactic: they do not resolve DNS, prove ownership, check TLS,
or prove that the API exists. Operators must verify those properties. The browser
API URL is baked into the build; changing it requires rebuilding the panel, not
merely setting a different variable at server startup.

Verification builds used `https://api.affario.example` (a non-live example), only
in child-process environment variables. No `.env` files or actual credentials were
changed. Those generated artifacts are not deployment artifacts: rebuild with the
owner-approved real staging address before deployment.

## Panel sessions (httpOnly cookies)

Neither panel stores tokens in the browser. Login and logout go through the
panel's own `/api/session` route and every API call through `/api/proxy/...`,
which attach the token server-side from httpOnly, Secure, SameSite=Strict
cookies scoped to `/api` (`affario_admin_*`, `affario_merchant_*`). Expired
access tokens are refreshed automatically; requests without the
`x-affario-panel: 1` header are refused (CSRF guard).

Deployment requirements:

- `AFFARIO_API_BASE_URL` (server-only, optional) is the address the panel
  server uses to reach the API; it may be a private address. If unset, the
  public `NEXT_PUBLIC_AFFARIO_API_BASE_URL` is used. Images still load from the
  public URL.
- Add the panel servers' outbound addresses to the backend's
  `TRUST_PROXY_CIDRS`, otherwise every login appears to come from the panel
  server and shares one per-IP limit.
- Run the panels behind the hosting load balancer: the panel forwards the
  **last** `X-Forwarded-For` entry (the one the load balancer appends).

## Verification

From `C:\Affario\backend`:

```text
node --test tests/panel-deployment-config.test.mjs
npm test -- --runInBand --runTestsByPath tests/production-security.spec.ts tests/staging-security.spec.ts tests/user-otp-provider.spec.ts tests/guards.spec.ts tests/validation.spec.ts tests/engagement-analytics.spec.ts tests/offer-impression.spec.ts tests/engagement-rate-limit.spec.ts
npm run build
```

- Panel guard tests: 10/10 passed, covering both panels and their Next configuration wiring.
- Backend focused/regression tests: 94/94 passed across eight suites.
- Backend, Admin and Merchant builds passed.
- Standalone SQL seed preflight refused staging as expected; the seed command was not run.
- Flutter source was not changed by Task A, and Flutter tests were not rerun.

## Remaining gate

Task B must implement and test one real OTP provider, including Libyana/Almadar
delivery checks. Then configure isolated infrastructure, rebuild with real HTTPS
addresses, and run merchant → admin approval → user visibility acceptance tests.
No commit, push, deployment or protected-archive modification is part of Task A.
