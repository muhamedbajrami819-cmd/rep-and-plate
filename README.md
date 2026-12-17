# Rep & Plate: installable fitness app

**Live at: https://muhamedbajrami819-cmd.github.io/rep-and-plate/**

A free workout program, meal plan, workout tracker and progress charts, built from your goal, equipment and diet. It has no server, accounts or running costs. Each person's data stays on their own phone.

## How people install it

- **Android (Chrome):** open the link and tap **Install app** at the top, or ⋮ → **Install app**.
- **iPhone (Safari):** open the link, tap **Share** → **Add to Home Screen** → **Add**.

After that it opens full-screen from its own icon and works offline.

## Updating the app

1. Change the files.
2. Open `sw.js` and bump `VERSION` (for example `rp-v1` → `rp-v2`). This tells installed copies to fetch the new version.
3. Commit and push to `main`. GitHub Pages republishes within a minute or two.

## Good to know

- Data lives in each phone's browser storage. If someone uninstalls the app or clears browser data, their data is gone. Remind users to use **Profile → Back up my data**, and **Restore from a backup** on a new phone.
- Files: `index.html` (the whole app), `manifest.webmanifest` (name, icon, colours), `sw.js` (offline support), `icons/`, `.nojekyll` (tells GitHub Pages to serve the files as they are).
