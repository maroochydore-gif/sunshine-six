# Sunshine Six · Studio Pilates Maroochydore

6 Weeks. 12 Classes. One Stronger You.

- **Participant app:** `/` (sign up, dashboard, missions, leaderboard, Week Won, profile)
- **Admin:** `/admin`. Log in with **maroochydore@studiopilates.com** and the team password (`ADMIN_PASSWORD` in Netlify). Extra admin emails can be added in Settings.
- **Participants** check every counted class on the **My Attendance** page.

## 1. Hosting (Netlify, deployed from GitHub)

Live site: **https://sunshinesix.netlify.app** (Netlify project `sunshinesix`).

The Netlify project is linked to this GitHub repository. Every push to `main` deploys automatically, so there's no more dragging folders into Netlify.

To link it (one time): in Netlify open **Project configuration > Build & deploy > Continuous deployment > Link repository**, choose GitHub and this repo, branch `main`. Leave the build command empty. Netlify reads `netlify.toml` (publish folder `public`, functions in `netlify/functions`).

### Admin account

- Log in at `/admin` with **maroochydore@studiopilates.com** and the team password.
- The password is the `ADMIN_PASSWORD` environment variable in Netlify (**Project configuration > Environment variables**). It is **not** stored in this repo and must never be committed.
- To change it, update `ADMIN_PASSWORD` in Netlify and redeploy.
- More admin emails (up to 10) can be added in **Settings**. They all use the same team password.

### Environment variables (set in Netlify, never in code)

| Variable | Needed | What it does |
| --- | --- | --- |
| `ADMIN_PASSWORD` | Yes | Team password for the admin |
| `SESSION_SECRET` | Optional | Signs login sessions. If not set, one is generated and stored automatically |

### Testing

```
npm install
npm test
```

This runs the API end to end with an in-memory store (sign-up, log in, admin login, admin tools, Mindbody import, scorecards, sheet sync).

## 2. Connect the Google Sheet (one time, about 2 minutes)

In the admin, open **Settings > Google Sheet** and follow the steps:

1. Open the "sunshine six" Google Sheet, then **Extensions > Apps Script**.
2. Click **Copy the sync script** in the admin, paste it into Apps Script, then click **Save**.
3. Click **Deploy > New deployment > Web app**. Set Execute as **Me** and Who has access **Anyone**, then click **Deploy**.
   Then pick **authorizeEmail** in the function menu, click **Run**, and allow the email permission (needed for the welcome email).
4. Paste the Web app URL (ends in `/exec`) into the admin and click **Connect**.

The sheet then fills these tabs automatically: Summary, Participants (with last login, last app visit and login count), Weekly Progress, Attendance, Missions Submitted, Friend Leads, Leaderboard and Activity Log.

## Welcome email

Every new sign-up gets a welcome email straight away, from "Studio Pilates Maroochydore" with replies going to maroochydore@studiopilates.com. It sends through the same Google Apps Script, so it comes from the Google account that deployed the script. Edit the subject and message, preview it, send a test or switch it off in **Settings > Welcome email**. Emails that can't be sent yet are queued and retried every 10 minutes.

## 3. Before launch

- In **Settings**: check the booking link and the Instagram and Facebook links, and clear the preview date.
- Remove the demo data (Settings > Remove all demo data).
- Print the registration QR code from Settings for reception.

## Weekly routine

- **Monday:** upload last week's Mindbody attendance report (Mindbody Import), approve submissions, then generate scorecards and the Monday SMS.
- **Midweek:** send the "1 class so far" and "no classes yet" reminders from Scorecards.
