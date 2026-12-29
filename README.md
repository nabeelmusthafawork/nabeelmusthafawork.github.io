# nabeelmusthafawork.github.io

Portfolio and downloadable apps hub hosted on GitHub Pages, built to scale to 50+ apps across **Android**, **Windows**, and **Linux**.

- **Website:** https://nabeelmusthafawork.github.io/
- **Downloads:** Hosted on GitHub Releases (not committed into Git history).
- **Repositories section:** Auto-synced from the GitHub API.

## Adding a new app

1. Upload your built file(s) as a GitHub Release using the helper script:

   ```bash
   chmod +x add-app.sh
   ./add-app.sh my-app v1.0.0 ~/builds/my-app.apk ~/builds/my-app.exe
   ```

   This creates a release tagged `my-app-v1.0.0` (so 50 different apps can each have their own versions in one repo without clashing).

2. Add the app entry to `apps.json`:

   ```json
   {
     "apps": [
       {
         "slug": "my-app",
         "name": "My App",
         "version": "v1.0.0",
         "category": "Utility",
         "tag": "my-app-v1.0.0",
         "summary": "Short one-line description for the card.",
         "description": "Longer description shown in the details modal.",
         "sourceUrl": "https://github.com/nabeelmusthafawork/my-app",
         "downloads": [
           { "platform": "android", "file": "my-app.apk", "label": "Android APK" },
           { "platform": "windows", "file": "my-app.exe", "label": "Windows x64" },
           { "platform": "linux", "file": "my-app.AppImage", "label": "Linux AppImage" }
         ]
       }
     ]
   }
   ```

3. Push your changes:

   ```bash
   git add apps.json && git commit -m "Add my-app v1.0.0" && git push
   ```

## Updating an existing app

1. Run `./add-app.sh my-app v1.1.0 ~/builds/my-app.apk`
2. Update `"version"` and `"tag"` for that app in `apps.json` and push.

GitHub Pages automatically redeploys in ~30–60 seconds.
