Alladin full ecommerce app ( mobile app, system website, admin panel and api )

## Where work happens (rule from the owner)

Read `PROJECT_NOTES.md` first, then `MILESTONES.md` (done, next, waiting). AI agents start at `AGENTS.md`.

- Code changes, tests and builds happen on GitHub, in the `maziku` branch. Never push to `main`.
- The hosting server (cPanel) is only for putting finished files live. Never run `npm install`, `npx`, builds or tests there. Read `SERVER_RULES.md` on the server before every release.
- Every push to `maziku` runs `.github/workflows/build.yml`: it tests the API and builds the shop and the admin. A finished run makes the release `build-<commit>`; the server only downloads those files and checks `SHA256SUMS`.
