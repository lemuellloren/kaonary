# Kaonary

**Eat smart. Track better.** A personal, local-first nutrition tracker built with React, TypeScript, Vite, and Tailwind CSS 3.

## Run locally

1. Install Node.js 20 or newer.
2. Extract this folder.
3. Run `npm install`.
4. Run `npm run dev` and open the local URL printed by Vite.
5. For a production build, run `npm run build` then `npm run preview`.

## Included

- First-launch onboarding for display name, optional email, profile, goal, and daily calorie/macronutrient targets.
- Display name and optional email can be updated later in Settings.
- Prominent center Add Food action in the mobile navigation, matching the supplied reference.
- Clickable date control opens the native calendar picker.
- Search diary entries and search previously logged foods.
- Quick-add previously logged foods without re-entering nutrition values.
- Seven-day calorie statistics and logged-entry summaries.
- Dark and light themes, with the choice saved locally.
- Add/edit food dialogs and responsive navigation using Lucide and React Icons.
- Daily dashboard and date-based food diary.
- Add, edit, and delete food entries.
- Weight check-ins and history.
- Profile and target editing.
- JSON backup export and validated import.
- Local browser storage; no account, analytics, or application backend.
- Basic same-origin app-shell caching for production PWA use.
- Responsive layout designed for mobile and desktop.

## Update notes (V1.1)

The original local-first data model is retained. Existing V1 records are migrated in place with defaults for the new display name, email, and theme fields. Food history remains available for quick re-logging.

## Privacy and security notes

Kaonary stores information in this browser's local storage. It is not sent to a Kaonary server, but browser storage is **not encrypted by default**. Anyone with access to your unlocked device and browser profile may be able to access it. Use a device lock, keep backups private, and export backups periodically. Imported JSON is size-limited and validated before replacing current data. Deleting all data requires confirmation.

This is a personal tracking tool, not medical advice. Calorie and macro targets are editable estimates.

## PWA note

The project includes a web app manifest and a basic service worker. To install as a PWA in production, deploy over HTTPS and add suitable app icons to `public/manifest.webmanifest`. Poppins is used when available on the device; a system sans-serif fallback avoids loading a third-party font service.
