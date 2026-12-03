# Sunshine Six · Studio Pilates Maroochydore

6 Weeks. 12 Classes. One Stronger You.

- **Participant app:** https://maroochydore-gif.github.io/sunshine-six/ (sign up, dashboard, missions, leaderboard, Week Won, profile)
- **Admin:** https://maroochydore-gif.github.io/sunshine-six/admin. Log in with **maroochydore@studiopilates.com** and the team password. Extra admin emails can be added in Settings.

## How it's put together

| Part | Where it lives |
| --- | --- |
| App pages (what clients see) | GitHub Pages, from the `docs/` folder of this repo |
| Back end (sign-ups, logins, points, admin) | Google Apps Script inside the **sunshine six** Google Sheet (`apps-script/Code.js`) |
| Data | A hidden `_db` tab in the same Google Sheet (please don't edit or delete it) |
| Photos and mission images | A Google Drive folder called "Sunshine Six uploads" |
| Welcome emails | Sent by the same Apps Script, from the Google account that set it up |

The report tabs (Summary, Participants, Weekly Progress, Attendance, Missions Submitted, Friend Leads, Leaderboard, Activity Log) are filled in automatically.

The team password is **never** stored in this repo. It lives in the Apps Script's Script properties.

## Setup (one time)

### 1. Put the back end in the Google Sheet

1. Open the **sunshine six** Google Sheet, signed in as the account that should own the app and send the welcome emails.
2. Click **Extensions > Apps Script**. Delete everything in `Code.gs`.
3. Open [`apps-script/Code.js`](apps-script/Code.js) in this repo, click **Copy raw file**, paste it into `Code.gs` and click **Save**.
4. Click the gear (**Project Settings**). Under **Script properties**, add `ADMIN_PASSWORD` with the team password, then save.
5. Back in the editor, choose **setup** in the function menu and click **Run**. Allow the permissions Google asks for (sheet, Drive, email and timer).
6. Click **Deploy > New deployment**, choose type **Web app**, and set **Execute as: Me** and **Who has access: Anyone**. Click **Deploy**, then copy the **Web app URL** (it ends in `/exec`).

### 2. Point the app at it

Edit [`docs/config.js`](docs/config.js) and paste the Web app URL between the quotes:

```js
window.SUNSHINE_SIX_API = "https://script.google.com/macros/s/…/exec";
```

### 3. Turn on GitHub Pages

In this repo, go to **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then branch `main` and folder `/docs`, and click **Save**. The app goes live at the address above within a minute or two.

## Updating the back end later

Code changes go in the `server/` folder. Run `npm install` then `npm run build`, which rewrites `apps-script/Code.js`. Paste the new file into `Code.gs`, then **Deploy > Manage deployments > edit (pencil) > Version: New version > Deploy**. The URL stays the same, so `config.js` doesn't change.

## Testing

```
npm install
npm test
```

This runs the API end to end in Node, then runs the built `Code.js` against stand-ins for the Google services, with a fresh run for every request like Apps Script.

To click around locally, run `node tests/preview.mjs`, then open http://localhost:8899/sunshine-six/. The admin password there is `gas-test-pw-1`.

## Moving data from the old Netlify site

In the old admin, go to **Reports > Full backup (JSON)**. In the new admin, go to **Reports > Restore a backup** and choose that file.

## Before launch

- In **Settings**: check the booking link and the Instagram and Facebook links, and clear the preview date.
- Remove the demo data (Settings > Remove all demo data).
- Print the registration QR code from Settings for reception.

## Weekly routine

- **Monday:** upload last week's Mindbody attendance report (Mindbody Import), approve submissions, then generate scorecards and the Monday SMS.
- **Midweek:** send the "1 class so far" and "no classes yet" reminders from Scorecards.
