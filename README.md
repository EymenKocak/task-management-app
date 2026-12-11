# Tasks

Desktop task manager. Reminders run in the background and show as system notifications.

## Run
1. Install Node.js 18+ from nodejs.org
2. In this folder: `npm install`
3. `npm start`

## Build an installer
`npm run dist` creates the installer in the `dist` folder (Windows: .exe, macOS: .dmg, Linux: AppImage). Build on the OS you are targeting.

## Notes
- Closing the window keeps the app running in the tray. Quit from the tray icon.
- "Start with computer" works best from the installed app.
- Tasks are stored in tasks.json in the app's user data folder.
