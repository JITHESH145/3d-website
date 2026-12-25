# Future Nest Builders & Interiors: website

The marketing site for Future Nest Builders & Interiors (Koratty, Thrissur). Next.js (App
Router) on Cloudflare Workers through `@opennextjs/cloudflare`. The project rules, the
folder zones and the working notes are in `../CLAUDE.md`; strategy and the visual system are
in `../PRODUCT.md` and `../DESIGN.md`.

## Run it

```bash
npm install
npm run dev -- -p 3210      # development, http://localhost:3210
npm run lint
npx tsc --noEmit
npm run cf:build            # production build for Cloudflare
npm run cf:preview          # the build, in Cloudflare's local runtime
```

Copy `.env.example` to `.env.local` for local settings. Never commit `.env.local`.

## Deploy

Cloudflare Workers Builds deploys the `main` branch of the GitHub repository, with `web/`
as the project's root directory. Variables and secrets are set in the Cloudflare dashboard
and survive deploys (`keep_vars` in `wrangler.jsonc`).

## Documents

| File | What it is |
| --- | --- |
| `docs/launch-report.md` | The pre-launch pass: what changed, how it was checked, the go-live checklist |
| `docs/reviews-setup-guide.md` | Setting up Google sign-in and the D1 database for reviews and enquiries |
| `docs/security-audit.md` | Security findings, what was fixed and what is still open |
| `docs/performance-report.md` | Loading and runtime measurements, before and after |
| `docs/admin-dashboard-plan.md` | A plan for a client admin dashboard. Not built |
| `LIQUID-GLASS.md` | The glass system: tokens, tiers, and how to switch it off |
| `scripts/art/README.md` | How the line drawings in `public/art` are generated |
