# Rep & Plate: installable fitness app

Everything in this folder is the app. It has no server, accounts or running costs. Each person's data stays on their own phone.

**Live at: https://rep-and-plate-fit.netlify.app** (Netlify site `rep-and-plate-fit`, id `6597f478-a256-4b34-a344-3a32fd2c31ac`).
To redeploy from the `fitnes` folder: `npx netlify-cli deploy --prod --dir app --site 6597f478-a256-4b34-a344-3a32fd2c31ac --no-build`

## Put it online (free, about 2 minutes)

**Netlify Drop (easiest)**
1. Go to https://app.netlify.com/drop and sign up for free.
2. Drag this whole `app` folder onto the page.
3. You get a link like `https://something.netlify.app`. Rename it under Site settings if you like.

**Or GitHub Pages:** create a public repository, upload the contents of this folder, then turn on Settings → Pages → Deploy from branch → `main`.

It must be served over **https** to be installable. Both options above do that.

## How people install it

- **Android (Chrome):** open the link and tap **Install app** at the top, or ⋮ → **Install app**.
- **iPhone (Safari):** open the link, tap **Share** → **Add to Home Screen** → **Add**.

After that it opens full-screen from its own icon and works offline.

## Updating the app

1. Change the files.
2. Open `sw.js` and bump `VERSION` (for example `rp-v1` → `rp-v2`). This tells installed copies to fetch the new version.
3. Drag the folder onto Netlify again (Deploys → drag and drop).

## Good to know

- Data lives in each phone's browser storage. If someone uninstalls the app or clears browser data, their data is gone. Remind users to use **Profile → Back up my data**, and **Restore from a backup** on a new phone.
- Files: `index.html` (the whole app), `manifest.webmanifest` (name, icon, colours), `sw.js` (offline support), `icons/`.
