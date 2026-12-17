# WHEAT

Your ministry assistant to help track return visits, follow ups, and other ministry activities.

Quick start

- Serve locally for testing: `python -m http.server 8000` or `php -S localhost:8000` or use a static server.
- Open http://localhost:8000/ and use the Install button when prompted.

Deploy to GitHub Pages (project site)

1. Create a GitHub repo named `WHEAT`.
2. Push this project to the repo's `main` branch.
3. In GitHub repo Settings → Pages, set Source to `main` (root).
4. After publishing, the site will be available at `https://<your-user>.github.io/WHEAT/`.

Notes

- Manifest and service worker are configured for a GitHub Pages project site (`/WHEAT` base).
- The app includes an in-app Install CTA. Service worker registration allows localhost and HTTPS testing.
- The app checks `version.json` over the network when it opens, whenever it returns to the foreground, and every 60 seconds while open. Increment its `version` value when publishing a release.
- The accepted version is stored in `localStorage` under `appVersion`, starting at version `1`. A detected update does not change it; selecting **Update Now** refreshes the app shell, saves the accepted version, and reloads without clearing saved cards, ministry time, or settings.
- A waiting service worker also displays the persistent **Update Now** banner. Selecting it activates the waiting worker and reloads the app.
- On the first release with the update checker, users with an already-open older app may need to close and reopen it once so the new service worker can take over. Later releases use the in-app update prompt.

Publishing an update

1. Increment the integer in `version.json` (for example, `"1"` to `"2"`).
2. Commit and push the app changes and `version.json` together to the `main` branch.
3. Wait for GitHub Pages to publish. Users will see the update notice the next time their app checks; the check bypasses the service-worker cache.
4. Users select **Update Now** to install and reload. The banner stays visible until then, and their browser storage is not cleared.

If you want, I can prepare the exact push commands or walk you through using the VS Code/GitHub Desktop UI to publish.
