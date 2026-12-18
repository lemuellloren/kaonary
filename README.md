# Kaonary

**Eat smart. Track better.** A personal, local-first nutrition tracker built with React, TypeScript, Vite, and Tailwind CSS 3.

## Run locally

1. Install Node.js 20 or newer.
2. Extract this folder.
3. Run `npm install` to install dependencies and refresh the lockfile if needed.
4. Run `npm run dev` and open the local URL printed by Vite.
5. Run `npm run build` for a production build, then `npm run preview` to preview it locally.

The development and preview servers bind to `127.0.0.1` by default. Avoid exposing the development server to public or untrusted networks.

## Included

- First-launch onboarding for profile details, goals, and editable calorie/macronutrient targets.
- Dashboard, date-based food diary, search, add/edit/delete, and quick-add previously logged foods.
- Progress tracking with weight check-ins and history.
- Weekly calorie statistics and the new Weekly Insights summary (logged days, average calories, macro averages, and consistency).
- Dark and light themes, with lime action buttons in both themes.
- JSON backup export and size-limited, validated import.
- Local browser storage; no account, analytics, or application backend.
- Responsive mobile-first PWA layout and same-origin app-shell caching.
- Feature-based source folders for onboarding, dashboard, food, progress, settings, shared UI, storage, types, and utilities.

## Security and privacy

- Vite is pinned to the patched `6.4.6` release line. The development and preview servers bind to localhost by default rather than all network interfaces.
- A Content Security Policy restricts scripts, connections, images, fonts, and embedded objects to the app's own origin (plus the app's local development HMR websocket).
- Backup import checks the file extension and 5 MB size limit, parses JSON, validates the expected structure, limits record counts, and normalizes profile, food, and weight values before replacing app data.
- The service worker only handles same-origin GET requests, caches the app shell and static assets, and uses a network-first strategy for navigation.
- `npm run security:audit` runs `npm audit --audit-level=moderate` across the dependency tree. Run it regularly because new advisories can be published after any release.
- No software can be guaranteed permanently vulnerability-free. Dependency audits only report vulnerabilities known to the registry/advisory sources at the time they are run.

Kaonary stores information in this browser. It is not sent to a Kaonary server, but browser storage is **not encrypted by default**. Anyone with access to your unlocked device and browser profile may be able to access it. Keep your device locked and exported backups private.

This is a personal tracking tool, not medical advice. Calorie and macro targets are editable estimates.
