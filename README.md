# Forma

A five-day training log for iPhone and desktop. The first four weeks include two lower days, an upper day, pull and push. The app opens on your current training day. No sample training data is included.

## Install with GitHub Pages

1. Upload the contents of this archive to the root of a GitHub repository, preserving the docs directory. Keep your backups and exports private, outside this repository.
2. Open Settings → Pages. Under Build and deployment, choose Deploy from a branch. Select your main branch and /docs, then save.
3. Open the published HTTPS link in Safari. Choose Share → Add to Home Screen → Open as Web App → Add. Launch the icon online once to cache the app before training offline.

There is no build step. Use a dedicated trusted origin for personal data. To preview on your computer, serve docs with a local static file server. When deploying changed app files, increase the cache version in docs/sw.js and reopen the deployed page online.

## Storage

This copy works locally by default. For optional cross-device sync, follow [Setup.md](Setup.md). The private hosted Forma app has a separate cloud database. You can move your history between copies using Profile → Save backup and Profile → Import backup. The export contains personal training information. Avoid using a shared device.

## At the gym

- Use Profile → Programme settings to choose the first week. The four-week block starts on Thursday 17 December 2026. Every week runs from Thursday to Wednesday, with chest, back, legs, rest, upper body, quads, then rest. Week 2 begins on 24 December.
- Tap an exercise before training to see last time, targets and setup. Under Equipment & increments, record the actual smallest step for that machine. Use total kg including the bar for barbell Romanian deadlifts or kg per hand for the dumbbell alternative. Each has a separate history.
- The first time you train, enter the weight yourself. Each set starts with your prescribed reps in reserve (RIR). Tap RIR to change it. Adjust kg and reps to your actual performance, then tick the set. A rest timer starts automatically. Tap a completed tick to reopen that set.
- Finish and save to record the session. If you leave earlier, the draft remains available. Sessions are dated when you train, even when you select a different programme day.
- Review next week’s targets by selecting a week and tapping any exercise. Suggestions use up to four comparable sessions. They favour small load increases when appropriate and additional reps for isolation exercises. A hard or missed set changes later targets. These are editable rules of thumb. Prioritise form and stop painful movements.
- Leg press load does not advance automatically. Extra weekly sets require opting in under Profile → Weekly sets. Check the knee and recovery conditions first.
- Use Progress to compare sessions. Profile includes body measurements, notes and an Excel-compatible CSV report for reassessment. Use a JSON backup to restore your data.

## Files

The static client lives in docs. programme.js defines the plan, engine.js calculates targets, forma.js handles the interface, and sync.js supports optional Supabase sync. Run `node tests/progression.cjs` to check the target logic. Local fonts and icons have licence files in docs.
