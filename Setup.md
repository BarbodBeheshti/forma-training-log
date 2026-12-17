# Optional GitHub Pages sync

Leave the settings in `docs/config.js` empty for device-only logging. No cloud account or service is needed for that mode. The private Forma site and GitHub Pages use separate storage. To move a log, export a backup and import it in the other copy before training there.

1. Create a dedicated [Supabase project](https://supabase.com/dashboard). Paste `schema.sql` into SQL Editor and run it once. The table uses row-level security and signed-in users only have access to their own rows.
2. In Authentication, enable email and password, disable new signups and anonymous sign-ins, and create your single owner account under Users. Set a strong password and confirm the account. Keep your email and password out of GitHub.
3. In `docs/config.js`, set `url` to your project URL (`https://PROJECT_REF.supabase.co`) and `publishableKey` to the **publishable** key beginning `sb_publishable_`. The file is public. Never put a secret or service-role key into the app.
4. When updating an existing installation, bump the cache version in `docs/sw.js` so the new config is downloaded. Publish the folder to GitHub Pages over HTTPS, reopen Forma online, and use **Profile → Cloud sync → Sign in**. Use the same account on all devices. Check for **Synced** before switching devices.

Use your own locked devices and a dedicated trusted website origin. All Pages sites on the same username.github.io origin can access the same browser storage. Forma stores your login session and workouts locally for offline use. Signing out stops sync and leaves the local log on this device. The first successful sign-in links this copy to one project and account. Never share its browser profile.

A record is one workout, unfinished draft, preference or measurement. The newest edit per record wins, including deletion markers. Avoid editing a draft on two devices at once. Keep automatic time enabled and export backups regularly. If sync pauses, check your connection and project, then use **Sync now**. No server code or third-party scripts need to be deployed.
